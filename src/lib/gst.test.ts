import { describe, expect, it } from "vitest";
import { amountInWords, computeLine, computeTotals, isValidGstinFormat, round2, taxSummary } from "./gst";

describe("computeLine", () => {
  it("splits GST into CGST + SGST for intra-state supply", () => {
    expect(computeLine({ qty: 1, rate: 3500, discountPct: 0, gstRate: 18 }, false)).toEqual({ taxable: 3500, cgst: 315, sgst: 315, igst: 0, amount: 4130 });
  });

  it("charges IGST at the full rate for inter-state supply", () => {
    expect(computeLine({ qty: 6, rate: 2500, discountPct: 0, gstRate: 18 }, true)).toEqual({ taxable: 15000, cgst: 0, sgst: 0, igst: 2700, amount: 17700 });
  });

  it("applies the discount before tax", () => {
    const l = computeLine({ qty: 1, rate: 5000, discountPct: 10, gstRate: 18 }, false);
    expect(l.taxable).toBe(4500);
    expect(l.cgst + l.sgst).toBe(810);
  });

  it("rounds each tax to the paisa", () => {
    const l = computeLine({ qty: 3, rate: 33.33, discountPct: 0, gstRate: 18 }, false);
    expect(l.taxable).toBe(99.99);
    expect(l.cgst).toBe(9);
    expect(l.sgst).toBe(9);
  });
});

describe("computeTotals", () => {
  it("rounds the invoice total to the rupee and records the round-off", () => {
    const t = computeTotals([{ qty: 1, rate: 999.5, discountPct: 0, gstRate: 18 }], false);
    expect(t.subtotal).toBe(999.5);
    expect(t.cgst + t.sgst).toBeCloseTo(179.92, 2);
    expect(t.total).toBe(1179);
    expect(t.roundOff).toBeCloseTo(-0.42, 2);
  });

  it("matches the demo invoice INV-0002 (Karnataka client, IGST)", () => {
    const t = computeTotals(
      [
        { qty: 1, rate: 3500, discountPct: 0, gstRate: 18 },
        { qty: 6, rate: 2500, discountPct: 0, gstRate: 18 },
      ],
      true,
    );
    expect(t).toMatchObject({ subtotal: 18500, igst: 3330, cgst: 0, sgst: 0, total: 21830, roundOff: 0 });
  });
});

describe("taxSummary", () => {
  it("groups lines by HSN and rate", () => {
    const s = taxSummary([
      { hsnSac: "998231", gstRate: 18, taxable: 100, cgst: 9, sgst: 9, igst: 0 },
      { hsnSac: "998231", gstRate: 18, taxable: 200, cgst: 18, sgst: 18, igst: 0 },
      { hsnSac: "998221", gstRate: 18, taxable: 50, cgst: 4.5, sgst: 4.5, igst: 0 },
    ]);
    expect(s).toHaveLength(2);
    expect(s.find((r) => r.hsnSac === "998231")).toMatchObject({ taxable: 300, cgst: 27, sgst: 27 });
  });
});

describe("amountInWords", () => {
  it.each([
    [0, "Rupees Zero Only"],
    [4130, "Rupees Four Thousand One Hundred Thirty Only"],
    [21830, "Rupees Twenty One Thousand Eight Hundred Thirty Only"],
    [120000, "Rupees One Lakh Twenty Thousand Only"],
    [12345678, "Rupees One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Only"],
    [10.5, "Rupees Ten and Fifty Paise Only"],
  ])("%s → %s", (n, words) => {
    expect(amountInWords(n)).toBe(words);
  });
});

describe("isValidGstinFormat", () => {
  it("accepts well-formed GSTINs", () => {
    expect(isValidGstinFormat("27AABCP1234E1Z2")).toBe(true);
    expect(isValidGstinFormat("29aafcb9012c1z4")).toBe(true);
  });
  it("rejects malformed ones", () => {
    expect(isValidGstinFormat("27AABCP1234E1X2")).toBe(false);
    expect(isValidGstinFormat("AABCP1234E")).toBe(false);
  });
});

describe("round2", () => {
  it("avoids binary float artefacts", () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(1.005)).toBe(1.01);
  });
});
