import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, ErrorState, PageHeader, nativeSelect } from "@/components/common";
import { BookingDetailsDialog, NewBookingDialog } from "@/components/BookingDialogs";
import { apiGet } from "@/lib/api";
import { addDays, fmtDate, toMin, weekdayIdx } from "@/lib/format";
import { useBiz, useStaff } from "@/lib/hooks";
import { WEEKDAYS, useT } from "@/lib/i18n";
import type { Booking } from "@/lib/types";
import { cn } from "@/lib/utils";

const HOUR_PX = 64;

function Column({ items, dayStart, onPick, onEmpty, colorOf, label }: {
  items: Booking[]; dayStart: number; onPick: (b: Booking) => void; onEmpty: (time: string) => void; colorOf: (b: Booking) => string; label: (b: Booking) => string;
}) {
  return (
    <div className="relative border-l border-border/70" onClick={(e) => {
      const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
      const m = dayStart + Math.floor((y / HOUR_PX) * 2) * 30;
      onEmpty(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
    }}>
      {items.map((b) => {
        const top = ((toMin(b.start_time) - dayStart) / 60) * HOUR_PX;
        const h = Math.max((b.duration / 60) * HOUR_PX - 3, 22);
        return (
          <button key={b.id} onClick={(e) => { e.stopPropagation(); onPick(b); }} data-testid={`cal-booking-${b.id}`}
            className={cn("absolute inset-x-1 overflow-hidden rounded-lg border border-border/70 border-l-[3px] bg-card/95 px-2.5 py-2 text-left text-xs shadow-[0_3px_12px_-9px_rgba(25,45,34,.5)] transition-all duration-150 hover:z-10 hover:-translate-y-0.5 hover:shadow-md focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              b.status === "completed" && "opacity-70", b.status === "no_show" && "opacity-50 line-through", b.status === "pending" && "border-dashed")}
            style={{ top, height: h, borderLeftColor: colorOf(b), background: `color-mix(in oklab, ${colorOf(b)} 14%, var(--card))` }}>
            <p className="font-mono-num font-semibold">{b.start_time}–{b.end_time}</p>
            <p className="truncate font-medium">{b.client_name}</p>
            <p className="truncate text-muted-foreground">{label(b)}</p>
          </button>
        );
      })}
    </div>
  );
}

export default function Calendar() {
  const { t, lang } = useT();
  const { me, today, isOwner } = useBiz();
  const staff = useStaff();
  const [view, setView] = useState<"day" | "week">("day");
  const [date, setDate] = useState(today);
  const [weekStaff, setWeekStaff] = useState<string>("");
  const [sel, setSel] = useState<Booking | null>(null);
  const [nb, setNb] = useState<{ date?: string; staff_id?: string; start_time?: string } | null>(null);

  const weekStart = addDays(date, -weekdayIdx(date));
  const from = view === "day" ? date : weekStart;
  const to = view === "day" ? date : addDays(weekStart, 6);
  const q = useQuery({ queryKey: ["bookings", "cal", from, to], queryFn: () => apiGet<Booking[]>(`/bookings?date_from=${from}&date_to=${to}`) });
  const bookings = useMemo(() => (q.data ?? []).filter((b) => b.status !== "cancelled"), [q.data]);
  const active = (staff.data ?? []).filter((s) => s.active && (isOwner || s.id === me.user.staff_id));
  const colorMap = Object.fromEntries((staff.data ?? []).map((s) => [s.id, s.color]));
  const wh = me.business.settings.working_hours;
  const dayStart = Math.min(...wh.filter((d) => d.enabled).map((d) => toMin(d.start)), 9 * 60);
  const dayEnd = Math.max(...wh.filter((d) => d.enabled).map((d) => toMin(d.end)), 18 * 60);
  const hours = Array.from({ length: Math.ceil((dayEnd - dayStart) / 60) }, (_, i) => dayStart + i * 60);
  const height = hours.length * HOUR_PX;
  const step = view === "day" ? 1 : 7;
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekFiltered = bookings.filter((b) => !weekStaff || b.staff_id === weekStaff);
  const columns = view === "day" ? active.length : 7;

  return (
    <>
      <PageHeader title={t("nav_calendar")} sub={t("cal_sub")}>
        <div className="flex rounded-lg border p-0.5 text-sm">
          {(["day", "week"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} aria-pressed={view === v} data-testid={`cal-view-${v}`} className={cn("rounded-md px-3 py-1 transition-colors duration-150", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{t(v)}</button>
          ))}
        </div>
        <Button onClick={() => setNb({ date })} data-testid="cal-new-booking-button"><Plus className="size-4" />{t("new_booking")}</Button>
      </PageHeader>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon-sm" onClick={() => setDate(addDays(date, -step))} aria-label={t("prev")} data-testid="cal-prev-button"><ChevronLeft className="size-4" /></Button>
        <Button variant="outline" size="sm" onClick={() => setDate(today)} data-testid="cal-today-button">{t("today")}</Button>
        <Button variant="outline" size="icon-sm" onClick={() => setDate(addDays(date, step))} aria-label={t("next")} data-testid="cal-next-button"><ChevronRight className="size-4" /></Button>
        <p className="ml-2 font-heading text-lg font-semibold capitalize" data-testid="cal-range-label">
          {view === "day" ? fmtDate(date, lang, "EEEE, d MMMM yyyy") : `${fmtDate(from, lang, "d MMM")} – ${fmtDate(to, lang, "d MMM yyyy")}`}
        </p>
        {view === "week" && isOwner && (
          <select className={cn(nativeSelect, "ml-auto w-48")} value={weekStaff} onChange={(e) => setWeekStaff(e.target.value)} data-testid="cal-week-staff-select">
            <option value="">{t("all")}</option>
            {active.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </div>
      {q.isError ? <ErrorState onRetry={() => q.refetch()} /> : (
        <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_14px_36px_-32px_rgba(32,49,38,.42)]" data-testid="calendar-grid">
          <div style={{ minWidth: 64 + columns * 164 }}>
            <div className="sticky top-0 z-10 grid border-b bg-card/95 backdrop-blur" style={{ gridTemplateColumns: `64px repeat(${columns}, minmax(164px, 1fr))` }}>
              <div />
              {view === "day" ? active.map((s) => {
                const off = !s.schedule[weekdayIdx(date)]?.enabled || !wh[weekdayIdx(date)]?.enabled;
                return (
                  <div key={s.id} className="flex min-w-0 items-center gap-2 border-l border-border/70 bg-muted/20 px-3 py-3">
                    <Avatar name={s.name} url={s.avatar_url} color={s.color} size={28} />
                    <div className="min-w-0"><p className="truncate text-sm font-semibold">{s.name}</p><p className="truncate text-[11px] text-muted-foreground">{off ? t("off_day") : s.position}</p></div>
                  </div>
                );
              }) : weekDays.map((d, i) => (
                <button key={d} onClick={() => { setDate(d); setView("day"); }} className={cn("border-l border-border/70 px-3 py-3 text-left transition-colors duration-150 hover:bg-muted/50", d === today && "bg-primary/[0.06] text-primary")} data-testid={`cal-week-day-${i}`}>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{t(WEEKDAYS[i])}</p>
                  <p className={cn("mt-0.5 inline-flex size-8 items-center justify-center rounded-full font-mono-num text-base font-semibold", d === today && "bg-primary text-primary-foreground")}>{d.slice(8)}</p>
                </button>
              ))}
            </div>
            <div className={cn("relative grid", q.isLoading && "animate-pulse")} style={{ gridTemplateColumns: `64px repeat(${columns}, minmax(164px, 1fr))`, height }}>
              <div className="relative">
                {hours.map((h, i) => <span key={h} className="absolute right-2 -translate-y-1/2 font-mono-num text-[11px] text-muted-foreground" style={{ top: i * HOUR_PX + (i === 0 ? 8 : 0) }}>{`${String(h / 60).padStart(2, "0")}:00`}</span>)}
              </div>
              <div className="pointer-events-none absolute inset-0 left-16 border-t border-border/50">
                {hours.map((h, i) => <div key={h} className="absolute inset-x-0 border-t border-dashed border-border/80" style={{ top: i * HOUR_PX }} />)}
              </div>
              {view === "day"
                ? active.map((s) => (
                  <Column key={s.id} items={bookings.filter((b) => b.staff_id === s.id)} dayStart={dayStart} onPick={setSel}
                    onEmpty={(time) => setNb({ date, staff_id: s.id, start_time: time })} colorOf={() => s.color} label={(b) => b.service_name} />
                ))
                : weekDays.map((d) => (
                  <Column key={d} items={weekFiltered.filter((b) => b.date === d)} dayStart={dayStart} onPick={setSel}
                    onEmpty={(time) => setNb({ date: d, staff_id: weekStaff || undefined, start_time: time })} colorOf={(b) => colorMap[b.staff_id] ?? "#0284C7"} label={(b) => `${b.service_name} · ${b.staff_name}`} />
                ))}
            </div>
          </div>
        </div>
      )}
      <NewBookingDialog open={nb !== null} onOpenChange={(o) => !o && setNb(null)} defaults={nb ?? undefined} />
      <BookingDetailsDialog booking={sel} onClose={() => setSel(null)} />
    </>
  );
}