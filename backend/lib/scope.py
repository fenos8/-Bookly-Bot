"""Mandatory tenant-scoped data access. Every query on a tenant collection goes through
Scoped, which injects business_id into filters, inserts and aggregation stage 0."""
from lib.db import db


class Scoped:
    def __init__(self, business_id: str, name: str):
        self.bid = business_id
        self.c = db[name]

    def _f(self, f: dict | None) -> dict:
        return {**(f or {}), "business_id": self.bid}

    def find(self, f=None, sort=None, limit=5000):
        cur = self.c.find(self._f(f), {"_id": 0})
        if sort:
            cur = cur.sort(sort)
        return cur.to_list(limit)

    def find_one(self, f=None):
        return self.c.find_one(self._f(f), {"_id": 0})

    async def insert(self, doc: dict) -> dict:
        doc = {**doc, "business_id": self.bid}
        await self.c.insert_one(dict(doc))
        doc.pop("_id", None)
        return doc

    def update_one(self, f, update, **kw):
        return self.c.update_one(self._f(f), update, **kw)

    def update_many(self, f, update):
        return self.c.update_many(self._f(f), update)

    def delete_one(self, f):
        return self.c.delete_one(self._f(f))

    def delete_many(self, f):
        return self.c.delete_many(self._f(f))

    def count(self, f=None):
        return self.c.count_documents(self._f(f))

    def aggregate(self, pipeline: list):
        return self.c.aggregate([{"$match": {"business_id": self.bid}}, *pipeline]).to_list(5000)


def repo(business_id: str):
    class R:
        staff = Scoped(business_id, "staff")
        services = Scoped(business_id, "services")
        clients = Scoped(business_id, "clients")
        bookings = Scoped(business_id, "bookings")
        notifications = Scoped(business_id, "notifications")
        bot_messages = Scoped(business_id, "bot_messages")
        bot_sessions = Scoped(business_id, "bot_sessions")
        users = Scoped(business_id, "users")
    return R
