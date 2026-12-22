"""Cookie-session auth: bcrypt_sha256 password hashes (with legacy bcrypt verification),
opaque random session tokens (only their sha256 is stored), and per-request principal lookup."""
import hashlib
import secrets
from dataclasses import dataclass
from datetime import timedelta
from typing import Optional

from fastapi import Depends, HTTPException, Request, Response
from passlib.context import CryptContext

from lib.db import db
from models.schemas import utcnow

COOKIE = "bookly_session"
SESSION_DAYS = 14
pwd = CryptContext(schemes=["bcrypt_sha256", "bcrypt"], deprecated="auto")


def hash_password(p: str) -> str:
    return pwd.hash(p)


def verify_password(p: str, h: str) -> bool:
    try:
        return pwd.verify(p, h)
    except Exception:
        return False


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


async def start_session(response: Response, request: Request, user_id: str) -> None:
    token = secrets.token_urlsafe(32)
    await db.sessions.insert_one({
        "token_hash": _digest(token), "user_id": user_id,
        "created_at": utcnow(), "expires_at": utcnow() + timedelta(days=SESSION_DAYS),
    })
    https = request.headers.get("x-forwarded-proto", request.url.scheme) == "https"
    response.set_cookie(COOKIE, token, httponly=True, secure=https, samesite="lax",
                        max_age=SESSION_DAYS * 86400, path="/")


async def end_session(response: Response, request: Request) -> None:
    token = request.cookies.get(COOKIE)
    if token:
        await db.sessions.delete_one({"token_hash": _digest(token)})
    response.delete_cookie(COOKIE, path="/")


@dataclass
class Principal:
    user_id: str
    business_id: str
    role: str  # owner | staff
    staff_id: Optional[str]
    user: dict

    @property
    def is_owner(self) -> bool:
        return self.role == "owner"


async def current_principal(request: Request) -> Principal:
    token = request.cookies.get(COOKIE)
    if not token:
        raise HTTPException(401, "Not signed in")
    sess = await db.sessions.find_one({"token_hash": _digest(token)})
    if not sess:
        raise HTTPException(401, "Session expired")
    exp = sess["expires_at"]
    if exp.tzinfo is None:
        from datetime import timezone
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < utcnow():
        raise HTTPException(401, "Session expired")
    user = await db.users.find_one({"id": sess["user_id"]}, {"_id": 0})
    if not user or not user.get("active", True):
        raise HTTPException(401, "Account disabled")
    return Principal(user["id"], user["business_id"], user["role"], user.get("staff_id"), user)


async def require_owner(p: Principal = Depends(current_principal)) -> Principal:
    if not p.is_owner:
        raise HTTPException(403, "Only the business owner can do this")
    return p
