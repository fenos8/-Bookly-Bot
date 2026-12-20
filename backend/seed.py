"""Idempotent demo seed: two isolated businesses with staff, services, clients, ~3 months of
bookings and reminder log. Only rows of the two demo business ids are replaced.
Run: cd /app/backend && python seed.py"""
import asyncio
import os
import random
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from lib.auth import hash_password
from lib.db import db, ensure_indexes
from models.schemas import BusinessSettings, DaySchedule, new_id

# Set BOOKLY_DEMO_PASSWORD in the environment before running this seed.
PASSWORD = os.environ["BOOKLY_DEMO_PASSWORD"]
TENANT_COLLS = ["staff", "services", "clients", "bookings", "notifications", "bot_messages", "bot_sessions"]


def week(start, end, off=(), brk=None):
    return [DaySchedule(enabled=i not in off, start=start, end=end,
                        break_start=brk[0] if brk else None, break_end=brk[1] if brk else None).model_dump()
            for i in range(7)]


BIZ = [
    {
        "id": "demo-luxe", "name": "Luxe Barbershop", "type": "barbershop", "phone": "+7 495 120-44-10",
        "address": "Москва, ул. Покровка, 17",
        "settings": dict(currency="RUB", bot_language="ru", timezone="Europe/Moscow", booking_mode="full",
                         slot_step=30, working_hours=week("10:00", "21:00")),
        "owner": ("owner@luxe.demo", "Максим Орлов"),
        "services": [("Мужская стрижка", "Стрижки", 60, 2200), ("Стрижка машинкой", "Стрижки", 30, 1200),
                     ("Стрижка + борода", "Комплекс", 90, 3400), ("Моделирование бороды", "Борода", 45, 1500),
                     ("Королевское бритьё", "Борода", 60, 2500), ("Детская стрижка", "Стрижки", 45, 1400),
                     ("Камуфляж седины", "Уход", 30, 1600)],
        "staff": [("Алексей Смирнов", "Старший барбер", "#0284C7", "https://images.unsplash.com/photo-1576533247967-79124db83e48?w=200&h=200&fit=crop", [0, 1, 2, 3, 4, 5, 6], (5, 6), "alexey@luxe.demo"),
                  ("Иван Кузнецов", "Барбер", "#10B981", "", [0, 1, 2, 3, 5], (0,), None),
                  ("Тимур Алиев", "Барбер-стилист", "#F59E0B", "", [0, 2, 3, 4, 6], (2,), None)],
        "clients": ["Дмитрий Соколов", "Андрей Попов", "Сергей Лебедев", "Николай Козлов", "Павел Новиков",
                    "Артём Морозов", "Егор Волков", "Кирилл Зайцев", "Роман Павлов", "Михаил Семёнов",
                    "Владимир Голубев", "Денис Виноградов", "Олег Богданов", "Илья Воробьёв", "Антон Фёдоров",
                    "Григорий Михайлов", "Станислав Беляев", "Фёдор Тарасов", "Евгений Белов", "Никита Комаров",
                    "Юрий Орлов", "Василий Киселев", "Арсений Макаров", "Глеб Андреев", "Лев Ковалёв",
                    "Марк Ильин", "Тимофей Гусев", "Богдан Титов", "Ярослав Кузьмин", "Матвей Кудрявцев"],
        "phone_fmt": "+7 9{:02d} {:03d}-{:02d}-{:02d}",
    },
    {
        "id": "demo-aura", "name": "Aura Beauty & Spa", "type": "beauty_salon", "phone": "+49 30 5557 2210",
        "address": "Kastanienallee 42, Berlin",
        "settings": dict(currency="EUR", bot_language="en", timezone="Europe/Berlin", booking_mode="simple",
                         slot_step=15, cancellation_hours=24, working_hours=week("09:00", "20:00", off=(6,))),
        "owner": ("owner@aura.demo", "Sophie Becker"),
        "services": [("Signature facial", "Skin care", 60, 85), ("Hydra peel", "Skin care", 45, 70),
                     ("Classic manicure", "Nails", 45, 35), ("Gel polish", "Nails", 60, 45),
                     ("Relaxing massage", "Body", 60, 75), ("Hot stone massage", "Body", 90, 105),
                     ("Brow shaping", "Brows & lashes", 30, 25), ("Lash lift", "Brows & lashes", 60, 60)],
        "staff": [("Elena Volkova", "Senior cosmetologist", "#E11D48", "https://images.unsplash.com/photo-1607746882042-944635dfe10e?w=200&h=200&fit=crop", [0, 1, 6, 7], (6,), "elena@aura.demo"),
                  ("Daria Petrova", "Nail & brow artist", "#8B5CF6", "https://images.unsplash.com/photo-1581841064838-a470c740e8ee?w=200&h=200&fit=crop", [2, 3, 6, 7], (0, 6), None),
                  ("Mia Schneider", "Massage therapist", "#0EA5E9", "", [4, 5], (3, 6), None)],
        "clients": ["Anna Müller", "Laura Schmidt", "Julia Wagner", "Lena Fischer", "Hannah Weber", "Clara Hoffmann",
                    "Emily Schulz", "Marie Koch", "Lea Richter", "Nina Klein", "Sarah Wolf", "Paula Neumann",
                    "Lisa Schwarz", "Emma Zimmermann", "Mila Braun", "Sophia Krüger", "Ella Hartmann", "Ida Lange",
                    "Greta Werner", "Frida Krause", "Olivia Lehmann", "Charlotte Köhler", "Amelie Maier",
                    "Johanna Huber", "Luisa Kaiser", "Victoria Fuchs", "Isabel Peters", "Zoe Scholz"],
        "phone_fmt": "+49 15{:01d} {:03d} {:02d}{:02d}",
    },
]


TR = dict(zip("абвгдеёжзийклмнопрстуфхцчшщыэюяь", ["a","b","v","g","d","e","e","zh","z","i","y","k","l","m","n","o","p","r","s","t","u","f","kh","ts","ch","sh","sch","y","e","yu","ya",""]))


def translit(w):
    return "".join(TR.get(ch, ch) for ch in w.lower()).replace("ü", "u").replace("ö", "o")


def hm(m):
    return f"{m // 60:02d}:{m % 60:02d}"


async def seed_business(cfg, rng):
    bid = cfg["id"]
    for c in TENANT_COLLS:
        await db[c].delete_many({"business_id": bid})
    await db.users.delete_many({"business_id": bid})
    await db.businesses.delete_one({"id": bid})
    settings = BusinessSettings(**cfg["settings"])
    await db.businesses.insert_one({"id": bid, "name": cfg["name"], "type": cfg["type"], "phone": cfg["phone"],
                                    "address": cfg["address"], "settings": settings.model_dump(),
                                    "created_at": datetime.now(timezone.utc)})
    tz = ZoneInfo(settings.timezone)
    now = datetime.now(tz).replace(tzinfo=None)
    today = now.date()
    services = []
    for name, cat, dur, price in cfg["services"]:
        services.append({"id": new_id(), "business_id": bid, "name": name, "category": cat, "duration": dur,
                         "price": float(price), "description": "", "active": True,
                         "created_at": datetime.now(timezone.utc)})
    await db.services.insert_many([dict(s) for s in services])
    owner_email, owner_name = cfg["owner"]
    await db.users.insert_one({"id": new_id(), "email": owner_email, "name": owner_name, "role": "owner",
                               "password_hash": hash_password(PASSWORD), "business_id": bid, "staff_id": None,
                               "active": True, "created_at": datetime.now(timezone.utc)})
    staff = []
    for name, pos, color, avatar, svc_idx, off, login in cfg["staff"]:
        sid = new_id()
        staff.append({"id": sid, "business_id": bid, "name": name, "position": pos, "color": color,
                      "avatar_url": avatar, "phone": "", "service_ids": [services[i]["id"] for i in svc_idx if i < len(services)],
                      "schedule": week(settings.working_hours[0].start, settings.working_hours[0].end, off=off,
                                       brk=("14:00", "15:00")),
                      "active": True, "login_email": login, "created_at": datetime.now(timezone.utc)})
        if login:
            await db.users.insert_one({"id": new_id(), "email": login, "name": name, "role": "staff",
                                       "password_hash": hash_password(PASSWORD), "business_id": bid,
                                       "staff_id": sid, "active": True, "created_at": datetime.now(timezone.utc)})
    await db.staff.insert_many([dict(s) for s in staff])
    clients = []
    for i, name in enumerate(cfg["clients"]):
        created = datetime.now(timezone.utc) - timedelta(days=rng.randint(0, 120))
        tg = i % 3 != 2
        clients.append({"id": new_id(), "business_id": bid, "name": name,
                        "phone": cfg["phone_fmt"].format(rng.randint(10, 99), rng.randint(100, 999), rng.randint(10, 99), rng.randint(10, 99)),
                        "email": "", "telegram_username": translit(name.split()[0]).lower() + str(rng.randint(10, 99)) if tg else "",
                        "telegram_chat_id": str(700000000 + i * 137 + (1 if bid == "demo-luxe" else 2)) if tg else None,
                        "notes": "", "created_at": created})
    clients[0]["notes"] = "VIP · prefers morning slots" if bid == "demo-aura" else "Постоянный клиент, любит эспрессо"
    await db.clients.insert_many([dict(c) for c in clients])

    bookings, notifs = [], []
    svc_by_id = {s["id"]: s for s in services}
    for offset in range(-75, 15):
        d = today + timedelta(days=offset)
        wd = d.weekday()
        bh = settings.working_hours[wd]
        if not bh.enabled:
            continue
        for st in staff:
            sd = st["schedule"][wd]
            if not sd["enabled"] or not st["service_ids"]:
                continue
            t, end = int(sd["start"][:2]) * 60, int(sd["end"][:2]) * 60
            fill = 0.62 if offset < 0 else (0.5 if offset < 4 else 0.25)
            while t < end:
                svc = svc_by_id[rng.choice(st["service_ids"])]
                dur = svc["duration"]
                if t + dur > end or (t < 15 * 60 and t + dur > 14 * 60):
                    t = 15 * 60 if t < 15 * 60 else t + 30
                    continue
                if rng.random() < fill:
                    start_dt = datetime.combine(d, datetime.min.time()) + timedelta(minutes=t)
                    past = start_dt < now
                    if past:
                        status = rng.choices(["completed", "cancelled", "no_show"], [88, 8, 4])[0]
                    else:
                        status = rng.choices(["confirmed", "pending", "cancelled"], [85, 8, 7])[0]
                    c = rng.choice(clients)
                    src = "telegram" if c["telegram_chat_id"] and rng.random() < 0.6 else "admin"
                    b = {"id": new_id(), "business_id": bid, "client_id": c["id"], "client_name": c["name"],
                         "client_phone": c["phone"], "service_id": svc["id"], "service_name": svc["name"],
                         "staff_id": st["id"], "staff_name": st["name"], "date": d.isoformat(), "start_time": hm(t),
                         "end_time": hm(t + dur), "duration": dur, "price": svc["price"], "status": status,
                         "source": src, "notes": "",
                         "created_at": (start_dt - timedelta(days=rng.randint(1, 10))).replace(tzinfo=timezone.utc)}
                    bookings.append(b)
                    if c["telegram_chat_id"] and offset >= -7 and status != "cancelled":
                        for kind, delta in (("confirmation", timedelta(days=2)), ("reminder_24h", timedelta(hours=24)),
                                            ("reminder_2h", timedelta(hours=2))):
                            at = start_dt - delta
                            from lib.notifications import notification_text
                            notifs.append({"id": new_id(), "business_id": bid, "booking_id": b["id"],
                                           "client_name": c["name"], "kind": kind, "channel": "telegram",
                                           "chat_id": c["telegram_chat_id"], "send_at": at.strftime("%Y-%m-%dT%H:%M"),
                                           "status": "sent" if at <= now else "pending",
                                           "text": notification_text(settings.bot_language, kind, cfg["name"], b),
                                           "sent_at": at.strftime("%Y-%m-%dT%H:%M") if at <= now else None})
                    t += dur
                else:
                    t += 30
    if bookings:
        await db.bookings.insert_many(bookings)
    if notifs:
        await db.notifications.insert_many(notifs)
    print(f"{cfg['name']}: {len(services)} services, {len(staff)} staff, {len(clients)} clients, "
          f"{len(bookings)} bookings, {len(notifs)} notifications")


async def main():
    await ensure_indexes()
    rng = random.Random(42)
    for cfg in BIZ:
        await seed_business(cfg, rng)


if __name__ == "__main__":
    asyncio.run(main())
