from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from lib.auth import Principal, current_principal, require_owner
from lib.scope import repo
from models.schemas import Booking, Client, ClientIn, ClientWithStats, new_id, utcnow

router = APIRouter()


class ClientDetail(BaseModel):
    client: ClientWithStats
    bookings: list[Booking]


async def _stats(R, ids: list[str] | None = None) -> dict:
    match = {"client_id": {"$in": ids}} if ids is not None else {}
    rows = await R.bookings.aggregate([
        {"$match": match},
        {"$group": {"_id": "$client_id", "count": {"$sum": 1},
                    "visits": {"$sum": {"$cond": [{"$eq": ["$status", "completed"]}, 1, 0]}},
                    "spent": {"$sum": {"$cond": [{"$eq": ["$status", "completed"]}, "$price", 0]}},
                    "last": {"$max": {"$cond": [{"$eq": ["$status", "completed"]}, "$date", None]}}}},
    ])
    return {r["_id"]: r for r in rows}


def _with(c: dict, st: dict | None) -> ClientWithStats:
    st = st or {}
    return ClientWithStats(**c, visits=st.get("visits", 0), total_spent=st.get("spent", 0),
                           last_visit=st.get("last"), bookings_count=st.get("count", 0))


@router.get("/clients", response_model=list[ClientWithStats])
async def list_clients(q: str = "", p: Principal = Depends(current_principal)):
    R = repo(p.business_id)
    f = {}
    if q.strip():
        import re
        rx = {"$regex": re.escape(q.strip()), "$options": "i"}
        f = {"$or": [{"name": rx}, {"phone": rx}, {"email": rx}, {"telegram_username": rx}]}
    clients = await R.clients.find(f, sort=[("name", 1)])
    st = await _stats(R)
    return [_with(c, st.get(c["id"])) for c in clients]


@router.get("/clients/{id}", response_model=ClientDetail)
async def get_client(id: str, p: Principal = Depends(current_principal)):
    R = repo(p.business_id)
    c = await R.clients.find_one({"id": id})
    if not c:
        raise HTTPException(404, "Client not found")
    st = await _stats(R, [id])
    bookings = await R.bookings.find({"client_id": id}, sort=[("date", -1), ("start_time", -1)])
    return ClientDetail(client=_with(c, st.get(id)), bookings=bookings)


@router.post("/clients", response_model=Client)
async def create_client(body: ClientIn, p: Principal = Depends(current_principal)):
    R = repo(p.business_id)
    if body.phone and await R.clients.find_one({"phone": body.phone.strip()}):
        raise HTTPException(409, "A client with this phone already exists")
    return await R.clients.insert({"id": new_id(), **body.model_dump(), "telegram_chat_id": None,
                                   "created_at": utcnow()})


@router.put("/clients/{id}", response_model=Client)
async def update_client(id: str, body: ClientIn, p: Principal = Depends(current_principal)):
    R = repo(p.business_id)
    if (await R.clients.update_one({"id": id}, {"$set": body.model_dump()})).matched_count == 0:
        raise HTTPException(404, "Client not found")
    await R.bookings.update_many({"client_id": id}, {"$set": {"client_name": body.name, "client_phone": body.phone}})
    return await R.clients.find_one({"id": id})


@router.delete("/clients/{id}")
async def delete_client(id: str, p: Principal = Depends(require_owner)):
    R = repo(p.business_id)
    if await R.bookings.count({"client_id": id}):
        raise HTTPException(409, "Client has booking history and cannot be deleted")
    if (await R.clients.delete_one({"id": id})).deleted_count == 0:
        raise HTTPException(404, "Client not found")
    return {"ok": True}
