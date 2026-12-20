"""Staff and services. Owners manage; staff may read."""
from fastapi import APIRouter, Depends, HTTPException

from lib.auth import Principal, current_principal, hash_password, require_owner
from lib.db import db
from lib.scope import repo
from models.schemas import Service, ServiceIn, Staff, StaffIn, new_id, utcnow

router = APIRouter()


@router.get("/services", response_model=list[Service])
async def list_services(p: Principal = Depends(current_principal)):
    return await repo(p.business_id).services.find({"deleted": {"$ne": True}}, sort=[("category", 1), ("name", 1)])


@router.post("/services", response_model=Service)
async def create_service(body: ServiceIn, p: Principal = Depends(require_owner)):
    return await repo(p.business_id).services.insert({"id": new_id(), **body.model_dump(), "created_at": utcnow()})


@router.put("/services/{id}", response_model=Service)
async def update_service(id: str, body: ServiceIn, p: Principal = Depends(require_owner)):
    R = repo(p.business_id)
    if (await R.services.update_one({"id": id, "deleted": {"$ne": True}}, {"$set": body.model_dump()})).matched_count == 0:
        raise HTTPException(404, "Service not found")
    return await R.services.find_one({"id": id})


@router.delete("/services/{id}")
async def delete_service(id: str, p: Principal = Depends(require_owner)):
    # soft delete: keeps booking history intact
    R = repo(p.business_id)
    if (await R.services.update_one({"id": id}, {"$set": {"deleted": True, "active": False}})).matched_count == 0:
        raise HTTPException(404, "Service not found")
    await R.staff.update_many({}, {"$pull": {"service_ids": id}})
    return {"ok": True}


@router.get("/staff", response_model=list[Staff])
async def list_staff(p: Principal = Depends(current_principal)):
    return await repo(p.business_id).staff.find({"deleted": {"$ne": True}}, sort=[("name", 1)])


async def _check_services(R, ids: list[str]):
    found = await R.services.count({"id": {"$in": ids}, "deleted": {"$ne": True}})
    if found != len(set(ids)):
        raise HTTPException(422, "Unknown service in service_ids")


async def _sync_login(p: Principal, staff_id: str, name: str, email, password):
    if not email:
        return None
    email = email.lower()
    existing = await db.users.find_one({"email": email})
    if existing and existing.get("staff_id") != staff_id:
        raise HTTPException(409, "This email is already used by another account")
    if existing:
        upd = {"name": name, "active": True}
        if password:
            upd["password_hash"] = hash_password(password)
        await db.users.update_one({"id": existing["id"]}, {"$set": upd})
    else:
        if not password:
            raise HTTPException(422, "Password is required to create a staff login")
        await db.users.insert_one({"id": new_id(), "email": email, "name": name, "role": "staff",
                                   "password_hash": hash_password(password), "business_id": p.business_id,
                                   "staff_id": staff_id, "active": True, "created_at": utcnow()})
    return email


@router.post("/staff", response_model=Staff)
async def create_staff(body: StaffIn, p: Principal = Depends(require_owner)):
    R = repo(p.business_id)
    await _check_services(R, body.service_ids)
    sid = new_id()
    login = await _sync_login(p, sid, body.name, body.login_email, body.login_password)
    data = body.model_dump(exclude={"login_email", "login_password"})
    return await R.staff.insert({"id": sid, **data, "login_email": login, "created_at": utcnow()})


@router.put("/staff/{id}", response_model=Staff)
async def update_staff(id: str, body: StaffIn, p: Principal = Depends(require_owner)):
    R = repo(p.business_id)
    cur = await R.staff.find_one({"id": id, "deleted": {"$ne": True}})
    if not cur:
        raise HTTPException(404, "Staff member not found")
    await _check_services(R, body.service_ids)
    login = await _sync_login(p, id, body.name, body.login_email, body.login_password) or cur.get("login_email")
    data = body.model_dump(exclude={"login_email", "login_password"})
    await R.staff.update_one({"id": id}, {"$set": {**data, "login_email": login}})
    await db.users.update_many({"staff_id": id, "business_id": p.business_id}, {"$set": {"active": body.active}})
    return await R.staff.find_one({"id": id})


@router.delete("/staff/{id}")
async def delete_staff(id: str, p: Principal = Depends(require_owner)):
    R = repo(p.business_id)
    if (await R.staff.update_one({"id": id}, {"$set": {"deleted": True, "active": False}})).matched_count == 0:
        raise HTTPException(404, "Staff member not found")
    await db.users.update_many({"staff_id": id, "business_id": p.business_id}, {"$set": {"active": False}})
    return {"ok": True}
