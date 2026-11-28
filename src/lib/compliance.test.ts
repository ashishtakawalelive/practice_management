import { describe, expect, it } from "vitest";
import { dueDateFor, periodEndingIn, periodsDueIn, whatsappLink } from "./compliance";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const rule = (frequency: string, dueDay: number, dueMonthOffset: number) => ({ frequency, dueDay, dueMonthOffset });

describe("periodEndingIn", () => {
  it("labels monthly, quarterly (Indian FY) and annual periods", () => {
    expect(periodEndingIn("MONTHLY", 2026, 9)).toMatchObject({ key: "2026-10" });
    expect(periodEndingIn("QUARTERLY", 2026, 11)).toMatchObject({ key: "FY2026-27-Q3", label: "Q3 FY 2026-27" });
    expect(periodEndingIn("QUARTERLY", 2027, 2)).toMatchObject({ key: "FY2026-27-Q4" });
    expect(periodEndingIn("ANNUAL", 2026, 2)).toMatchObject({ key: "FY2025-26", label: "FY 2025-26" });
  });

  it("has no quarter or year ending in other months", () => {
    expect(periodEndingIn("QUARTERLY", 2026, 10)).toBeNull();
    expect(periodEndingIn("ANNUAL", 2026, 5)).toBeNull();
  });
});

describe("dueDateFor", () => {
  it("GSTR-3B for October is due 20 November", () => {
    expect(iso(dueDateFor(rule("MONTHLY", 20, 1), periodEndingIn("MONTHLY", 2026, 9)!))).toBe("2026-11-20");
  });

  it("GSTR-1 for December rolls into January of the next year", () => {
    expect(iso(dueDateFor(rule("MONTHLY", 11, 1), periodEndingIn("MONTHLY", 2026, 11)!))).toBe("2027-01-11");
  });

  it("clamps the due day to the month's length (31 → 30 April)", () => {
    expect(iso(dueDateFor(rule("QUARTERLY", 31, 1), periodEndingIn("QUARTERLY", 2027, 2)!))).toBe("2027-04-30");
  });

  it("advance tax is due in the quarter's last month", () => {
    expect(iso(dueDateFor(rule("QUARTERLY", 15, 0), periodEndingIn("QUARTERLY", 2026, 5)!))).toBe("2026-06-15");
  });

  it("ITR for FY 2025-26 is due 31 July 2026", () => {
    expect(iso(dueDateFor(rule("ANNUAL", 31, 4), periodEndingIn("ANNUAL", 2026, 2)!))).toBe("2026-07-31");
  });

  it("uses a government extension when one exists", () => {
    const p = periodEndingIn("MONTHLY", 2026, 9)!;
    const extended = { ...rule("MONTHLY", 20, 1), overrides: [{ period: p.key, dueDate: new Date(Date.UTC(2026, 10, 27)) }] };
    expect(iso(dueDateFor(extended, p))).toBe("2026-11-27");
  });
});

describe("periodsDueIn", () => {
  it("finds October's GSTR-1 when looking at November", () => {
    const found = periodsDueIn(rule("MONTHLY", 11, 1), 2026, 10);
    expect(found.map((f) => f.period.key)).toEqual(["2026-10"]);
  });

  it("finds nothing for a quarterly return in a month nothing is due", () => {
    expect(periodsDueIn(rule("QUARTERLY", 31, 1), 2026, 10)).toEqual([]);
  });

  it("moves a period out of its normal month when extended", () => {
    const p = periodEndingIn("MONTHLY", 2026, 9)!;
    const extended = { ...rule("MONTHLY", 20, 1), overrides: [{ period: p.key, dueDate: new Date(Date.UTC(2026, 11, 5)) }] };
    expect(periodsDueIn(extended, 2026, 10)).toEqual([]);
    expect(periodsDueIn(extended, 2026, 11).map((f) => f.period.key)).toContain("2026-10");
  });
});

describe("whatsappLink", () => {
  it("adds India's country code to 10-digit numbers and encodes the message", () => {
    expect(whatsappLink("+91 98230 11111", "Hi & bye")).toBe("https://wa.me/919823011111?text=Hi%20%26%20bye");
    expect(whatsappLink("9823011111", "x")).toBe("https://wa.me/919823011111?text=x");
  });
});
