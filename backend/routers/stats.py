from collections import defaultdict
from datetime import date as Date, timedelta

from fastapi import APIRouter, Depends, HTTPException

from lib.auth import Principal, current_principal, require_owner
from lib.booking_core import biz_now, load_business
from lib.scope import repo
from models.schemas import (BusinessSettings, DashboardOut, NamedStat, ReportOut, ReportTotals, SeriesPoint,
                            StatusCount)

router = APIRouter()


@router.get("/stats/dashboard", response_model=DashboardOut)
async def dashboard(p: Principal = Depends(current_principal)):
    biz = await load_business(p.business_id)
    now = biz_now(BusinessSettings(**biz["settings"]))
    today = now.date()
    R = repo(p.business_id)
    own = {} if p.is_owner else {"staff_id": p.staff_id or "__none__"}
    start = (today - timedelta(days=29)).isoformat()
    month_start = today.replace(day=1).isoformat()
    rows = await R.bookings.find({"date": {"$gte": min(start, month_start)}, **own})
    t = today.isoformat()
    today_rows = [b for b in rows if b["date"] == t and b["status"] != "cancelled"]
    month = [b for b in rows if month_start <= b["date"] <= t]
    series = {(today - timedelta(days=i)).isoformat(): [0.0, 0] for i in range(29, -1, -1)}
    status = defaultdict(int)
    top = defaultdict(lambda: NamedStat(name=""))
    for b in rows:
        if b["date"] in series and b["date"] <= t:
            series[b["date"]][1] += 1
            if b["status"] == "completed":
                series[b["date"]][0] += b["price"]
        if start <= b["date"] <= t:
            status[b["status"]] += 1
            ns = top[b["service_id"]]
            ns.id, ns.name = b["service_id"], b["service_name"]
            ns.bookings += 1
            if b["status"] == "completed":
                ns.completed += 1
                ns.revenue += b["price"]
    upcoming = await R.bookings.find({"$or": [{"date": t, "start_time": {"$gte": now.strftime("%H:%M")}},
                                              {"date": {"$gt": t}}],
                                      "status": {"$in": ["pending", "confirmed"]}, **own},
                                     sort=[("date", 1), ("start_time", 1)], limit=8)
    total30 = sum(status.values())
    new_clients = await R.clients.count({"created_at": {"$gte": __import__("datetime").datetime.fromisoformat(month_start)}})
    return DashboardOut(
        today_bookings=len(today_rows), today_expected=sum(b["price"] for b in today_rows),
        month_revenue=sum(b["price"] for b in month if b["status"] == "completed"),
        month_bookings=len([b for b in month if b["status"] != "cancelled"]),
        new_clients_month=new_clients,
        cancellation_rate=round((status["cancelled"] + status["no_show"]) / total30 * 100, 1) if total30 else 0,
        upcoming=upcoming,
        revenue_series=[SeriesPoint(date=d, revenue=v[0], bookings=v[1]) for d, v in series.items()],
        status_breakdown=[StatusCount(status=k, count=v) for k, v in status.items()],
        top_services=sorted(top.values(), key=lambda x: -x.bookings)[:5],
    )


@router.get("/stats/report", response_model=ReportOut)
async def report(date_from: str, date_to: str, p: Principal = Depends(require_owner)):
    try:
        d0, d1 = Date.fromisoformat(date_from), Date.fromisoformat(date_to)
    except ValueError:
        raise HTTPException(422, "Invalid date")
    if d1 < d0 or (d1 - d0).days > 366:
        raise HTTPException(422, "Invalid date range")
    R = repo(p.business_id)
    rows = await R.bookings.find({"date": {"$gte": date_from, "$lte": date_to}}, limit=20000)
    by_service, by_staff = {}, {}
    weekday = [0] * 7
    daily = {(d0 + timedelta(days=i)).isoformat(): [0.0, 0] for i in range((d1 - d0).days + 1)}
    for b in rows:
        for key, name, bucket in ((b["service_id"], b["service_name"], by_service), (b["staff_id"], b["staff_name"], by_staff)):
            ns = bucket.setdefault(key, NamedStat(id=key, name=name))
            ns.bookings += 1
            if b["status"] == "completed":
                ns.completed += 1
                ns.revenue += b["price"]
        weekday[Date.fromisoformat(b["date"]).weekday()] += 1
        daily[b["date"]][1] += 1
        if b["status"] == "completed":
            daily[b["date"]][0] += b["price"]
    completed = [b for b in rows if b["status"] == "completed"]
    revenue = sum(b["price"] for b in completed)
    import datetime as dt
    new_clients = await R.clients.count({"created_at": {"$gte": dt.datetime.fromisoformat(date_from),
                                                        "$lt": dt.datetime.fromisoformat(date_to) + timedelta(days=1)}})
    return ReportOut(
        date_from=date_from, date_to=date_to,
        totals=ReportTotals(bookings=len(rows), completed=len(completed),
                            cancelled=sum(b["status"] == "cancelled" for b in rows),
                            no_show=sum(b["status"] == "no_show" for b in rows), revenue=revenue,
                            avg_check=round(revenue / len(completed), 2) if completed else 0,
                            new_clients=new_clients,
                            telegram_share=round(sum(b["source"] == "telegram" for b in rows) / len(rows) * 100, 1) if rows else 0),
        by_service=sorted(by_service.values(), key=lambda x: -x.revenue),
        by_staff=sorted(by_staff.values(), key=lambda x: -x.revenue),
        by_weekday=[StatusCount(status=str(i), count=c) for i, c in enumerate(weekday)],
        daily=[SeriesPoint(date=d, revenue=v[0], bookings=v[1]) for d, v in daily.items()],
    )
