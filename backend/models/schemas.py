"""All request/response models. Mirrored by hand in frontend/src/lib/types.ts — keep in sync."""
import uuid
from datetime import datetime, timezone
from typing import Literal, Optional

from typing import Annotated

from pydantic import AfterValidator, BaseModel, EmailStr, Field, field_validator


def new_id() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


UTCDatetime = Annotated[datetime, AfterValidator(lambda d: d if d.tzinfo else d.replace(tzinfo=timezone.utc))]

HHMM = r"^([01]\d|2[0-3]):[0-5]\d$"
DATE = r"^\d{4}-\d{2}-\d{2}$"

Role = Literal["owner", "staff"]
BookingStatus = Literal["pending", "confirmed", "completed", "cancelled", "no_show"]
BookingMode = Literal["full", "simple"]
Lang = Literal["ru", "en"]


class DaySchedule(BaseModel):
    enabled: bool = True
    start: str = Field("09:00", pattern=HHMM)
    end: str = Field("18:00", pattern=HHMM)
    break_start: Optional[str] = Field(None, pattern=HHMM)
    break_end: Optional[str] = Field(None, pattern=HHMM)


def default_week(start="09:00", end="20:00", weekend_off=False) -> list[DaySchedule]:
    return [DaySchedule(enabled=not (weekend_off and i >= 5), start=start, end=end) for i in range(7)]


class BusinessSettings(BaseModel):
    booking_mode: BookingMode = "full"
    slot_step: int = Field(30, ge=5, le=240)
    min_notice_minutes: int = Field(60, ge=0, le=10080)
    max_days_ahead: int = Field(30, ge=1, le=365)
    cancellation_hours: int = Field(12, ge=0, le=720)
    allow_client_cancel: bool = True
    auto_confirm: bool = True
    reminder_confirmation: bool = True
    reminder_24h: bool = True
    reminder_2h: bool = True
    currency: str = Field("USD", min_length=1, max_length=8)
    bot_language: Lang = "en"
    timezone: str = "Europe/Moscow"
    bot_welcome: str = ""
    working_hours: list[DaySchedule] = Field(default_factory=default_week)

    @field_validator("working_hours")
    @classmethod
    def seven_days(cls, v):
        if len(v) != 7:
            raise ValueError("working_hours must have 7 days")
        return v


class Business(BaseModel):
    id: str
    name: str
    type: str
    phone: str = ""
    address: str = ""
    settings: BusinessSettings


class BusinessUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    type: str = Field(min_length=1, max_length=60)
    phone: str = ""
    address: str = ""
    settings: BusinessSettings


# ---------- auth ----------
class RegisterIn(BaseModel):
    business_name: str = Field(min_length=2, max_length=120)
    business_type: str = Field(min_length=1, max_length=60)
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    currency: str = Field("USD", min_length=1, max_length=8)
    language: Lang = "en"


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: Role
    staff_id: Optional[str] = None


class MeOut(BaseModel):
    user: UserOut
    business: Business
    today: str
    now_time: str


# ---------- staff / services ----------
class StaffIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    position: str = ""
    color: str = "#0284C7"
    avatar_url: str = ""
    phone: str = ""
    service_ids: list[str] = []
    schedule: list[DaySchedule] = Field(default_factory=default_week)
    active: bool = True
    login_email: Optional[EmailStr] = None
    login_password: Optional[str] = Field(None, min_length=8, max_length=128)


class Staff(BaseModel):
    id: str
    name: str
    position: str = ""
    color: str = "#0284C7"
    avatar_url: str = ""
    phone: str = ""
    service_ids: list[str] = []
    schedule: list[DaySchedule]
    active: bool = True
    login_email: Optional[str] = None


class ServiceIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    category: str = ""
    duration: int = Field(ge=5, le=600)
    price: float = Field(ge=0)
    description: str = ""
    active: bool = True


class Service(ServiceIn):
    id: str


# ---------- clients ----------
class ClientIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    phone: str = Field("", max_length=40)
    email: str = ""
    telegram_username: str = ""
    notes: str = ""


class Client(ClientIn):
    id: str
    telegram_chat_id: Optional[str] = None
    created_at: UTCDatetime


class ClientWithStats(Client):
    visits: int = 0
    total_spent: float = 0
    last_visit: Optional[str] = None
    bookings_count: int = 0


# ---------- bookings ----------
class BookingIn(BaseModel):
    client_id: Optional[str] = None
    client_name: Optional[str] = Field(None, max_length=120)
    client_phone: Optional[str] = Field(None, max_length=40)
    service_id: str
    staff_id: Optional[str] = None
    date: str = Field(pattern=DATE)
    start_time: str = Field(pattern=HHMM)
    notes: str = ""


class BookingUpdate(BaseModel):
    staff_id: Optional[str] = None
    date: str = Field(pattern=DATE)
    start_time: str = Field(pattern=HHMM)
    notes: str = ""


class StatusIn(BaseModel):
    status: BookingStatus


class Booking(BaseModel):
    id: str
    client_id: str
    client_name: str
    client_phone: str = ""
    service_id: str
    service_name: str
    staff_id: str
    staff_name: str
    date: str
    start_time: str
    end_time: str
    duration: int
    price: float
    status: BookingStatus
    source: Literal["admin", "telegram"]
    notes: str = ""
    created_at: UTCDatetime


class Slot(BaseModel):
    time: str
    staff_ids: list[str]


# ---------- notifications ----------
class Notification(BaseModel):
    id: str
    booking_id: str
    client_name: str
    kind: Literal["confirmation", "reminder_24h", "reminder_2h", "cancellation"]
    channel: Literal["telegram", "none"]
    send_at: str
    status: Literal["pending", "sent", "skipped", "cancelled"]
    text: str
    sent_at: Optional[str] = None


# ---------- bot ----------
class BotButton(BaseModel):
    text: str
    data: str


class BotMessage(BaseModel):
    id: str
    chat_id: str
    sender: Literal["bot", "user"]
    text: str
    buttons: list[list[BotButton]] = []
    created_at: UTCDatetime


class BotUpdateIn(BaseModel):
    chat_id: str = Field(min_length=1, max_length=40)
    first_name: str = Field("Guest", max_length=60)
    username: str = Field("", max_length=60)
    text: Optional[str] = Field(None, max_length=500)
    callback_data: Optional[str] = Field(None, max_length=100)


class BotChat(BaseModel):
    chat_id: str
    first_name: str
    username: str = ""
    last_text: str = ""
    updated_at: UTCDatetime


# ---------- stats ----------
class SeriesPoint(BaseModel):
    date: str
    revenue: float
    bookings: int


class NamedStat(BaseModel):
    id: str = ""
    name: str
    bookings: int = 0
    completed: int = 0
    revenue: float = 0


class StatusCount(BaseModel):
    status: str
    count: int


class DashboardOut(BaseModel):
    today_bookings: int
    today_expected: float
    month_revenue: float
    month_bookings: int
    new_clients_month: int
    cancellation_rate: float
    upcoming: list[Booking]
    revenue_series: list[SeriesPoint]
    status_breakdown: list[StatusCount]
    top_services: list[NamedStat]


class ReportTotals(BaseModel):
    bookings: int
    completed: int
    cancelled: int
    no_show: int
    revenue: float
    avg_check: float
    new_clients: int
    telegram_share: float


class ReportOut(BaseModel):
    date_from: str
    date_to: str
    totals: ReportTotals
    by_service: list[NamedStat]
    by_staff: list[NamedStat]
    by_weekday: list[StatusCount]
    daily: list[SeriesPoint]
