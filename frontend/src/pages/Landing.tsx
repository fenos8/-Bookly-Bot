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
    <div className="relative mx-auto w-full max-w-[340px] rounded-[2rem] border-8 border-foreground/90 bg-[var(--tg-bg)] shadow-2xl" data-testid="landing-phone-preview">
      <div className="flex items-center gap-2 rounded-t-[1.4rem] bg-[var(--tg-header)] px-4 py-3">
        <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground"><Bot className="size-4" /></span>
        <div><p className="text-sm font-semibold">Luxe Barbershop</p><p className="text-[11px] text-sky-500">bot</p></div>
      </div>
      <div className="tg-pattern space-y-2 p-3 text-[13px]">
        <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-[var(--tg-bot)] px-3 py-2 shadow-sm">{ru ? "Выберите время на 14.06:" : "Available times on 14.06:"}</div>
        <div className="grid grid-cols-4 gap-1">
          {["10:00", "11:30", "13:00", "15:30", "16:00", "17:30", "18:00", "19:30"].map((t, i) => (
            <span key={t} className={cn("rounded-lg bg-[var(--tg-btn)] py-1.5 text-center text-xs font-medium text-[var(--tg-btn-text)]", i === 4 && "ring-2 ring-primary")}>{t}</span>
          ))}
        </div>
        <div className="ml-auto max-w-[70%] rounded-2xl rounded-tr-sm bg-[var(--tg-user)] px-3 py-2 shadow-sm">16:00</div>
        <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-[var(--tg-bot)] px-3 py-2 shadow-sm">
          {ru ? "🎉 Готово! Вы записаны на 14.06 в 16:00. Напомним за 24 и за 2 часа." : "🎉 Done! You're booked for 14.06 at 16:00. We'll remind you 24h and 2h before."}
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const { t } = useT();
  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top_left,rgba(2,132,199,0.18),transparent_60%)]" />
      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <LangToggle /><ThemeToggle />
          <Link to="/login" className={buttonVariants({ variant: "ghost", size: "sm" })} data-testid="landing-login-link">{t("sign_in")}</Link>
        </div>
      </header>
      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-8 md:grid-cols-[1.15fr_1fr] md:pt-16">
        <div className="space-y-7 bb-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <span className="size-1.5 rounded-full bg-emerald-500 bb-pulse-dot" />{t("for_any")}
          </span>
          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl" data-testid="landing-hero-title">{t("hero_title")}</h1>
          <p className="max-w-xl text-base text-muted-foreground md:text-lg">{t("hero_sub")}</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/register" className={buttonVariants({ size: "lg" })} data-testid="landing-start-button">{t("cta_start")}</Link>
            <Link to="/login" className={buttonVariants({ size: "lg", variant: "outline" })} data-testid="landing-demo-button">{t("cta_demo")}</Link>
          </div>
        </div>
        <PhonePreview />
      </section>
      <section className="relative mx-auto grid max-w-6xl gap-4 px-5 pb-20 sm:grid-cols-2 lg:grid-cols-4">
        {FEATS.map(([Icon, k, d], i) => (
          <div key={k} className="rounded-xl border bg-card p-5 transition-transform duration-200 hover:-translate-y-0.5 bb-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
            <Icon className="mb-3 size-5 text-primary" />
            <h3 className="font-semibold">{t(k)}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t(d)}</p>
          </div>
        ))}
      </section>
    </div>
  );
}