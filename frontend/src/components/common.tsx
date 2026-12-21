import { useState } from "react";
import type { ReactNode } from "react";
import { AlertTriangle, Inbox, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n";
import type { DictKey } from "@/lib/i18n";
import type { BookingStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between bb-fade-up">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.04em] md:text-3xl" data-testid="page-title">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border/80 bg-card p-5 shadow-[0_14px_36px_-32px_rgba(32,49,38,.42)] md:p-6 bb-fade-up", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ title, sub, action, testId = "empty-state" }: { title: string; sub?: string; action?: ReactNode; testId?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center" data-testid={testId}>
      <div className="rounded-full bg-muted p-3"><Inbox className="size-5 text-muted-foreground" /></div>
      <p className="font-medium">{title}</p>
      {sub && <p className="max-w-sm text-sm text-muted-foreground">{sub}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const { t } = useT();
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center" data-testid="error-state">
      <AlertTriangle className="size-6 text-destructive" />
      <p className="text-sm text-muted-foreground">{t("load_failed")}</p>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry} data-testid="error-retry-button">{t("retry")}</Button>}
    </div>
  );
}

export function SkeletonRows({ n = 5 }: { n?: number }) {
  return (
    <div className="space-y-2" data-testid="loading-skeleton">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" style={{ animationDelay: `${i * 80}ms` }} />
      ))}
    </div>
  );
}

const STATUS_CLS: Record<BookingStatus, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200",
  confirmed: "bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200",
  completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200",
  cancelled: "bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200",
  no_show: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const { t } = useT();
  return (
    <Badge className={cn("rounded-full border-0 font-medium", STATUS_CLS[status])} data-testid={`status-badge-${status}`}>
      {t(`st_${status}` as DictKey)}
    </Badge>
  );
}

export function Avatar({ name, url, color, size = 32 }: { name: string; url?: string; color?: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  if (url && !broken)
    return <img src={url} alt={name} onError={() => setBroken(true)} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
      style={{ width: size, height: size, background: color || "#0284C7" }}>{initials(name)}</span>
  );
}

export function getTheme(): "dark" | "light" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function ThemeToggle() {
  const { t } = useT();
  const [theme, setTheme] = useState(getTheme);
  const flip = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    localStorage.setItem("bookly_theme", next);
    setTheme(next);
  };
  return (
    <Button variant="ghost" size="icon" onClick={flip} aria-label={t("theme")} data-testid="theme-toggle-button">
      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}

export function LangToggle() {
  const { lang, setLang } = useT();
  return (
    <div className="flex rounded-lg border p-0.5 text-xs font-semibold" data-testid="lang-toggle">
      {(["ru", "en"] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} data-testid={`lang-${l}-button`}
          className={cn("rounded-md px-2 py-1 uppercase transition-colors duration-150",
            lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export const nativeSelect =
  "h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-input/30";