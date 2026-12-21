import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, StatusBadge, nativeSelect } from "@/components/common";
import { apiGet, apiPatch, apiPost } from "@/lib/api";
import { errMsg, fmtDate, money } from "@/lib/format";
import { useBiz, useServices, useStaff } from "@/lib/hooks";
import { useT } from "@/lib/i18n";
import type { Booking, BookingIn, BookingStatus, ClientWithStats, Slot } from "@/lib/types";
import { cn } from "@/lib/utils";

export function invalidateBookingData(qc: ReturnType<typeof useQueryClient>) {
  for (const k of ["bookings", "dashboard", "clients", "client", "slots", "notifications", "report"]) qc.invalidateQueries({ queryKey: [k] });
}

function SlotPicker({ serviceId, date, staffId, exclude, value, onChange }: {
  serviceId: string; date: string; staffId: string; exclude?: string; value: string; onChange: (t: string) => void;
}) {
  const { t } = useT();
  const q = useQuery({
    queryKey: ["slots", serviceId, date, staffId, exclude],
    queryFn: () => apiGet<Slot[]>(`/slots?service_id=${serviceId}&date=${date}${staffId ? `&staff_id=${staffId}` : ""}${exclude ? `&exclude=${exclude}` : ""}`),
    enabled: !!serviceId && !!date,
  });
  useEffect(() => {
    if (q.data && value && !q.data.some((slot) => slot.time === value)) onChange("");
  }, [q.data, value, onChange]);
  if (!serviceId) return <p className="text-sm text-muted-foreground">{t("select_service_first")}</p>;
  if (q.isLoading) return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />{t("loading")}</div>;
  if (q.isError) return <p className="text-sm text-destructive">{t("load_failed")}</p>;
  if (!q.data?.length) return <p className="text-sm text-muted-foreground" data-testid="no-slots-message">{t("no_slots")}</p>;
  return (
    <div className="grid max-h-44 grid-cols-4 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-6" data-testid="slot-picker">
      {q.data.map((s) => (
        <button key={s.time} type="button" onClick={() => onChange(s.time)} data-testid={`slot-${s.time.replace(":", "")}`}
          className={cn("rounded-lg border px-2 py-1.5 font-mono-num text-xs transition-colors duration-150",
            value === s.time ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/60 hover:bg-accent")}>
          {s.time}
        </button>
      ))}
    </div>
  );
}

export function NewBookingDialog({ open, onOpenChange, defaults }: {
  open: boolean; onOpenChange: (o: boolean) => void; defaults?: { date?: string; staff_id?: string; start_time?: string };
}) {
  const { t } = useT();
  const { today, isOwner, me } = useBiz();
  const qc = useQueryClient();
  const services = useServices();
  const staff = useStaff();
  const clients = useQuery({ queryKey: ["clients", ""], queryFn: () => apiGet<ClientWithStats[]>("/clients"), enabled: open });
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [clientQ, setClientQ] = useState("");
  const [form, setForm] = useState({ client_id: "", client_name: "", client_phone: "", service_id: "", staff_id: "", date: today, start_time: "", notes: "" });
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v, ...(k !== "start_time" && k !== "notes" && k !== "client_id" && k !== "client_name" && k !== "client_phone" ? { start_time: "" } : {}) }));

  useEffect(() => {
    if (open) {
      setMode("existing");
      setClientQ("");
      setForm({
        client_id: "",
        client_name: "",
        client_phone: "",
        service_id: "",
        staff_id: isOwner ? defaults?.staff_id ?? "" : me.user.staff_id ?? "",
        date: defaults?.date ?? today,
        start_time: defaults?.start_time ?? "",
        notes: "",
      });
    }
  }, [open, defaults?.date, defaults?.staff_id, defaults?.start_time, today, isOwner, me.user.staff_id]);

  const svcStaff = useMemo(() => (staff.data ?? []).filter((s) => s.active && (!form.service_id || s.service_ids.includes(form.service_id))), [staff.data, form.service_id]);
  const filteredClients = useMemo(() => (clients.data ?? []).filter((c) => !clientQ || `${c.name} ${c.phone}`.toLowerCase().includes(clientQ.toLowerCase())), [clients.data, clientQ]);

  const create = useMutation({
    mutationFn: (body: BookingIn) => apiPost<Booking>("/bookings", body),
    onSuccess: () => {
      toast.success(t("booking_created"));
      invalidateBookingData(qc);
      onOpenChange(false);
      setForm((f) => ({ ...f, client_id: "", client_name: "", client_phone: "", start_time: "", notes: "" }));
    },
    onError: (e) => { toast.error(errMsg(e, t("error_generic"))); qc.invalidateQueries({ queryKey: ["slots"] }); },
  });
  const canSubmit = form.service_id && form.date && form.start_time && (mode === "existing" ? form.client_id : form.client_name.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl" data-testid="new-booking-dialog">
        <DialogHeader><DialogTitle>{t("new_booking")}</DialogTitle></DialogHeader>
        <div className="grid gap-4">
          <div className="flex gap-1 rounded-lg bg-muted p-1 text-sm">
            {(["existing", "new"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} data-testid={`client-mode-${m}`}
                className={cn("flex-1 rounded-md py-1.5 transition-colors duration-150", mode === m ? "bg-background font-semibold shadow-sm" : "text-muted-foreground")}>
                {t(m === "existing" ? "choose_client" : "new_client")}
              </button>
            ))}
          </div>
          {mode === "existing" ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <Input aria-label={t("search")} placeholder={t("search")} value={clientQ} onChange={(e) => setClientQ(e.target.value)} data-testid="booking-client-search" />
              <select aria-label={t("client")} className={nativeSelect} value={form.client_id} onChange={(e) => set("client_id", e.target.value)} data-testid="booking-client-select">
                <option value="">— {t("client")} —</option>
                {filteredClients.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.phone}</option>)}
              </select>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              <Input aria-label={t("client_name")} placeholder={t("client_name")} value={form.client_name} onChange={(e) => set("client_name", e.target.value)} data-testid="booking-client-name-input" />
              <Input aria-label={t("phone")} placeholder={t("phone")} value={form.client_phone} onChange={(e) => set("client_phone", e.target.value)} data-testid="booking-client-phone-input" />
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("service")}>
              <select className={nativeSelect} value={form.service_id} onChange={(e) => set("service_id", e.target.value)} data-testid="booking-service-select">
                <option value="">— {t("service")} —</option>
                {(services.data ?? []).filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name} · {s.duration} {t("minutes")}</option>)}
              </select>
            </Field>
            <Field label={t("specialist")}>
              <select className={nativeSelect} value={form.staff_id} onChange={(e) => set("staff_id", e.target.value)} disabled={!isOwner} data-testid="booking-staff-select">
                <option value="">{t("any_specialist")}</option>
                {svcStaff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label={t("date")}>
              <Input type="date" value={form.date} min={today} onChange={(e) => set("date", e.target.value)} data-testid="booking-date-input" />
            </Field>
          </div>
          <Field label={t("pick_slot")}>
            <SlotPicker serviceId={form.service_id} date={form.date} staffId={form.staff_id} value={form.start_time} onChange={(v) => set("start_time", v)} />
          </Field>
          <Field label={t("notes")}>
            <Textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} data-testid="booking-notes-input" />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="booking-cancel-button">{t("cancel")}</Button>
          <Button disabled={!canSubmit || create.isPending} data-testid="booking-submit-button"
            onClick={() => create.mutate({
              client_id: mode === "existing" ? form.client_id : null,
              client_name: mode === "new" ? form.client_name : null, client_phone: mode === "new" ? form.client_phone : null,
              service_id: form.service_id, staff_id: form.staff_id || null, date: form.date, start_time: form.start_time, notes: form.notes,
            })}>
            {create.isPending && <Loader2 className="size-4 animate-spin" />}{t("create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const NEXT: BookingStatus[] = ["confirmed", "completed", "no_show", "cancelled"];

export function BookingDetailsDialog({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  const { t, lang } = useT();
  const { currency, isOwner, today } = useBiz();
  const qc = useQueryClient();
  const staff = useStaff();
  const [resched, setResched] = useState(false);
  const [r, setR] = useState({ date: "", staff_id: "", start_time: "" });
  useEffect(() => {
    if (booking) { setResched(false); setR({ date: booking.date, staff_id: booking.staff_id, start_time: "" }); }
  }, [booking]);
  const status = useMutation({
    mutationFn: (s: BookingStatus) => apiPatch<Booking>(`/bookings/${booking!.id}/status`, { status: s }),
    onSuccess: () => { toast.success(t("booking_updated")); invalidateBookingData(qc); onClose(); },
    onError: (e) => toast.error(errMsg(e, t("error_generic"))),
  });
  const move = useMutation({
    mutationFn: () => apiPatch<Booking>(`/bookings/${booking!.id}`, { ...r, staff_id: r.staff_id || null, notes: booking!.notes }),
    onSuccess: () => { toast.success(t("booking_updated")); invalidateBookingData(qc); onClose(); },
    onError: (e) => toast.error(errMsg(e, t("error_generic"))),
  });
  const open = booking !== null;
  const b = booking;
  const closed = b && ["cancelled", "completed", "no_show"].includes(b.status);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg" data-testid="booking-details-dialog">
        {b && (
          <>
            <DialogHeader><DialogTitle>{t("booking_details")}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold" data-testid="booking-details-client">{b.client_name}</p>
                  <p className="text-sm text-muted-foreground">{b.client_phone}</p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <dl className="grid grid-cols-2 gap-3 rounded-xl border bg-muted/40 p-4 text-sm">
                <div><dt className="text-xs text-muted-foreground">{t("service")}</dt><dd className="font-medium">{b.service_name}</dd></div>
                <div><dt className="text-xs text-muted-foreground">{t("specialist")}</dt><dd className="font-medium">{b.staff_name}</dd></div>
                <div><dt className="text-xs text-muted-foreground">{t("date")}</dt><dd className="font-medium">{fmtDate(b.date, lang)} · <span className="font-mono-num">{b.start_time}–{b.end_time}</span></dd></div>
                <div><dt className="text-xs text-muted-foreground">{t("price")}</dt><dd className="font-medium">{money(b.price, currency, lang)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">{t("source")}</dt><dd className="font-medium">{t(b.source === "telegram" ? "src_telegram" : "src_admin")}</dd></div>
                {b.notes && <div className="col-span-2"><dt className="text-xs text-muted-foreground">{t("notes")}</dt><dd>{b.notes}</dd></div>}
              </dl>
              {!closed && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">{t("mark")}</p>
                  <div className="flex flex-wrap gap-2">
                    {NEXT.filter((s) => s !== b.status).map((s) => (
                      <Button key={s} size="sm" variant={s === "cancelled" ? "destructive" : "outline"} disabled={status.isPending}
                        onClick={() => status.mutate(s)} data-testid={`booking-status-${s}-button`}>{t(`st_${s}`)}</Button>
                    ))}
                    <Button size="sm" variant="secondary" onClick={() => setResched((v) => !v)} data-testid="booking-reschedule-toggle">{t("reschedule")}</Button>
                  </div>
                </div>
              )}
              {resched && !closed && (
                <div className="space-y-3 rounded-xl border p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input type="date" min={today} value={r.date} onChange={(e) => setR({ ...r, date: e.target.value, start_time: "" })} data-testid="reschedule-date-input" />
                    <select className={nativeSelect} value={r.staff_id} disabled={!isOwner} onChange={(e) => setR({ ...r, staff_id: e.target.value, start_time: "" })} data-testid="reschedule-staff-select">
                      <option value="">{t("any_specialist")}</option>
                      {(staff.data ?? []).filter((s) => s.active && s.service_ids.includes(b.service_id)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <SlotPicker serviceId={b.service_id} date={r.date} staffId={r.staff_id} exclude={b.id} value={r.start_time} onChange={(v) => setR({ ...r, start_time: v })} />
                  <Button size="sm" disabled={!r.start_time || move.isPending} onClick={() => move.mutate()} data-testid="reschedule-submit-button">
                    {move.isPending && <Loader2 className="size-4 animate-spin" />}{t("save")}
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}