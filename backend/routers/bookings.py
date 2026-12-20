from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from lib.auth import Principal, current_principal
from lib.booking_core import compute_slots, create_booking, load_business, reschedule_booking, set_status, upsert_client
from lib.scope import repo
from models.schemas import Booking, BookingIn, BookingUpdate, Slot, StatusIn

router = APIRouter()


def _own(p: Principal) -> dict:
    """Staff only reach their own bookings; owners see the whole business."""
    return {} if p.is_owner else {"staff_id": p.staff_id or "__none__"}


@router.get("/bookings", response_model=list[Booking])
async def list_bookings(date_from: Optional[str] = None, date_to: Optional[str] = None, status: Optional[str] = None,
                        staff_id: Optional[str] = None, q: str = "", p: Principal = Depends(current_principal)):
    f: dict = {}
    if date_from or date_to:
        f["date"] = {k: v for k, v in (("$gte", date_from), ("$lte", date_to)) if v}
    if status:
        f["status"] = status
    if staff_id:
        f["staff_id"] = staff_id
    if q.strip():
        import re
        rx = {"$regex": re.escape(q.strip()), "$options": "i"}
        f["$or"] = [{"client_name": rx}, {"client_phone": rx}, {"service_name": rx}]
    f.update(_own(p))
    return await repo(p.business_id).bookings.find(f, sort=[("date", -1), ("start_time", -1)], limit=2000)


@router.get("/slots", response_model=list[Slot])
async def slots(service_id: str, date: str, staff_id: Optional[str] = None, exclude: Optional[str] = None,
                p: Principal = Depends(current_principal)):
    biz = await load_business(p.business_id)
    service = await repo(p.business_id).services.find_one({"id": service_id, "deleted": {"$ne": True}})
    if not service:
        raise HTTPException(404, "Service not found")
    if not p.is_owner:
        staff_id = p.staff_id
    return await compute_slots(biz, service, date, staff_id, strict=False, exclude_booking=exclude)


@router.post("/bookings", response_model=Booking)
async def new_booking(body: BookingIn, p: Principal = Depends(current_principal)):
    biz = await load_business(p.business_id)
    staff_id = body.staff_id if p.is_owner else p.staff_id
    if not body.client_id and not (body.client_name or "").strip():
        raise HTTPException(422, "Choose a client or enter a name")
    client = await upsert_client(p.business_id, client_id=body.client_id, name=body.client_name, phone=body.client_phone)
    return await create_booking(biz, service_id=body.service_id, staff_id=staff_id, day=body.date,
                                time=body.start_time, client=client, source="admin", notes=body.notes, strict=False)


async def _get(p: Principal, id: str) -> dict:
    b = await repo(p.business_id).bookings.find_one({"id": id, **_own(p)})
    if not b:
        raise HTTPException(404, "Booking not found")
    return b


@router.patch("/bookings/{id}/status", response_model=Booking)
async def change_status(id: str, body: StatusIn, p: Principal = Depends(current_principal)):
    b = await _get(p, id)
    return await set_status(await load_business(p.business_id), b, body.status)


@router.patch("/bookings/{id}", response_model=Booking)
async def reschedule(id: str, body: BookingUpdate, p: Principal = Depends(current_principal)):
    b = await _get(p, id)
    if b["status"] in ("cancelled", "completed", "no_show"):
        raise HTTPException(409, "Closed bookings cannot be rescheduled")
    staff_id = body.staff_id if p.is_owner else p.staff_id
    return await reschedule_booking(await load_business(p.business_id), b, staff_id=staff_id, day=body.date,
                                    time=body.start_time, notes=body.notes)
