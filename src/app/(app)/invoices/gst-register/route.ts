import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { stateName } from "@/lib/constants";
import { csvCell } from "@/lib/csv";
import { round2 } from "@/lib/gst";
import { isoDate } from "@/lib/dates";

/**
 * GST sales register for a month, as CSV (opens in Excel) — the working file for GSTR-1.
 * ?month=YYYY-MM&kind=invoices  → one row per invoice per GST rate (B2B / B2C, credit notes negative)
 * ?month=YYYY-MM&kind=hsn       → HSN/SAC-wise summary
 * Finalised tax invoices and credit notes only (drafts and cancelled are excluded).
 */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!canManage(user)) return new NextResponse("Only managers can export the GST register.", { status: 403 });
  const url = new URL(req.url);
  const m = (url.searchParams.get("month") ?? "").match(/^(\d{4})-(\d{2})$/);
  if (!m) return new NextResponse("Pick a month (YYYY-MM).", { status: 400 });
  const kind = url.searchParams.get("kind") === "hsn" ? "hsn" : "invoices";
  const from = new Date(Date.UTC(+m[1], +m[2] - 1, 1));
  const to = new Date(Date.UTC(+m[1], +m[2], 0));

  const docs = await db.invoice.findMany({
    where: { orgId: user.orgId, docType: { in: ["INVOICE", "CREDIT_NOTE"] }, status: { notIn: ["DRAFT", "CANCELLED"] }, issueDate: { gte: from, lte: to } },
    include: { client: true, lines: true },
    orderBy: [{ issueDate: "asc" }, { number: "asc" }],
  });

  let rows: unknown[][];
  if (kind === "invoices") {
    rows = [["Document", "Number", "Date", "Customer", "Customer GSTIN", "Type", "Place of supply", "GST rate %", "Taxable value", "IGST", "CGST", "SGST", "Document total"]];
    for (const d of docs) {
      const sign = d.docType === "CREDIT_NOTE" ? -1 : 1;
      const byRate = new Map<number, { taxable: number; igst: number; cgst: number; sgst: number }>();
      for (const l of d.lines) {
        const r = byRate.get(l.gstRate) ?? { taxable: 0, igst: 0, cgst: 0, sgst: 0 };
        r.taxable += l.taxable;
        r.igst += l.igst;
        r.cgst += l.cgst;
        r.sgst += l.sgst;
        byRate.set(l.gstRate, r);
      }
      for (const [rate, r] of byRate) {
        rows.push([
          d.docType === "CREDIT_NOTE" ? "Credit note" : "Tax invoice",
          d.number,
          isoDate(d.issueDate),
          d.client.name,
          d.client.gstin ?? "",
          d.client.gstin ? "B2B" : "B2C",
          d.placeOfSupply ? `${d.placeOfSupply}-${stateName(d.placeOfSupply)}` : "",
          rate,
          round2(sign * r.taxable),
          round2(sign * r.igst),
          round2(sign * r.cgst),
          round2(sign * r.sgst),
          round2(sign * d.total),
        ]);
      }
    }
  } else {
    const hsn = new Map<string, { hsn: string; unit: string; rate: number; qty: number; taxable: number; igst: number; cgst: number; sgst: number }>();
    for (const d of docs) {
      const sign = d.docType === "CREDIT_NOTE" ? -1 : 1;
      for (const l of d.lines) {
        const key = `${l.hsnSac ?? ""}|${l.gstRate}|${l.unit}`;
        const r = hsn.get(key) ?? { hsn: l.hsnSac ?? "", unit: l.unit, rate: l.gstRate, qty: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0 };
        r.qty += sign * l.qty;
        r.taxable += sign * l.taxable;
        r.igst += sign * l.igst;
        r.cgst += sign * l.cgst;
        r.sgst += sign * l.sgst;
        hsn.set(key, r);
      }
    }
    rows = [["HSN/SAC", "UQC", "Total quantity", "GST rate %", "Taxable value", "IGST", "CGST", "SGST", "Total tax"]];
    for (const r of [...hsn.values()].sort((a, b) => a.hsn.localeCompare(b.hsn))) {
      rows.push([r.hsn, r.unit, round2(r.qty), r.rate, round2(r.taxable), round2(r.igst), round2(r.cgst), round2(r.sgst), round2(r.igst + r.cgst + r.sgst)]);
    }
  }

  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="gst-${kind === "hsn" ? "hsn-summary" : "sales-register"}-${m[1]}-${m[2]}.csv"`,
    },
  });
}
