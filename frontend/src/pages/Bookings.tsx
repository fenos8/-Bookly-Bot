import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, ErrorState, PageHeader, Panel, SkeletonRows, StatusBadge, nativeSelect } from "@/components/common";
import { BookingDetailsDialog, NewBookingDialog } from "@/components/BookingDialogs";
import { apiGet } from "@/lib/api";
import { addDays, fmtDate, money } from "@/lib/format";
import { useBiz, useStaff } from "@/lib/hooks";
import { useT } from "@/lib/i18n";
import type { Booking, BookingStatus } from "@/lib/types";

const STATUSES: BookingStatus[] = ["pending", "confirmed", "completed", "cancelled", "no_show"];

export default function Bookings() {
  const { t, lang } = useT();
  const { today, currency, isOwner } = useBiz();
  const staff = useStaff();
  const [f, setF] = useState({ date_from: addDays(today, -7), date_to: addDays(today, 14), status: "", staff_id: "", q: "" });
  const [sel, setSel] = useState<Booking | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  const q = useQuery({ queryKey: ["bookings", "list", qs], queryFn: () => apiGet<Booking[]>(`/bookings?${qs}`) });
  const rows = q.data ?? [];

  return (
    <>
      <PageHeader title={t("nav_bookings")} sub={t("bookings_sub")}>
        <Button onClick={() => setNewOpen(true)} data-testid="bookings-new-button"><Plus className="size-4" />{t("new_booking")}</Button>
      </PageHeader>
      <Panel>
        <div className="mb-5 grid gap-2.5 rounded-xl border border-border/70 bg-muted/20 p-3 sm:grid-cols-2 xl:grid-cols-5">
          <Input aria-label={t("search")} placeholder={t("search")} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} data-testid="bookings-search-input" />
          <Input aria-label={t("date_from")} type="date" value={f.date_from} onChange={(e) => setF({ ...f, date_from: e.target.value })} data-testid="bookings-from-input" />
          <Input aria-label={t("date_to")} type="date" value={f.date_to} onChange={(e) => setF({ ...f, date_to: e.target.value })} data-testid="bookings-to-input" />
          <select aria-label={t("status")} className={nativeSelect} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} data-testid="bookings-status-filter">
            <option value="">{t("status")}: {t("all")}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`st_${s}`)}</option>)}
          </select>
          {isOwner && (
            <select aria-label={t("specialist")} className={nativeSelect} value={f.staff_id} onChange={(e) => setF({ ...f, staff_id: e.target.value })} data-testid="bookings-staff-filter">
              <option value="">{t("specialist")}: {t("all")}</option>
              {(staff.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </div>
        {q.isLoading ? <SkeletonRows n={8} /> : q.isError ? <ErrorState onRetry={() => q.refetch()} /> : rows.length === 0 ? (
          <EmptyState title={t("empty_title")} testId="bookings-empty" />
        ) : (
          <>
            <div className="mb-3 flex items-center"><p className="text-xs font-medium text-muted-foreground" data-testid="bookings-count">{t("total")}: <span className="font-mono-num font-semibold text-foreground">{rows.length}</span></p></div>
            <div className="overflow-x-auto rounded-xl border border-border/70"><Table data-testid="bookings-table">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("date")}</TableHead><TableHead>{t("client")}</TableHead><TableHead>{t("service")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("specialist")}</TableHead><TableHead className="text-right">{t("price")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice(0, 300).map((b) => (
                  <TableRow
                    key={b.id}
                    tabIndex={0}
                    aria-label={`${b.client_name}, ${b.service_name}, ${fmtDate(b.date, lang, "dd.MM")}, ${b.start_time}`}
                    className="cursor-pointer transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    onClick={() => setSel(b)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSel(b);
                      }
                    }}
                    data-testid={`booking-row-${b.id}`}
                  >
                    <TableCell className="whitespace-nowrap"><span className="font-mono-num">{fmtDate(b.date, lang, "dd.MM")} {b.start_time}</span></TableCell>
                    <TableCell><p className="font-medium">{b.client_name}</p><p className="text-xs text-muted-foreground">{b.client_phone}</p></TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1.5">{b.source === "telegram" && <Send className="size-3 text-sky-500" aria-label="Telegram" />}{b.service_name}</span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{b.staff_name}</TableCell>
                    <TableCell className="text-right font-mono-num">{money(b.price, currency, lang)}</TableCell>
                    <TableCell><StatusBadge status={b.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table></div>
          </>
        )}
      </Panel>
      <NewBookingDialog open={newOpen} onOpenChange={setNewOpen} />
      <BookingDetailsDialog booking={sel} onClose={() => setSel(null)} />
    </>
  );
}