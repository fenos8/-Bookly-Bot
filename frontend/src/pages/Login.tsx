import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, LangToggle, ThemeToggle, nativeSelect } from "@/components/common";
import { Logo } from "@/components/AppShell";
import { apiPost } from "@/lib/api";
import { CURRENCIES, errMsg } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { beginSession } from "@/lib/session";
import type { Lang, UserOut } from "@/lib/types";

const DEMO = [
  { email: "owner@luxe.demo", label: "Luxe Barbershop · Owner" },
  { email: "alexey@luxe.demo", label: "Luxe Barbershop · Staff" },
  { email: "owner@aura.demo", label: "Aura Beauty & Spa · Owner" },
];

export function AuthLayout({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  const { t } = useT();
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col p-6 md:p-10">
        <div className="flex items-center justify-between"><Logo /><div className="flex gap-2"><LangToggle /><ThemeToggle /></div></div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 py-10 bb-fade-up">
          <div><h1 className="text-3xl font-bold">{title}</h1><p className="mt-2 text-sm text-muted-foreground">{sub}</p></div>
          {children}
        </div>
      </div>
      <div className="relative hidden overflow-hidden lg:block">
        <img src="https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?crop=entropy&cs=srgb&fm=jpg&q=85&w=1400" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <p className="absolute bottom-10 left-10 right-10 font-heading text-3xl font-bold leading-tight text-white">{t("app_tagline")}</p>
      </div>
    </div>
  );
}

export default function Login() {
  const { t } = useT();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const onLoginSuccess = () => { beginSession(); nav("/app"); };
  const login = useMutation({
    mutationFn: () => apiPost<UserOut>("/auth/login", { email, password }),
    onSuccess: onLoginSuccess,
  });
  const demoLogin = useMutation({
    mutationFn: (demoEmail: string) =>
      apiPost<UserOut>(`/auth/demo-login?email=${encodeURIComponent(demoEmail)}`),
    onSuccess: onLoginSuccess,
  });
  const submit = (e: FormEvent) => { e.preventDefault(); login.mutate(); };
  return (
    <AuthLayout title={t("login_title")} sub={t("login_sub")}>
      <form onSubmit={submit} className="space-y-4" data-testid="login-form">
        <Field label={t("email")}><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} data-testid="login-email-input" /></Field>
        <Field label={t("password")}><Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} data-testid="login-password-input" /></Field>
        {login.isError && <p className="text-sm text-destructive" data-testid="login-error">{t("invalid_login")}</p>}
        <Button type="submit" className="w-full" disabled={login.isPending} data-testid="login-submit-button">
          {login.isPending && <Loader2 className="size-4 animate-spin" />}{t("sign_in")}
        </Button>
      </form>
      <div className="rounded-xl border bg-card p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">{t("demo_accounts")}</p>
        <p className="mb-3 mt-1 text-xs text-muted-foreground">{t("demo_account_hint")}</p>
        <div className="space-y-1.5">
          {DEMO.map((d) => (
            <button key={d.email} type="button" onClick={() => demoLogin.mutate(d.email)}
              disabled={demoLogin.isPending} data-testid={`demo-login-${d.email.split("@")[0]}-${d.email.split("@")[1].split(".")[0]}`}
              className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors duration-150 hover:border-primary/60 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60">
              <span className="font-medium">{d.label}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {demoLogin.isPending && <Loader2 className="size-3 animate-spin" />}
                {d.email}
              </span>
            </button>
          ))}
        </div>
        {demoLogin.isError && <p className="text-sm text-destructive" role="alert">Не удалось войти в демо. Проверь локальные настройки backend.</p>}
      </div>
      <p className="text-sm text-muted-foreground">{t("no_account")} <Link to="/register" className="font-medium text-primary" data-testid="go-register-link">{t("sign_up")}</Link></p>
    </AuthLayout>
  );
}

export function Register() {
  const { t, lang } = useT();
  const nav = useNavigate();
  const [f, setF] = useState({ business_name: "", business_type: "beauty_salon", name: "", email: "", password: "", currency: "USD", language: lang as Lang });
  const reg = useMutation({
    mutationFn: () => apiPost<UserOut>("/auth/register", f),
    onSuccess: () => { beginSession(); nav("/app"); },
  });
  const types = ["barbershop", "beauty_salon", "clinic", "spa", "fitness", "tutoring", "auto_service", "other"];
  return (
    <AuthLayout title={t("register_title")} sub={t("register_sub")}>
      <form onSubmit={(e) => { e.preventDefault(); reg.mutate(); }} className="space-y-3" data-testid="register-form">
        <Field label={t("business_name")}><Input required minLength={2} value={f.business_name} onChange={(e) => setF({ ...f, business_name: e.target.value })} data-testid="register-business-input" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("business_type")}>
            <select className={nativeSelect} value={f.business_type} onChange={(e) => setF({ ...f, business_type: e.target.value })} data-testid="register-type-select">
              {types.map((x) => <option key={x} value={x}>{x.replace("_", " ")}</option>)}
            </select>
          </Field>
          <Field label={t("currency")}>
            <select className={nativeSelect} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })} data-testid="register-currency-select">
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
        </div>
        <Field label={t("your_name")}><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="register-name-input" /></Field>
        <Field label={t("email")}><Input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} data-testid="register-email-input" /></Field>
        <Field label={t("password")} hint={t("password_hint")}><Input type="password" required minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} data-testid="register-password-input" /></Field>
        {reg.isError && <p className="text-sm text-destructive" data-testid="register-error">{errMsg(reg.error, t("error_generic"))}</p>}
        <Button type="submit" className="w-full" disabled={reg.isPending} data-testid="register-submit-button">
          {reg.isPending && <Loader2 className="size-4 animate-spin" />}{t("sign_up")}
        </Button>
      </form>
      <p className="text-sm text-muted-foreground">{t("have_account")} <Link to="/login" className="font-medium text-primary" data-testid="go-login-link">{t("sign_in")}</Link></p>
    </AuthLayout>
  );
}