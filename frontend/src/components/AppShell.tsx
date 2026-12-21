import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import {
  Bot, CalendarDays, ClipboardList, LayoutDashboard, LogOut, Menu,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Avatar, LangToggle, ThemeToggle } from "@/components/common";
import { useMe } from "@/lib/hooks";
import { useT } from "@/lib/i18n";
import type { DictKey } from "@/lib/i18n";
import { endSession } from "@/lib/session";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV: { to: string; key: DictKey; icon: typeof LayoutDashboard; section: "work" }[] = [
  { to: "/app", key: "nav_dashboard", icon: LayoutDashboard, section: "work" },
  { to: "/app/calendar", key: "nav_calendar", icon: CalendarDays, section: "work" },
  { to: "/app/bookings", key: "nav_bookings", icon: ClipboardList, section: "work" },
];

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" data-testid="logo-link">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Bot className="size-4.5" />
      </span>
      {!compact && <span className="font-heading text-lg font-extrabold tracking-tight">Bookly<span className="text-primary">Bot</span></span>}
    </Link>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useT();
  return (
    <nav className="flex flex-col gap-6">
      <div className="flex flex-col gap-0.5">
        <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {t("nav_section_work")}
        </p>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === "/app"} onClick={onNavigate} data-testid={`nav-${n.to.split("/").pop()}`}
            className={({ isActive }) => cn(
              "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-150",
              isActive ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-sm before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-primary"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground")}>
            <n.icon className="size-4" />
            {t(n.key)}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export default function AppShell() {
  const { t } = useT();
  const me = useMe();
  const loc = useLocation();
  const [open, setOpen] = useState(false);

  if (me.isLoading)
    return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground" data-testid="app-loading">{t("loading")}</div>;
  if (me.error instanceof ApiError && me.error.status === 401) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (!me.data)
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">{t("load_failed")}</p>
          <Button variant="outline" onClick={() => me.refetch()} data-testid="shell-retry-button">{t("retry")}</Button>
        </div>
      </div>
    );
  const { user, business } = me.data;

  const userBlock = (
    <div className="flex items-center gap-3 rounded-xl border bg-background/50 p-3">
      <Avatar name={user.name} size={34} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold" data-testid="current-user-name">{user.name}</p>
        <p className="truncate text-xs text-muted-foreground" data-testid="current-user-role">{t(user.role === "owner" ? "role_owner" : "role_staff")}</p>
      </div>
      <Button variant="ghost" size="icon-sm" onClick={() => endSession("/login")} aria-label={t("sign_out")} data-testid="logout-button">
        <LogOut className="size-4" />
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col justify-between border-r border-sidebar-border/80 bg-sidebar p-5 lg:flex">
        <div className="space-y-8">
          <div className="px-1 pt-1"><Logo /></div>
          <SideNav />
        </div>
        {userBlock}
      </aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[280px] bg-sidebar p-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="flex h-full flex-col justify-between gap-6 pt-2">
            <div className="space-y-8"><Logo /><SideNav onNavigate={() => setOpen(false)} /></div>
            {userBlock}
          </div>
        </SheetContent>
      </Sheet>
      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border/80 bg-background/85 px-4 backdrop-blur-xl md:px-8">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} data-testid="mobile-menu-button">
            <Menu className="size-5" />
          </Button>
          <div className="flex min-w-0 items-center gap-2">
            <span className="size-2 shrink-0 rounded-full bg-emerald-500 bb-pulse-dot" />
            <span className="truncate text-sm font-semibold" data-testid="business-name">{business.name}</span>
            <span className="hidden rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground sm:inline">{business.settings.currency}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <LangToggle />
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] space-y-7 p-4 md:p-8" key={loc.pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
