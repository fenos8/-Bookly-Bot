import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarCheck2, CircleDollarSign, Plus, TrendingDown, UserPlus, CalendarRange } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PageHeader, Panel, SkeletonRows, StatusBadge } from "@/components/common";
import { BookingDetailsDialog, NewBookingDialog } from "@/components/BookingDialogs";
import { apiGet } from "@/lib/api";
import { fmtDate, money } from "@/lib/format";
import { useBiz } from "@/lib/hooks";
import { useT } from "@/lib/i18n";
import type { DictKey } from "@/lib/i18n";
import type { Booking, Dashboard as D } from "@/lib/types";

function Kpi({ icon: Icon, label, value, sub, testId, accent }: { icon: typeof CalendarCheck2; label: string; value: string; sub?: string; testId: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border border-border/80 p-5 shadow-[0_14px_36px_-32px_rgba(32,49,38,.42)] bb-fade-up ${accent ? "bg-primary text-primary-foreground" : "bg-card"}`} data-testid={testId}>
      <div className="flex items-center justify-between">
        <p className={`text-xs font-medium ${accent ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{label}</p>
        <Icon className="size-4 opacity-70" />
      </div>
      <p className="mt-3 font-mono-num text-[1.8rem] font-semibold tracking-[-0.045em] md:text-3xl" data-testid={`${testId}-value`}>{value}</p>
      {sub && <p className={`mt-1 text-xs ${accent ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{sub}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { t, lang } = useT();
  const { currency, me } = useBiz();
  const q = useQuery({ queryKey: ["dashboard"], queryFn: () => apiGet<D>("/stats/dashboard") });
  const [newOpen, setNewOpen] = useState(false);
  const [sel, setSel] = useState<Booking | null>(null);
  const d = q.data;
  const m = (v: number) => money(v, currency, lang);

  return (
    <>
      <PageHeader title={`${t("dash_title")} · ${me.business.name}`} sub={`${fmtDate(me.today, lang, "EEEE, d MMMM")} · ${t("dash_sub")}`}>
        <Button onClick={() => setNewOpen(true)} data-testid="dashboard-new-booking-button"><Plus className="size-4" />{t("new_booking")}</Button>
      </PageHeader>
      {q.isError ? <Panel><ErrorState onRetry={() => q.refetch()} /></Panel> : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-5">
            {!d ? Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />) : (
              <>
                <Kpi accent icon={CalendarCheck2} label={t("kpi_today")} value={String(d.today_bookings)} sub={`${m(d.today_expected)} ${t("kpi_expected")}`} testId="kpi-today" />
                <Kpi icon={CircleDollarSign} label={t("kpi_month_rev")} value={m(d.month_revenue)} testId="kpi-month-revenue" />
                <Kpi icon={CalendarRange} label={t("kpi_month_book")} value={String(d.month_bookings)} testId="kpi-month-bookings" />
                <Kpi icon={UserPlus} label={t("kpi_new_clients")} value={String(d.new_clients_month)} testId="kpi-new-clients" />
                <Kpi icon={TrendingDown} label={t("kpi_cancel_rate")} value={`${d.cancellation_rate}%`} testId="kpi-cancel-rate" />
              </>
            )}
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title={t("chart_revenue")} className="lg:col-span-2">
              {!d ? <SkeletonRows n={6} /> : (
                <div className="h-64" data-testid="revenue-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={d.revenue_series} margin={{ left: 0, right: 8, top: 8 }}>
                      <defs>
                        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(8)} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} width={56} />
                      <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }}
                        labelFormatter={(l: string) => fmtDate(l, lang)} formatter={(v: number, n: string) => [n === "revenue" ? m(v) : v, n === "revenue" ? t("revenue") : t("chart_bookings")]} />
                      <Area type="monotone" dataKey="revenue" stroke="var(--chart-1)" strokeWidth={2} fill="url(#rev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>
            <Panel title={t("upcoming")}>
              {!d ? <SkeletonRows /> : d.upcoming.length === 0 ? <EmptyState title={t("no_upcoming")} /> : (
                <ul className="divide-y" data-testid="upcoming-list">
                  {d.upcoming.map((b) => (
                    <li key={b.id}>
                      <button onClick={() => setSel(b)} className="flex w-full items-center gap-2.5 py-2.5 text-left transition-colors duration-150 hover:bg-muted/40" data-testid={`upcoming-item-${b.id}`}>
                        <div className="w-12 shrink-0 text-center">
                          <p className="font-mono-num text-sm font-semibold">{b.start_time}</p>
                          <p className="text-[11px] text-muted-foreground">{b.date === me.today ? t("today") : fmtDate(b.date, lang, "d MMM")}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{b.client_name}</p>
                          <p className="truncate text-xs text-muted-foreground">{b.service_name} · {b.staff_name}</p>
                        </div>
                        <div className="max-w-[76px] shrink-0 [&>span]:whitespace-normal [&>span]:text-center [&>span]:text-[10px] [&>span]:leading-tight"><StatusBadge status={b.status} /></div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title={t("top_services")}>
              {!d ? <SkeletonRows /> : d.top_services.length === 0 ? <EmptyState title={t("empty_title")} /> : (
                <div className="space-y-3" data-testid="top-services">
                  {d.top_services.map((s) => {
                    const max = d.top_services[0].bookings || 1;
                    return (
                      <div key={s.id}>
                        <div className="mb-1 flex justify-between text-sm"><span className="truncate">{s.name}</span><span className="font-mono-num text-muted-foreground">{s.bookings} · {m(s.revenue)}</span></div>
                        <div className="h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${(s.bookings / max) * 100}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>
            <Panel title={t("status_mix")}>
              {!d ? <SkeletonRows /> : (
                <div className="h-52" data-testid="status-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={d.status_breakdown.map((s) => ({ ...s, label: t(`st_${s.status}` as DictKey) }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} width={40} />
                      <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
                      <Bar dataKey="count" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>
          </div>
        </>
      )}
      <NewBookingDialog open={newOpen} onOpenChange={setNewOpen} />
      <BookingDetailsDialog booking={sel} onClose={() => setSel(null)} />
    </>
  );
}