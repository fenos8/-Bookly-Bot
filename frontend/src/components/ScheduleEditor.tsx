import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { WEEKDAYS, useT } from "@/lib/i18n";
import type { DaySchedule } from "@/lib/types";

export function ScheduleEditor({ value, onChange, withBreak = true, testPrefix = "schedule" }: {
  value: DaySchedule[]; onChange: (v: DaySchedule[]) => void; withBreak?: boolean; testPrefix?: string;
}) {
  const { t } = useT();
  const upd = (i: number, patch: Partial<DaySchedule>) => onChange(value.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  return (
    <div className="space-y-1.5">
      {value.map((d, i) => (
        <div key={i} className="grid grid-cols-[52px_44px_1fr] items-center gap-2 rounded-lg border px-2 py-1.5 sm:grid-cols-[60px_44px_1fr_1fr]">
          <span className="text-sm font-medium">{t(WEEKDAYS[i])}</span>
          <Switch checked={d.enabled} onCheckedChange={(c) => upd(i, { enabled: !!c })} data-testid={`${testPrefix}-day-${i}-toggle`} />
          {d.enabled ? (
            <>
              <div className="flex items-center gap-1">
                <Input type="time" className="h-8 px-2 font-mono-num" value={d.start} onChange={(e) => upd(i, { start: e.target.value })} data-testid={`${testPrefix}-day-${i}-start`} />
                <span className="text-muted-foreground">–</span>
                <Input type="time" className="h-8 px-2 font-mono-num" value={d.end} onChange={(e) => upd(i, { end: e.target.value })} data-testid={`${testPrefix}-day-${i}-end`} />
              </div>
              {withBreak && (
                <div className="col-span-3 flex items-center gap-1 sm:col-span-1">
                  <span className="w-14 shrink-0 text-xs text-muted-foreground">{t("break")}</span>
                  <Input type="time" className="h-8 px-2 font-mono-num" value={d.break_start ?? ""} onChange={(e) => upd(i, { break_start: e.target.value || null })} data-testid={`${testPrefix}-day-${i}-break-start`} />
                  <span className="text-muted-foreground">–</span>
                  <Input type="time" className="h-8 px-2 font-mono-num" value={d.break_end ?? ""} onChange={(e) => upd(i, { break_end: e.target.value || null })} data-testid={`${testPrefix}-day-${i}-break-end`} />
                </div>
              )}
            </>
          ) : (
            <span className="text-xs text-muted-foreground">{t("off_day")}</span>
          )}
        </div>
      ))}
    </div>
  );
}