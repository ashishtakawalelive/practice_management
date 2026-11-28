"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CLIENT_DOC_CATEGORIES, ENTITY_TYPES, STATES, stateName } from "@/lib/constants";
import { audit } from "@/lib/audit";
import { parseCsv } from "@/lib/csv";
import { toDateOnly } from "@/lib/dates";
import { isValidGstinFormat } from "@/lib/gst";
import type { FormState } from "@/components/form-bits";

function str(data: FormData, key: string) {
  const v = data.get(key);
  return v == null ? "" : String(v).trim();
}

function parseClient(data: FormData) {
  const gstin = str(data, "gstin").toUpperCase();
  const pan = str(data, "pan").toUpperCase();
  let stateCode = str(data, "stateCode");
  if (!stateCode && gstin) stateCode = gstin.slice(0, 2);
  const entityType = str(data, "entityType");
  return {
    name: str(data, "name"),
    entityType: ENTITY_TYPES[entityType] ? entityType : "COMPANY",
    pan: pan || null,
    tan: str(data, "tan").toUpperCase() || null,
    retainerFee: str(data, "retainerFee") ? Math.max(0, parseFloat(str(data, "retainerFee")) || 0) || null : null,
    retainerDescription: str(data, "retainerDescription") || null,
    gstin: gstin || null,
    cin: str(data, "cin").toUpperCase() || null,
    contactPerson: str(data, "contactPerson") || null,
    email: str(data, "email") || null,
    phone: str(data, "phone") || null,
    address: str(data, "address") || null,
    city: str(data, "city") || null,
    stateCode: stateCode || null,
    state: stateCode ? stateName(stateCode) : null,
    pincode: str(data, "pincode") || null,
    notes: str(data, "notes") || null,
    managerId: str(data, "managerId") || null,
  };
}

function validate(c: ReturnType<typeof parseClient>) {
  if (!c.name) return "Client name is required.";
  if (c.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(c.pan)) return "PAN should look like ABCDE1234F.";
  if (c.tan && !/^[A-Z]{4}[0-9]{5}[A-Z]$/.test(c.tan)) return "TAN should look like PNEA12345B.";
  if (c.gstin && !isValidGstinFormat(c.gstin)) return "GSTIN should be 15 characters, e.g. 27ABCDE1234F1Z5.";
  if (c.gstin && c.pan && c.gstin.slice(2, 12) !== c.pan) return "The PAN inside the GSTIN doesn't match the PAN entered.";
  return null;
}

export async function createClient(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const c = parseClient(data);
  const err = validate(c);
  if (err) return { error: err };
  const client = await db.client.create({ data: { orgId: user.orgId, ...c } });
  revalidatePath("/clients");
  redirect(`/clients/${client.id}`);
}

export async function updateClient(clientId: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const existing = await db.client.findFirst({ where: { id: clientId, orgId: user.orgId } });
  if (!existing) return { error: "Client not found." };
  const c = parseClient(data);
  const err = validate(c);
  if (err) return { error: err };
  await db.client.update({ where: { id: clientId }, data: c });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setClientActive(clientId: string, active: boolean) {
  const user = await requireUser();
  await db.client.updateMany({ where: { id: clientId, orgId: user.orgId }, data: { active } });
  revalidatePath("/", "layout");
}

/* ───────────── Bulk import (CSV from Excel / Tally) ───────────── */

export type ImportResult = { error?: string; created?: number; skipped?: { row: number; name: string; reason: string }[] } | undefined;

const ENTITY_ALIASES: [RegExp, string][] = [
  [/llp/i, "LLP"],
  [/huf/i, "HUF"],
  [/trust|society|ngo|section 8/i, "TRUST"],
  [/partnership|firm/i, "PARTNERSHIP"],
  [/proprietor|sole/i, "PROPRIETORSHIP"],
  [/individual|person/i, "INDIVIDUAL"],
  [/company|pvt|private|ltd|limited|opc/i, "COMPANY"],
];

export async function importClients(_: ImportResult, data: FormData): Promise<ImportResult> {
  const user = await requireUser();
  const file = data.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an Excel (.xlsx) or CSV file." };
  if (file.size > 4 * 1024 * 1024) return { error: "Files up to 4 MB." };
  let rows: string[][];
  try {
    rows = await readSheet(file);
  } catch (e) {
    console.error("client import: could not read file", e);
    return { error: "Couldn't read that file. Save it as .xlsx or CSV (UTF-8) and try again." };
  }
  if (rows.length < 2) return { error: "The file has no data rows." };

  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/[^a-z]/g, ""));
  const col = (...names: string[]) => header.findIndex((h) => names.includes(h));
  const idx = {
    name: col("name", "clientname", "client", "partyname", "ledgername", "companyname"),
    entity: col("entitytype", "type", "constitution", "entity"),
    pan: col("pan", "panno", "pannumber"),
    gstin: col("gstin", "gst", "gstno", "gstnumber"),
    tan: col("tan", "tanno"),
    cin: col("cin", "llpin", "cinllpin"),
    contact: col("contactperson", "contact", "contactname"),
    email: col("email", "emailid", "mail"),
    phone: col("phone", "mobile", "phoneno", "mobileno", "contactno"),
    address: col("address", "addressline", "address1"),
    city: col("city", "town"),
    state: col("state", "statecode", "statename"),
    pincode: col("pincode", "pin", "zip", "postalcode"),
  };
  if (idx.name < 0) return { error: "Couldn't find a \"Name\" column. Download the template to see the expected headings." };

  const existing = await db.client.findMany({ where: { orgId: user.orgId }, select: { name: true, pan: true, gstin: true } });
  const seenNames = new Set(existing.map((c) => c.name.trim().toLowerCase()));
  const seenPan = new Set(existing.map((c) => c.pan).filter(Boolean));
  const seenGstin = new Set(existing.map((c) => c.gstin).filter(Boolean));

  const skipped: { row: number; name: string; reason: string }[] = [];
  let created = 0;
  for (let r = 1; r < rows.length; r++) {
    const get = (i: number) => (i >= 0 ? (rows[r][i] ?? "").trim() : "");
    const fd = new FormData();
    const name = get(idx.name);
    const entityRaw = get(idx.entity);
    const stateRaw = get(idx.state);
    const stateCode = /^\d{1,2}$/.test(stateRaw) ? stateRaw.padStart(2, "0") : STATES.find((s) => s.name.toLowerCase() === stateRaw.toLowerCase())?.code ?? "";
    fd.set("name", name);
    fd.set("entityType", ENTITY_ALIASES.find(([re]) => re.test(entityRaw))?.[1] ?? "COMPANY");
    fd.set("pan", get(idx.pan));
    fd.set("gstin", get(idx.gstin));
    fd.set("tan", get(idx.tan));
    fd.set("cin", get(idx.cin));
    fd.set("contactPerson", get(idx.contact));
    fd.set("email", get(idx.email));
    fd.set("phone", get(idx.phone));
    fd.set("address", get(idx.address));
    fd.set("city", get(idx.city));
    fd.set("stateCode", stateCode);
    fd.set("pincode", get(idx.pincode));
    const c = parseClient(fd);
    const err = validate(c);
    if (err) {
      skipped.push({ row: r + 1, name: name || "(blank)", reason: err });
      continue;
    }
    if (seenNames.has(c.name.toLowerCase()) || (c.pan && seenPan.has(c.pan)) || (c.gstin && seenGstin.has(c.gstin))) {
      skipped.push({ row: r + 1, name: c.name, reason: "Already exists (same name, PAN or GSTIN)" });
      continue;
    }
    await db.client.create({ data: { orgId: user.orgId, ...c } });
    seenNames.add(c.name.toLowerCase());
    if (c.pan) seenPan.add(c.pan);
    if (c.gstin) seenGstin.add(c.gstin);
    created++;
  }
  await audit(user, "clients.imported", "Client", null, `Imported ${created} clients from CSV (${skipped.length} skipped)`);
  revalidatePath("/", "layout");
  return { created, skipped };
}

/* ───────────── Client documents / KYC ───────────── */

export async function uploadClientFile(clientId: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const client = await db.client.findFirst({ where: { id: clientId, orgId: user.orgId } });
  if (!client) return { error: "Client not found." };
  const file = data.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file." };
  if (file.size > 4 * 1024 * 1024) return { error: "Files up to 4 MB only." };
  const category = CLIENT_DOC_CATEGORIES[str(data, "category")] ? str(data, "category") : "OTHER";
  const expires = str(data, "expiresOn");
  await db.attachment.create({
    data: {
      orgId: user.orgId,
      clientId: client.id,
      category,
      expiresOn: expires ? toDateOnly(expires) : null,
      fileName: file.name.slice(0, 200),
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      data: Buffer.from(await file.arrayBuffer()),
      uploadedById: user.id,
    },
  });
  await audit(user, "client.document", "Client", client.id, `${client.name}: uploaded ${CLIENT_DOC_CATEGORIES[category]} (${file.name})`);
  revalidatePath(`/clients/${client.id}`);
  return { ok: true };
}

/** Rows of the first worksheet (.xlsx) or of a CSV file, as text. */
async function readSheet(file: File): Promise<string[][]> {
  if (/\.xlsx$/i.test(file.name)) {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(await file.arrayBuffer()) as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    if (!ws) return [];
    const rows: string[][] = [];
    ws.eachRow({ includeEmpty: false }, (row) => {
      const cells: string[] = [];
      for (let c = 1; c <= ws.columnCount; c++) cells.push(row.getCell(c).text?.trim() ?? "");
      if (cells.some((v) => v)) rows.push(cells);
    });
    return rows;
  }
  return parseCsv(await file.text());
}

/* ───────────── Client portal access ───────────── */

export async function addPortalUser(clientId: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "MANAGER") return { error: "Only managers can give portal access." };
  const client = await db.client.findFirst({ where: { id: clientId, orgId: user.orgId } });
  if (!client) return { error: "Client not found." };
  const name = str(data, "name");
  const email = str(data, "email").toLowerCase();
  const password = String(data.get("password") ?? "");
  if (!name || !email) return { error: "Name and email are required." };
  if (password.length < 8) return { error: "Temporary password must be at least 8 characters." };
  if (await db.clientUser.findUnique({ where: { email } })) return { error: "That email already has portal access." };
  const bcrypt = (await import("bcryptjs")).default;
  await db.clientUser.create({ data: { orgId: user.orgId, clientId, name, email, passwordHash: await bcrypt.hash(password, 10) } });
  await audit(user, "portal.access_granted", "Client", clientId, `${client.name}: portal access for ${name} <${email}>`);
  revalidatePath(`/clients/${clientId}`);
  return { ok: true };
}

export async function setPortalUserActive(clientUserId: string, active: boolean) {
  const user = await requireUser();
  if (user.role !== "MANAGER") return;
  const cu = await db.clientUser.findFirst({ where: { id: clientUserId, orgId: user.orgId }, include: { client: true } });
  if (!cu) return;
  await db.clientUser.update({ where: { id: cu.id }, data: { active } });
  await audit(user, active ? "portal.access_restored" : "portal.access_revoked", "Client", cu.clientId, `${cu.client.name}: portal access ${active ? "restored" : "revoked"} for ${cu.email}`);
  revalidatePath(`/clients/${cu.clientId}`);
}
