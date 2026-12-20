import { format, parseISO } from "date-fns";
import { enUS, ru } from "date-fns/locale";
import type { Lang } from "./types";
import { ApiError } from "./api";

const SYMBOLS: Record<string, string> = { USD: "$", EUR: "€", RUB: "₽", GBP: "£", KZT: "₸", UAH: "₴", TRY: "₺", AED: "AED", INR: "₹" };
export const CURRENCIES = ["USD", "EUR", "RUB", "GBP", "KZT", "UAH", "TRY", "AED", "INR"];

export function money(v: number, currency: string, lang: Lang = "en"): string {
  const n = new Intl.NumberFormat(lang === "ru" ? "ru-RU" : "en-US", { maximumFractionDigits: 2 }).format(v);
  const sym = SYMBOLS[currency] ?? currency;
  return sym.length === 1 && sym !== "₽" ? `${sym}${n}` : `${n} ${sym}`;
}

export function fmtDate(iso: string, lang: Lang, pattern = "d MMM yyyy"): string {
  try {
    return format(parseISO(iso), pattern, { locale: lang === "ru" ? ru : enUS });
  } catch {
    return iso;
  }
}

export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function weekdayIdx(iso: string): number {
  return (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7; // Mon = 0
}

export function errMsg(e: unknown, fallback: string): string {
  if (e instanceof ApiError) {
    const b = e.body as { detail?: unknown } | null;
    if (typeof b?.detail === "string") return b.detail;
    if (Array.isArray(b?.detail)) {
      const first = b.detail[0] as { msg?: string; loc?: string[] };
      return `${first.loc?.slice(-1)[0] ?? ""}: ${first.msg ?? fallback}`;
    }
  }
  return fallback;
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

export function toMin(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
