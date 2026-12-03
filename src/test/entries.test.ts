import { describe, expect, it } from "vitest";
import { eur, formatDate, monthRange, parseAmount, shiftMonth, summarize } from "@/lib/entries";

describe("summarize", () => {
  it("balance = ingresos − (gastos + suscripciones)", () => {
    const s = summarize([
      { amount: 1500, type: "ingreso" },
      { amount: 200.1, type: "gasto" },
      { amount: 12.99, type: "suscripcion" },
      { amount: 0.2, type: "gasto" },
    ]);
    expect(s).toEqual({ ingresos: 1500, gastos: 200.3, suscripciones: 12.99, balance: 1286.71 });
  });
});

describe("parseAmount", () => {
  it("accepts Spanish and dotted decimals", () => {
    expect(parseAmount("1.234,56")).toBe(1234.56);
    expect(parseAmount("12.5")).toBe(12.5);
  });
  it("rejects zero, negatives and three decimals", () => {
    expect(parseAmount("0")).toBeNull();
    expect(parseAmount("-5")).toBeNull();
    expect(parseAmount("1,234")).toBeNull();
  });
});

describe("formats", () => {
  it("euro es-ES with thousands separator", () => {
    expect(eur(1234.56).replace(/\s/g, " ")).toBe("1.234,56 €");
  });
  it("dd/mm/aaaa", () => expect(formatDate("2026-03-07")).toBe("07/03/2026"));
  it("month range crosses year", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2027-01-01" });
  });
});
