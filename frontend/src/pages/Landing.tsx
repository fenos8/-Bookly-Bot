import { Link } from "react-router-dom";
import { BarChart3, BellRing, Bot, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { LangToggle, ThemeToggle } from "@/components/common";
import { Logo } from "@/components/AppShell";
import { useT } from "@/lib/i18n";
import type { DictKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const FEATS: [typeof Bot, DictKey, DictKey][] = [
  [Bot, "feat_bot", "feat_bot_d"], [ShieldCheck, "feat_rules", "feat_rules_d"],
  [BellRing, "feat_rem", "feat_rem_d"], [BarChart3, "feat_stats", "feat_stats_d"],
];

function PhonePreview() {
  const { lang } = useT();
  const ru = lang === "ru";
  return (
    <div className="relative mx-auto w-full max-w-[340px] rounded-[2rem] border-[7px] border-[#26332B] bg-[var(--tg-bg)] shadow-[0_35px_90px_-28px_rgba(32,49,38,.42)]" data-testid="landing-phone-preview">
      <div className="flex items-center gap-2 rounded-t-[1.4rem] bg-[var(--tg-header)] px-4 py-3">
        <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground"><Bot className="size-4" /></span>
        <div><p className="text-sm font-semibold">Luxe Barbershop</p><p className="text-[11px] text-primary">bot</p></div>
      </div>
      <div className="tg-pattern space-y-2 p-3 text-[13px]">
        <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-[var(--tg-bot)] px-3 py-2 shadow-sm">{ru ? "Демонстрация выбора времени · 14.06" : "Time selection preview · 14.06"}</div>
        <div className="grid grid-cols-4 gap-1">
          {["10:00", "11:30", "13:00", "15:30", "16:00", "17:30", "18:00", "19:30"].map((t, i) => (
            <span key={t} className={cn("rounded-lg bg-[var(--tg-btn)] py-1.5 text-center text-xs font-medium text-[var(--tg-btn-text)]", i === 4 && "ring-2 ring-primary")}>{t}</span>
          ))}
        </div>
        <div className="ml-auto max-w-[70%] rounded-2xl rounded-tr-sm bg-[var(--tg-user)] px-3 py-2 shadow-sm">16:00</div>
        <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-[var(--tg-bot)] px-3 py-2 shadow-sm">
          {ru ? "🎉 Демо-запись создана. Подтверждение и напоминания показаны в симуляторе." : "🎉 Demo booking created. Confirmation and reminders appear in the simulator."}
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const { t } = useT();
  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(ellipse_at_18%_12%,rgba(72,133,98,0.17),transparent_48%),radial-gradient(ellipse_at_85%_28%,rgba(210,174,118,0.13),transparent_42%)]" />
      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <LangToggle /><ThemeToggle />
          <Link to="/login" className={buttonVariants({ variant: "ghost", size: "sm" })} data-testid="landing-login-link">{t("sign_in")}</Link>
        </div>
      </header>
      <section className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-10 md:grid-cols-[1.08fr_0.92fr] md:pt-20">
        <div className="space-y-7 bb-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <span className="size-1.5 rounded-full bg-emerald-500 bb-pulse-dot" />{t("for_any")}
          </span>
          <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.02] tracking-[-0.055em] sm:text-5xl lg:text-[4.35rem]" data-testid="landing-hero-title">{t("hero_title")}</h1>
          <p className="max-w-lg text-base leading-7 text-muted-foreground md:text-lg md:leading-8">{t("hero_sub")}</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/login" className={buttonVariants({ size: "lg" })} data-testid="landing-start-button">{t("cta_start")}</Link>
            <Link to="/register" className={buttonVariants({ size: "lg", variant: "outline" })} data-testid="landing-demo-button">{t("cta_demo")}</Link>
          </div>
        </div>
        <PhonePreview />
      </section>
      <section className="relative mx-auto grid max-w-6xl gap-4 px-5 pb-24 sm:grid-cols-2 lg:grid-cols-4">
        {FEATS.map(([Icon, k, d], i) => (
          <div key={k} className="rounded-2xl border border-border/80 bg-card/85 p-6 shadow-[0_14px_34px_-30px_rgba(32,49,38,.38)] transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg bb-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
            <Icon className="mb-3 size-5 text-primary" />
            <h3 className="font-semibold">{t(k)}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t(d)}</p>
          </div>
        ))}
      </section>
      <section className="relative mx-auto max-w-6xl px-5 pb-10">
        <div className="overflow-hidden rounded-[1.75rem] border border-border/80 bg-card px-6 py-8 shadow-[0_24px_70px_-52px_rgba(32,49,38,.5)] sm:px-10 sm:py-11">
          <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative grid items-end gap-6 md:grid-cols-[1fr_auto]">
            <div className="max-w-2xl space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">{t("portfolio_eyebrow")}</p>
              <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{t("portfolio_title")}</h2>
              <p className="max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">{t("portfolio_sub")}</p>
            </div>
            <Link to="/login" className={cn(buttonVariants({ size: "lg" }), "shrink-0")} data-testid="landing-final-demo-link">{t("cta_start")}</Link>
          </div>
        </div>
      </section>
      <footer className="relative mx-auto flex max-w-6xl flex-col gap-2 px-5 pb-8 pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span className="font-heading text-sm font-bold tracking-tight text-foreground">Bookly</span>
        <span>{t("portfolio_footer")}</span>
      </footer>
    </div>
  );
}