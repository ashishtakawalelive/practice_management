import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";

/** Blank CSV template with the expected headings and two example rows. */
export async function GET() {
  await requireUser();
  const csv = [
    "Name,Entity type,PAN,GSTIN,TAN,CIN,Contact person,Email,Phone,Address,City,State,Pincode",
    "Example Traders Pvt Ltd,Company,AABCE1234F,27AABCE1234F1Z5,PNEE12345A,U51900PN2019PTC123456,Ramesh Shah,accounts@example.com,9822000000,\"Office 12, MG Road\",Pune,Maharashtra,411001",
    "Sunita Rao,Individual,ABCPR1234K,,,,Sunita Rao,sunita@example.com,9811000000,,Mumbai,27,400001",
  ].join("\r\n");
  return new NextResponse("﻿" + csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="client-import-template.csv"' },
  });
}
