import { describe, expect, it } from "vitest";
import { csvCell, parseCsv } from "./csv";
import { workingDaysIn } from "./calendar";
import { parseDuration, financialYear } from "./dates";

describe("parseCsv", () => {
  it("handles quotes, commas and line breaks inside fields, BOM and blank lines", () => {
    const rows = parseCsv('﻿Name,PAN,Address\r\n"Shah & Co, LLP",AAAFS1234K,"Line 1\nLine 2"\r\nPlain,,"He said ""hi"""\r\n\r\n');
    expect(rows).toEqual([
      ["Name", "PAN", "Address"],
      ["Shah & Co, LLP", "AAAFS1234K", "Line 1\nLine 2"],
      ["Plain", "", 'He said "hi"'],
    ]);
  });

  it("round-trips through csvCell", () => {
    const value = 'A "quoted", multi\nline value';
    expect(parseCsv(`${csvCell(value)}\n`)).toEqual([[value]]);
  });
});

describe("workingDaysIn", () => {
  const d = (s: string) => new Date(`${s}T00:00:00Z`);
  it("skips Sundays and holidays", () => {
    // Mon 23 Nov 2026 → Sun 29 Nov 2026, with Wed 25 Nov a holiday: Mon, Tue, Thu, Fri, Sat = 5
    const holidays = new Set([d("2026-11-25").getTime()]);
    expect(workingDaysIn({ startDate: d("2026-11-23"), endDate: d("2026-11-29"), halfDay: false }, d("2026-01-01"), d("2026-12-31"), holidays)).toBe(5);
  });
  it("counts a half day as 0.5 and clips to the window", () => {
    expect(workingDaysIn({ startDate: d("2026-11-24"), endDate: d("2026-11-24"), halfDay: true }, d("2026-11-01"), d("2026-11-30"), new Set())).toBe(0.5);
    expect(workingDaysIn({ startDate: d("2026-12-30"), endDate: d("2027-01-02"), halfDay: false }, d("2026-01-01"), d("2026-12-31"), new Set())).toBe(2);
  });
});

describe("dates", () => {
  it("parses durations", () => {
    expect(parseDuration("1h 30m")).toBe(90);
    expect(parseDuration("45m")).toBe(45);
    expect(parseDuration("2")).toBe(120);
    expect(parseDuration("1.5h")).toBe(90);
  });
  it("labels the Indian financial year", () => {
    expect(financialYear(new Date("2026-03-31T00:00:00Z"))).toBe("2025-26");
    expect(financialYear(new Date("2026-04-01T00:00:00Z"))).toBe("2026-27");
  });
});
