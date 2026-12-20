"""Shared Mongo handle — import `client`/`db` from here (server.py, routers, seed.py)."""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel

load_dotenv(Path(__file__).parent.parent / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

logger = logging.getLogger(__name__)

# One entry per collection: every field a route filters, sorts, or dedupes on. Applied by ensure_indexes() at startup.
INDEXES: dict[str, list[IndexModel]] = {
    "businesses": [IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "users": [IndexModel([("email", ASCENDING)], name="email", unique=True),
              IndexModel([("id", ASCENDING)], name="id", unique=True),
              IndexModel([("business_id", ASCENDING), ("staff_id", ASCENDING)], name="biz_staff")],
    "sessions": [IndexModel([("token_hash", ASCENDING)], name="token", unique=True),
                 IndexModel([("expires_at", ASCENDING)], name="ttl", expireAfterSeconds=0)],
    "staff": [IndexModel([("business_id", ASCENDING), ("id", ASCENDING)], name="biz_id", unique=True)],
    "services": [IndexModel([("business_id", ASCENDING), ("id", ASCENDING)], name="biz_id", unique=True)],
    "clients": [IndexModel([("business_id", ASCENDING), ("id", ASCENDING)], name="biz_id", unique=True),
                IndexModel([("business_id", ASCENDING), ("phone", ASCENDING)], name="biz_phone"),
                IndexModel([("business_id", ASCENDING), ("telegram_chat_id", ASCENDING)], name="biz_chat")],
    "bookings": [IndexModel([("business_id", ASCENDING), ("id", ASCENDING)], name="biz_id", unique=True),
                 IndexModel([("business_id", ASCENDING), ("date", ASCENDING), ("staff_id", ASCENDING)], name="biz_date_staff"),
                 IndexModel([("business_id", ASCENDING), ("client_id", ASCENDING)], name="biz_client")],
    "notifications": [IndexModel([("business_id", ASCENDING), ("status", ASCENDING), ("send_at", ASCENDING)], name="biz_status_at"),
                      IndexModel([("business_id", ASCENDING), ("booking_id", ASCENDING)], name="biz_booking")],
    "bot_messages": [IndexModel([("business_id", ASCENDING), ("chat_id", ASCENDING), ("created_at", ASCENDING)], name="biz_chat_at")],
    "bot_sessions": [IndexModel([("business_id", ASCENDING), ("chat_id", ASCENDING)], name="biz_chat", unique=True)],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:  # one at a time so a bad spec skips only itself
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:  # never block boot on an index; the log line names what to fix
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)
