"""Availability, booking creation/reschedule/cancel and reminder scheduling — shared by the
admin panel and the Telegram bot engine so both enforce identical rules."""
import asyncio
from collections import defaultdict
from datetime import date as Date, datetime, timedelta
from zoneinfo import ZoneInfo

from fastapi import HTTPException

from lib.db import db
from lib.scope import repo
from models.schemas import BusinessSettings, new_id, utcnow

_locks: dict[str, asyncio.Lock] = defaultdict(asyncio.Lock)
ACTIVE = ["pending", "confirmed", "completed"]  # statuses that occupy a slot


def to_min(t: str) -> int:
    h, m = t.split(":")
    return int(h) * 60 + int(m)


def to_hhmm(m: int) -> str:
    return f"{m // 60:02d}:{m % 60:02d}"


def biz_now(settings: BusinessSettings) -> datetime:
    try:
        return datetime.now(ZoneInfo(settings.timezone)).replace(tzinfo=None)
    except Exception:
        return datetime.utcnow()


async def load_business(business_id: str) -> dict:
    b = await db.businesses.find_one({"id": business_id}, {"_id": 0})
    if not b:
        raise HTTPException(404, "Business not found")
    return b


async def compute_slots(business: dict, service: dict, day: str, staff_id: str | None = None,
                        strict: bool = True, exclude_booking: str | None = None) -> list[dict]:
    """Return [{time, staff_ids}] free for `service` on `day`. strict = client rules (notice, horizon)."""
    s = BusinessSettings(**business["settings"])
    R = repo(business["id"])
    try:
        d = Date.fromisoformat(day)
    except ValueError:
        return []
    now = biz_now(s)
    today = now.date()
    if d < today or (strict and d > today + timedelta(days=s.max_days_ahead)):
        return []
    bh = s.working_hours[d.weekday()]
    if not bh.enabled:
        return []
    f = {"active": True, "service_ids": service["id"]}
    if staff_id:
        f["id"] = staff_id
    staff = await R.staff.find(f)
    if not staff:
        return []
    bf = {"date": day, "status": {"$in": ACTIVE}, "staff_id": {"$in": [x["id"] for x in staff]}}
    if exclude_booking:
        bf["id"] = {"$ne": exclude_booking}
    busy = defaultdict(list)
    for b in await R.bookings.find(bf):
        busy[b["staff_id"]].append((to_min(b["start_time"]), to_min(b["end_time"])))
    dur = int(service["duration"])
    earliest = (now + timedelta(minutes=s.min_notice_minutes if strict else 0))
    out: dict[str, list[str]] = defaultdict(list)
    for st in staff:
        sd = st["schedule"][d.weekday()]
        if not sd.get("enabled"):
            continue
        start, end = max(to_min(bh.start), to_min(sd["start"])), min(to_min(bh.end), to_min(sd["end"]))
        blocks = list(busy[st["id"]])
        if sd.get("break_start") and sd.get("break_end"):
            blocks.append((to_min(sd["break_start"]), to_min(sd["break_end"])))
        t = start
        while t + dur <= end:
            if not any(t < be and t + dur > bs for bs, be in blocks):
                slot_dt = datetime.combine(d, datetime.min.time()) + timedelta(minutes=t)
                if slot_dt >= earliest:
                    out[to_hhmm(t)].append(st["id"])
            t += s.slot_step
    return [{"time": k, "staff_ids": v} for k, v in sorted(out.items())]


async def upsert_client(business_id: str, client_id=None, name=None, phone=None, chat=None) -> dict:
    R = repo(business_id)
    if client_id:
        c = await R.clients.find_one({"id": client_id})
        if not c:
            raise HTTPException(404, "Client not found")
        return c
    if chat and (c := await R.clients.find_one({"telegram_chat_id": chat["chat_id"]})):
        return c
    phone = (phone or "").strip()
    if phone and (c := await R.clients.find_one({"phone": phone})):
        if chat:
            await R.clients.update_one({"id": c["id"]}, {"$set": {"telegram_chat_id": chat["chat_id"],
                                                                  "telegram_username": chat.get("username", "")}})
            c["telegram_chat_id"] = chat["chat_id"]
        return c
    if not name:
        raise HTTPException(422, "Client name is required")
    return await R.clients.insert({
        "id": new_id(), "name": name.strip(), "phone": phone, "email": "", "notes": "",
        "telegram_username": (chat or {}).get("username", ""),
        "telegram_chat_id": (chat or {}).get("chat_id"), "created_at": utcnow(),
    })


async def create_booking(business: dict, *, service_id: str, staff_id: str | None, day: str, time: str,
                         client: dict, source: str, notes: str = "", strict: bool = True) -> dict:
    R = repo(business["id"])
    s = BusinessSettings(**business["settings"])
    service = await R.services.find_one({"id": service_id, "active": True})
    if not service:
        raise HTTPException(404, "Service not found")
    async with _locks[business["id"]]:  # serialise check+insert per business: no double bookings
        slots = await compute_slots(business, service, day, staff_id, strict)
        slot = next((x for x in slots if x["time"] == time), None)
        if not slot:
            raise HTTPException(409, "This time is no longer available")
        sid = staff_id or slot["staff_ids"][0]
        staff = await R.staff.find_one({"id": sid})
        doc = {
            "id": new_id(), "client_id": client["id"], "client_name": client["name"],
            "client_phone": client.get("phone", ""), "service_id": service["id"],
            "service_name": service["name"], "staff_id": sid, "staff_name": staff["name"],
            "date": day, "start_time": time, "end_time": to_hhmm(to_min(time) + int(service["duration"])),
            "duration": int(service["duration"]), "price": float(service["price"]),
            "status": "confirmed" if s.auto_confirm or source == "admin" else "pending",
            "source": source, "notes": notes, "created_at": utcnow(),
        }
        await R.bookings.insert(doc)
    from lib.notifications import schedule_for_booking
    await schedule_for_booking(business, doc, client)
    return doc


async def reschedule_booking(business: dict, booking: dict, *, staff_id, day, time, notes) -> dict:
    R = repo(business["id"])
    service = await R.services.find_one({"id": booking["service_id"]})
    if not service:
        raise HTTPException(404, "Service not found")
    async with _locks[business["id"]]:
        slots = await compute_slots(business, service, day, staff_id, strict=False, exclude_booking=booking["id"])
        slot = next((x for x in slots if x["time"] == time), None)
        if not slot:
            raise HTTPException(409, "This time is not available")
        sid = staff_id or slot["staff_ids"][0]
        staff = await R.staff.find_one({"id": sid})
        upd = {"staff_id": sid, "staff_name": staff["name"], "date": day, "start_time": time, "notes": notes,
               "end_time": to_hhmm(to_min(time) + int(booking["duration"]))}
        await R.bookings.update_one({"id": booking["id"]}, {"$set": upd})
    booking = {**booking, **upd}
    from lib.notifications import cancel_pending, schedule_for_booking
    await cancel_pending(business["id"], booking["id"])
    client = await R.clients.find_one({"id": booking["client_id"]}) or {}
    await schedule_for_booking(business, booking, client, confirmation=False)
    return booking


STATUS_TRANSITIONS = {
    "pending": frozenset({"confirmed", "completed", "no_show", "cancelled"}),
    "confirmed": frozenset({"completed", "no_show", "cancelled"}),
    "completed": frozenset(),
    "cancelled": frozenset(),
    "no_show": frozenset(),
}


def validate_status_transition(current: str, target: str) -> None:
    """Raise HTTP 409 for an invalid booking state transition; repeated updates are idempotent."""
    if target != current and target not in STATUS_TRANSITIONS.get(current, frozenset()):
        raise HTTPException(409, f"Cannot change booking status from {current} to {target}")


async def set_status(business: dict, booking: dict, status: str) -> dict:
    validate_status_transition(booking["status"], status)
    if status == booking["status"]:
        return booking
    R = repo(business["id"])
    await R.bookings.update_one({"id": booking["id"]}, {"$set": {"status": status}})
    if status in ("cancelled", "no_show", "completed"):
        from lib.notifications import cancel_pending, notify_cancel
        await cancel_pending(business["id"], booking["id"])
        if status == "cancelled" and booking["status"] != "cancelled":
            await notify_cancel(business, booking)
    return {**booking, "status": status}
