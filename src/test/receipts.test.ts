import { describe, expect, it } from "vitest";
import { missingFields, sanitizeReading } from "@/lib/receipts";

describe("sanitizeReading", () => {
  it("keeps valid values", () => {
    const r = sanitizeReading({ is_receipt: true, concept: "Mercadona", date: "2026-11-30", total: 23.456, category: "vida_diaria" });
    expect(r).toEqual({ isReceipt: true, concept: "Mercadona", date: "2026-11-30", total: 23.46, category: "vida_diaria" });
  });
  it("leaves unreadable fields empty instead of guessing", () => {
    const r = sanitizeReading({ is_receipt: true, concept: "", date: "2026-02-30", total: -5, category: "otra" });
    expect(missingFields(r)).toEqual(["concepto", "fecha", "importe", "categoría"]);
  });
  it("returns nothing when it is not a receipt", () => {
    const r = sanitizeReading({ is_receipt: false, concept: "Gato", date: "2026-01-01", total: 3, category: "clientes" });
    expect(r.total).toBeNull();
    expect(r.isReceipt).toBe(false);
  });
});
