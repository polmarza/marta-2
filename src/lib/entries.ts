import type { Tables } from "@/integrations/supabase/types";

export type Entry = Tables<"entries">;

export const ENTRY_TYPES = [
  { value: "gasto", label: "Gasto" },
  { value: "ingreso", label: "Ingreso" },
  { value: "suscripcion", label: "Suscripción" },
] as const;
export type EntryType = (typeof ENTRY_TYPES)[number]["value"];

export const CATEGORIES = [
  { value: "software", label: "Software y herramientas" },
  { value: "impuestos", label: "Impuestos y autónomos" },
  { value: "vivienda", label: "Vivienda y suministros" },
  { value: "vida_diaria", label: "Comida, ocio y transporte" },
  { value: "clientes", label: "Clientes" },
] as const;
export type Category = (typeof CATEGORIES)[number]["value"];

export const NOTE_MAX = 280;

export function isEntryType(v: string): v is EntryType {
  return ENTRY_TYPES.some((t) => t.value === v);
}
export function typeLabel(v: string) {
  return ENTRY_TYPES.find((t) => t.value === v)?.label ?? v;
}
export function categoryLabel(v: string) {
  return CATEGORIES.find((c) => c.value === v)?.label ?? v;
}

const eurFormat = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  // "always" forces 1.234,56 (es-ES skips grouping for 4 digits); TS lib types lag behind.
  useGrouping: "always" as unknown as boolean,
});
export function eur(n: number) {
  return eurFormat.format(n);
}

/** "2026-12-01" -> "01/12/2026" */
export function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d ?? ""}/${m ?? ""}/${y ?? ""}`;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}
export function todayISO(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
export function currentMonth(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
}
export function shiftMonth(mes: string, delta: number) {
  const [y, m] = mes.split("-").map(Number);
  const d = new Date(y ?? 2000, (m ?? 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}
/** Half-open range [start, end) of ISO dates for a "YYYY-MM" month. */
export function monthRange(mes: string) {
  return { start: `${mes}-01`, end: `${shiftMonth(mes, 1)}-01` };
}
const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
export function monthLabel(mes: string) {
  const [y, m] = mes.split("-").map(Number);
  return `${MONTHS[(m ?? 1) - 1] ?? ""} ${y ?? ""}`;
}

/** Balance = ingresos − (gastos + suscripciones). Amounts are always positive. */
export function summarize(entries: Pick<Entry, "amount" | "type">[]) {
  let ingresos = 0;
  let gastos = 0;
  let suscripciones = 0;
  for (const e of entries) {
    const cents = Math.round(Number(e.amount) * 100);
    if (e.type === "ingreso") ingresos += cents;
    else if (e.type === "gasto") gastos += cents;
    else if (e.type === "suscripcion") suscripciones += cents;
  }
  return {
    ingresos: ingresos / 100,
    gastos: gastos / 100,
    suscripciones: suscripciones / 100,
    balance: (ingresos - gastos - suscripciones) / 100,
  };
}

/** Accepts "12,50", "1.234,56", "12.5". Returns null if not a positive amount with ≤2 decimals. */
export function parseAmount(raw: string): number | null {
  let s = raw.replace(/[\s€]/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  if (!(n > 0) || n >= 1e10) return null;
  return n;
}
