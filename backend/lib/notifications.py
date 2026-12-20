"""Reminder pipeline: confirmation / 24h / 2h / cancellation notifications are queued per booking
and delivered by a background worker through a TelegramGateway. Today the gateway posts into
the built-in bot simulator chat (MOCKED delivery); swap in a real Bot API gateway later."""
import asyncio
import logging
from datetime import datetime, timedelta

from lib.db import db
from lib.scope import repo
from lib.i18n import bt
from models.schemas import BusinessSettings, new_id, utcnow

log = logging.getLogger(__name__)


class SimulatorGateway:
    """Delivers a bot message into the in-app Telegram simulator chat."""
    async def send(self, business_id: str, chat_id: str, text: str, buttons=None) -> None:
        await repo(business_id).bot_messages.insert({
            "id": new_id(), "chat_id": chat_id, "sender": "bot", "text": text,
            "buttons": buttons or [], "created_at": utcnow(),
        })


gateway = SimulatorGateway()


def _fmt(b: dict) -> str:
    return f"{b['date']} {b['start_time']}"


def notification_text(lang: str, kind: str, business_name: str, b: dict) -> str:
    return bt(lang, f"n_{kind}", biz=business_name, service=b["service_name"], staff=b["staff_name"],
              date=b["date"], time=b["start_time"])


async def schedule_for_booking(business: dict, b: dict, client: dict, confirmation: bool = True) -> None:
    from lib.booking_core import biz_now
    s = BusinessSettings(**business["settings"])
    now = biz_now(s)
    start = datetime.fromisoformat(f"{b['date']}T{b['start_time']}")
    chat = client.get("telegram_chat_id")
    plan = []
    if confirmation and s.reminder_confirmation:
        plan.append(("confirmation", now))
    if s.reminder_24h:
        plan.append(("reminder_24h", start - timedelta(hours=24)))
    if s.reminder_2h:
        plan.append(("reminder_2h", start - timedelta(hours=2)))
    R = repo(business["id"])
    for kind, at in plan:
        if kind != "confirmation" and at <= now:
            continue  # reminder moment already passed
        doc = {
            "id": new_id(), "booking_id": b["id"], "client_name": b["client_name"], "kind": kind,
            "channel": "telegram" if chat else "none", "chat_id": chat,
            "send_at": at.strftime("%Y-%m-%dT%H:%M"),
            "status": "pending" if chat else "skipped",
            "text": notification_text(s.bot_language, kind, business["name"], b), "sent_at": None,
        }
        await R.notifications.insert(doc)
    await deliver_due(business)


async def cancel_pending(business_id: str, booking_id: str) -> None:
    await repo(business_id).notifications.update_many(
        {"booking_id": booking_id, "status": "pending"}, {"$set": {"status": "cancelled"}})


async def notify_cancel(business: dict, b: dict) -> None:
    from lib.booking_core import biz_now
    s = BusinessSettings(**business["settings"])
    client = await repo(business["id"]).clients.find_one({"id": b["client_id"]}) or {}
    chat = client.get("telegram_chat_id")
    await repo(business["id"]).notifications.insert({
        "id": new_id(), "booking_id": b["id"], "client_name": b["client_name"], "kind": "cancellation",
        "channel": "telegram" if chat else "none", "chat_id": chat,
        "send_at": biz_now(s).strftime("%Y-%m-%dT%H:%M"), "status": "pending" if chat else "skipped",
        "text": notification_text(s.bot_language, "cancellation", business["name"], b), "sent_at": None,
    })
    await deliver_due(business)


async def deliver_due(business: dict) -> int:
    from lib.booking_core import biz_now
    s = BusinessSettings(**business["settings"])
    now = biz_now(s).strftime("%Y-%m-%dT%H:%M")
    R = repo(business["id"])
    due = await R.notifications.find({"status": "pending", "send_at": {"$lte": now}}, limit=500)
    for n in due:
        claimed = await R.notifications.update_one({"id": n["id"], "status": "pending"},
                                                   {"$set": {"status": "sent", "sent_at": now}})
        if claimed.modified_count and n.get("chat_id"):
            await gateway.send(business["id"], n["chat_id"], n["text"])
    return len(due)


async def send_now(business: dict, notification_id: str) -> bool:
    """Admin 'send now' for a pending reminder."""
    from lib.booking_core import biz_now
    s = BusinessSettings(**business["settings"])
    R = repo(business["id"])
    n = await R.notifications.find_one({"id": notification_id, "status": "pending"})
    if not n:
        return False
    await R.notifications.update_one({"id": n["id"]}, {"$set": {"send_at": biz_now(s).strftime("%Y-%m-%dT%H:%M")}})
    await deliver_due(business)
    return True


async def reminder_worker() -> None:
    while True:
        try:
            async for b in db.businesses.find({}, {"_id": 0}):
                await deliver_due(b)
        except asyncio.CancelledError:
            raise
        except Exception as e:  # keep the loop alive
            log.error("reminder worker: %s", e)
        await asyncio.sleep(30)
