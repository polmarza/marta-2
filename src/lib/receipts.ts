import { CATEGORIES, type Category } from "@/lib/entries";

export const RECEIPT_MAX_BYTES = 10 * 1024 * 1024;
export const RECEIPT_TYPES = ["image/jpeg", "image/png", "application/pdf"] as const;
export type ReceiptMime = (typeof RECEIPT_TYPES)[number];

export function isReceiptMime(v: string): v is ReceiptMime {
  return (RECEIPT_TYPES as readonly string[]).includes(v);
}

export type ReceiptReading = {
  isReceipt: boolean;
  concept: string | null;
  date: string | null;
  total: number | null;
  category: Category | null;
};

/** Keeps only values that are valid; anything doubtful becomes null so the form leaves it empty. */
export function sanitizeReading(raw: unknown): ReceiptReading {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const isReceipt = r["is_receipt"] === true;
  const conceptRaw = typeof r["concept"] === "string" ? r["concept"].trim() : "";
  const concept = conceptRaw ? conceptRaw.slice(0, 80) : null;
  const d = r["date"];
  let date: string | null = null;
  if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    const dt = new Date(`${d}T00:00:00Z`);
    if (!Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === d) date = d;
  }
  const t = r["total"];
  const total =
    typeof t === "number" && Number.isFinite(t) && t > 0 && t < 1e10 ? Math.round(t * 100) / 100 : null;
  const c = r["category"];
  const category = CATEGORIES.find((x) => x.value === c)?.value ?? null;
  if (!isReceipt) return { isReceipt: false, concept: null, date: null, total: null, category: null };
  return { isReceipt, concept, date, total, category };
}

export function missingFields(r: ReceiptReading) {
  const out: string[] = [];
  if (!r.concept) out.push("concepto");
  if (!r.date) out.push("fecha");
  if (r.total === null) out.push("importe");
  if (!r.category) out.push("categoría");
  return out;
}
