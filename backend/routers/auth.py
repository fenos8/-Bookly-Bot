import os

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from lib.auth import (Principal, current_principal, end_session, hash_password, require_owner,
                      start_session, verify_password)
from lib.booking_core import biz_now
from lib.db import db
from models.schemas import (Business, BusinessSettings, BusinessUpdate, LoginIn, MeOut, RegisterIn,
                            UserOut, default_week, new_id, utcnow)

router = APIRouter()


def _user_out(u: dict) -> UserOut:
    return UserOut(id=u["id"], email=u["email"], name=u["name"], role=u["role"], staff_id=u.get("staff_id"))


@router.post("/auth/register", response_model=UserOut)
async def register(body: RegisterIn, request: Request, response: Response):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(409, "An account with this email already exists")
    biz_id = new_id()
    settings = BusinessSettings(currency=body.currency, bot_language=body.language,
                                working_hours=default_week("09:00", "19:00"))
    await db.businesses.insert_one({"id": biz_id, "name": body.business_name, "type": body.business_type,
                                    "phone": "", "address": "", "settings": settings.model_dump(),
                                    "created_at": utcnow()})
    user = {"id": new_id(), "email": email, "name": body.name, "password_hash": hash_password(body.password),
            "business_id": biz_id, "role": "owner", "staff_id": None, "active": True, "created_at": utcnow()}
    await db.users.insert_one(dict(user))
    await start_session(response, request, user["id"])
    return _user_out(user)


@router.post("/auth/login", response_model=UserOut)
async def login(body: LoginIn, request: Request, response: Response):
    user = await db.users.find_one({"email": body.email.lower()}, {"_id": 0})
    if not user or not verify_password(body.password, user["password_hash"]) or not user.get("active", True):
        raise HTTPException(401, "Invalid email or password")
    await start_session(response, request, user["id"])
    return _user_out(user)


@router.post("/auth/demo-login", response_model=UserOut)
async def demo_login(email: str, request: Request, response: Response):
    # Passwordless access is limited to an explicitly enabled local demo.
    if (os.getenv("APP_ENV") != "development"
            or os.getenv("BOOKLY_DEMO_LOGIN_ENABLED", "").lower() != "true"):
        raise HTTPException(404, "Not found")
    allowed = {"owner@luxe.demo", "alexey@luxe.demo", "owner@aura.demo"}
    normalized = email.lower()
    if normalized not in allowed:
        raise HTTPException(401, "Demo account not available")
    user = await db.users.find_one({"email": normalized}, {"_id": 0})
    if not user or not user.get("active", True):
        raise HTTPException(401, "Demo account not available")
    await start_session(response, request, user["id"])
    return _user_out(user)


@router.post("/auth/logout")
async def logout(request: Request, response: Response):
    await end_session(response, request)
    return {"ok": True}


@router.get("/auth/me", response_model=MeOut)
async def me(p: Principal = Depends(current_principal)):
    b = await db.businesses.find_one({"id": p.business_id}, {"_id": 0})
    if not b:
        raise HTTPException(401, "Business not found")
    now = biz_now(BusinessSettings(**b["settings"]))
    return MeOut(user=_user_out(p.user), business=Business(**b), today=now.date().isoformat(),
                 now_time=now.strftime("%H:%M"))


@router.put("/business", response_model=Business)
async def update_business(body: BusinessUpdate, p: Principal = Depends(require_owner)):
    await db.businesses.update_one({"id": p.business_id}, {"$set": body.model_dump()})
    b = await db.businesses.find_one({"id": p.business_id}, {"_id": 0})
    return Business(**b)
