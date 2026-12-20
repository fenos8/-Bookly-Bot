"""Telegram bot conversation engine. Transport-agnostic: takes an update (text or callback)
for a chat, keeps per-chat state in bot_sessions, replies through the gateway. A real Bot API
webhook would call handle_update() with the same arguments."""
import re
from datetime import date as Date, datetime, timedelta

from fastapi import HTTPException

from lib.booking_core import biz_now, compute_slots, create_booking, set_status, upsert_client
from lib.i18n import bt
from lib.notifications import gateway
from lib.scope import repo
from models.schemas import BusinessSettings, new_id, utcnow


def _btn(text, data):
    return {"text": text, "data": data}


def _money(v: float, cur: str) -> str:
    return f"{v:,.0f} {cur}".replace(",", " ")


async def handle_update(business: dict, chat: dict, text: str | None, cb: str | None) -> None:
    R = repo(business["id"])
    s = BusinessSettings(**business["settings"])
    L = s.bot_language
    cid = chat["chat_id"]
    label = text if text else _label_for(cb)
    if cb:
        text = None  # a button press: text is only the pressed button's label
    await R.bot_messages.insert({"id": new_id(), "chat_id": cid, "sender": "user",
                                 "text": label, "buttons": [],
                                 "created_at": utcnow(), "first_name": chat["first_name"],
                                 "username": chat.get("username", "")})
    sess = await R.bot_sessions.find_one({"chat_id": cid}) or {"chat_id": cid, "state": "idle", "data": {}}
    data = sess.get("data", {})

    async def say(msg, buttons=None):
        await gateway.send(business["id"], cid, msg, buttons)

    async def save(state, d):
        await R.bot_sessions.update_one({"chat_id": cid}, {"$set": {"state": state, "data": d,
                                        "first_name": chat["first_name"], "username": chat.get("username", "")}},
                                        upsert=True)

    menu_kb = [[_btn(bt(L, "btn_book"), "book")], [_btn(bt(L, "btn_my"), "my")]]
    back = [_btn(bt(L, "btn_menu"), "menu")]

    async def show_days(d):
        service = await R.services.find_one({"id": d["service_id"]})
        today = biz_now(s).date()
        rows, row = [], []
        for i in range(min(s.max_days_ahead, 21) + 1):
            day = (today + timedelta(days=i)).isoformat()
            if await compute_slots(business, service, day, d.get("staff_id")):
                row.append(_btn(Date.fromisoformat(day).strftime("%d.%m"), f"day:{day}"))
                if len(row) == 4:
                    rows.append(row); row = []
            if sum(len(r) for r in rows) + len(row) >= 12:
                break
        if row:
            rows.append(row)
        if not rows:
            await say(bt(L, "no_days"), [back]); return await save("idle", {})
        await say(bt(L, "choose_day"), rows + [back]); await save("pick_day", d)

    # ---------- commands & navigation ----------
    if text and text.strip().lower() in ("/start", "start", "/menu"):
        await say(s.bot_welcome or bt(L, "welcome", biz=business["name"]))
        await say(bt(L, "menu"), menu_kb); return await save("idle", {})
    if cb == "menu":
        await say(bt(L, "menu"), menu_kb); return await save("idle", {})
    if cb == "book" or (text and text.strip().lower() == "/book"):
        services = await R.services.find({"active": True}, sort=[("category", 1), ("name", 1)])
        rows = [[_btn(f"{x['name']} · {x['duration']}′ · {_money(x['price'], s.currency)}", f"svc:{x['id']}")]
                for x in services]
        await say(bt(L, "choose_service"), rows + [back]); return await save("pick_service", {})
    if cb and cb.startswith("svc:"):
        service = await R.services.find_one({"id": cb[4:], "active": True})
        if not service:
            return await say(bt(L, "unknown"), menu_kb)
        d = {"service_id": service["id"]}
        if s.booking_mode == "full":
            staff = await R.staff.find({"active": True, "service_ids": service["id"]})
            rows = [[_btn(f"{x['name']} — {x.get('position', '')}".strip(" —"), f"stf:{x['id']}")] for x in staff]
            rows.append([_btn(bt(L, "btn_any"), "stf:any")])
            await say(bt(L, "choose_staff", service=service["name"]), rows + [back])
            return await save("pick_staff", d)
        return await show_days(d)
    if cb and cb.startswith("stf:"):
        d = {**data, "staff_id": None if cb[4:] == "any" else cb[4:]}
        return await show_days(d)
    if cb and cb.startswith("day:") and data.get("service_id"):
        day = cb[4:]
        service = await R.services.find_one({"id": data["service_id"]})
        slots = await compute_slots(business, service, day, data.get("staff_id"))
        if not slots:
            await say(bt(L, "no_times")); return await show_days(data)
        times = [x["time"] for x in slots][:24]
        rows = [[_btn(t, f"tm:{t}") for t in times[i:i + 4]] for i in range(0, len(times), 4)]
        await say(bt(L, "choose_time", date=Date.fromisoformat(day).strftime("%d.%m.%Y")),
                  rows + [[_btn("⬅️", f"stf:{data.get('staff_id') or 'any'}")]])
        return await save("pick_time", {**data, "date": day})
    if cb and cb.startswith("tm:") and data.get("date"):
        d = {**data, "time": cb[3:]}
        client = await R.clients.find_one({"telegram_chat_id": cid})
        if not client:
            await say(bt(L, "ask_phone"), [back]); return await save("await_phone", d)
        return await _confirm(R, s, L, say, save, d)
    if cb == "ok" and sess.get("state") == "confirm":
        client = await upsert_client(business["id"], name=chat["first_name"], phone=data.get("phone"), chat=chat)
        try:
            b = await create_booking(business, service_id=data["service_id"], staff_id=data.get("staff_id"),
                                     day=data["date"], time=data["time"], client=client, source="telegram")
        except HTTPException as e:
            if e.status_code == 409:
                await say(bt(L, "taken")); return await show_days(data)
            raise
        await say(bt(L, "booked", date=Date.fromisoformat(b["date"]).strftime("%d.%m.%Y"), time=b["start_time"]),
                  menu_kb)
        return await save("idle", {})
    if cb == "no":
        await say(bt(L, "aborted"), menu_kb); return await save("idle", {})
    if cb == "my" or (text and text.strip().lower() in ("/my", "/my_bookings")):
        client = await R.clients.find_one({"telegram_chat_id": cid})
        today = biz_now(s).date().isoformat()
        items = [] if not client else await R.bookings.find(
            {"client_id": client["id"], "date": {"$gte": today}, "status": {"$in": ["pending", "confirmed"]}},
            sort=[("date", 1), ("start_time", 1)], limit=10)
        if not items:
            return await say(bt(L, "my_none"), menu_kb)
        lines = [bt(L, "my_list")] + [bt(L, "my_item", date=b["date"], time=b["start_time"],
                                         service=b["service_name"], staff=b["staff_name"]) for b in items]
        rows = [[_btn(bt(L, "btn_cx", date=b["date"][5:], time=b["start_time"]), f"cx:{b['id']}")] for b in items] \
            if s.allow_client_cancel else []
        return await say("\n".join(lines), rows + [back])
    if cb and cb.startswith("cx:"):
        client = await R.clients.find_one({"telegram_chat_id": cid})
        b = client and await R.bookings.find_one({"id": cb[3:], "client_id": client["id"],
                                                   "status": {"$in": ["pending", "confirmed"]}})
        if not b:
            return await say(bt(L, "my_none"), menu_kb)
        if not s.allow_client_cancel:
            return await say(bt(L, "cx_off"), menu_kb)
        start = datetime.fromisoformat(f"{b['date']}T{b['start_time']}")
        if start - biz_now(s) < timedelta(hours=s.cancellation_hours):
            return await say(bt(L, "cx_late", hours=s.cancellation_hours), menu_kb)
        await set_status(business, b, "cancelled")
        return await say(bt(L, "cx_done", date=b["date"], time=b["start_time"]), menu_kb)
    # ---------- free text ----------
    if text and sess.get("state") == "await_phone":
        digits = re.sub(r"\D", "", text)
        if not 7 <= len(digits) <= 15:
            return await say(bt(L, "bad_phone"))
        return await _confirm(R, s, L, say, save, {**data, "phone": text.strip()})
    await say(bt(L, "unknown"), menu_kb)


async def _confirm(R, s, L, say, save, d):
    service = await R.services.find_one({"id": d["service_id"]})
    staff_name = "—"
    if d.get("staff_id"):
        st = await R.staff.find_one({"id": d["staff_id"]})
        staff_name = st["name"] if st else "—"
    else:
        staff_name = bt(L, "btn_any").replace("✨ ", "")
    await say(bt(L, "confirm", service=service["name"], staff=staff_name,
                 date=Date.fromisoformat(d["date"]).strftime("%d.%m.%Y"), time=d["time"],
                 price=_money(service["price"], s.currency)),
              [[_btn(bt(L, "btn_confirm"), "ok"), _btn(bt(L, "btn_cancel"), "no")]])
    await save("confirm", d)


def _label_for(cb: str | None) -> str:
    return f"[{cb}]" if cb else ""
