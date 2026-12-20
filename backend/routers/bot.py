"""Telegram bot simulator + reminder log (owner only)."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from lib.auth import Principal, require_owner
from lib.booking_core import load_business
from lib.bot_engine import handle_update
from lib.notifications import deliver_due, send_now
from lib.scope import repo
from models.schemas import BotChat, BotMessage, BotUpdateIn, Notification

router = APIRouter()


@router.get("/bot/chats", response_model=list[BotChat])
async def chats(p: Principal = Depends(require_owner)):
    rows = await repo(p.business_id).bot_messages.aggregate([
        {"$sort": {"created_at": 1}},
        {"$group": {"_id": "$chat_id", "last_text": {"$last": "$text"}, "updated_at": {"$last": "$created_at"},
                    "first_name": {"$max": "$first_name"}, "username": {"$max": "$username"}}},
        {"$sort": {"updated_at": -1}},
    ])
    return [BotChat(chat_id=r["_id"], first_name=r.get("first_name") or "Guest", username=r.get("username") or "",
                    last_text=r.get("last_text") or "", updated_at=r["updated_at"]) for r in rows]


@router.get("/bot/chats/{chat_id}/messages", response_model=list[BotMessage])
async def messages(chat_id: str, p: Principal = Depends(require_owner)):
    return await repo(p.business_id).bot_messages.find({"chat_id": chat_id}, sort=[("created_at", 1)], limit=500)


@router.post("/bot/update", response_model=list[BotMessage])
async def update(body: BotUpdateIn, p: Principal = Depends(require_owner)):
    if not body.text and not body.callback_data:
        raise HTTPException(422, "text or callback_data is required")
    biz = await load_business(p.business_id)
    chat = {"chat_id": body.chat_id, "first_name": body.first_name, "username": body.username}
    await handle_update(biz, chat, body.text, body.callback_data)
    return await repo(p.business_id).bot_messages.find({"chat_id": body.chat_id}, sort=[("created_at", 1)], limit=500)


@router.delete("/bot/chats/{chat_id}")
async def reset_chat(chat_id: str, p: Principal = Depends(require_owner)):
    """Clears the simulator conversation only (explicit owner action); bookings and clients stay."""
    R = repo(p.business_id)
    await R.bot_messages.delete_many({"chat_id": chat_id})
    await R.bot_sessions.delete_many({"chat_id": chat_id})
    return {"ok": True}


@router.get("/notifications", response_model=list[Notification])
async def notifications(status: Optional[str] = None, p: Principal = Depends(require_owner)):
    biz = await load_business(p.business_id)
    await deliver_due(biz)
    f = {"status": status} if status else {}
    return await repo(p.business_id).notifications.find(f, sort=[("send_at", -1)], limit=500)


@router.post("/notifications/{id}/send", response_model=Notification)
async def send(id: str, p: Principal = Depends(require_owner)):
    biz = await load_business(p.business_id)
    if not await send_now(biz, id):
        raise HTTPException(404, "Pending notification not found")
    return await repo(p.business_id).notifications.find_one({"id": id})
