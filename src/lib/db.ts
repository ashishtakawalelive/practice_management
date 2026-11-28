import { PrismaClient, Prisma } from "@prisma/client";

/*
 * Money is stored as exact NUMERIC(14,2) in Postgres. Prisma returns those as Decimal objects;
 * this extension hands them to the app as plain numbers (already exact to the paisa), so
 * calculations, JSON and client components keep working. Writes accept numbers directly.
 */
type Dec = Prisma.Decimal | null;
const n = (v: Dec) => (v == null ? 0 : Number(v));
const nOpt = (v: Dec) => (v == null ? null : Number(v));

function createClient() {
  return new PrismaClient().$extends({
    result: {
      invoice: {
        subtotal: { needs: { subtotal: true }, compute: (r) => n(r.subtotal) },
        cgst: { needs: { cgst: true }, compute: (r) => n(r.cgst) },
        sgst: { needs: { sgst: true }, compute: (r) => n(r.sgst) },
        igst: { needs: { igst: true }, compute: (r) => n(r.igst) },
        roundOff: { needs: { roundOff: true }, compute: (r) => n(r.roundOff) },
        total: { needs: { total: true }, compute: (r) => n(r.total) },
        amountPaid: { needs: { amountPaid: true }, compute: (r) => n(r.amountPaid) },
      },
      invoiceLine: {
        rate: { needs: { rate: true }, compute: (r) => n(r.rate) },
        taxable: { needs: { taxable: true }, compute: (r) => n(r.taxable) },
        cgst: { needs: { cgst: true }, compute: (r) => n(r.cgst) },
        sgst: { needs: { sgst: true }, compute: (r) => n(r.sgst) },
        igst: { needs: { igst: true }, compute: (r) => n(r.igst) },
        amount: { needs: { amount: true }, compute: (r) => n(r.amount) },
      },
      payment: { amount: { needs: { amount: true }, compute: (r) => n(r.amount) } },
      item: { rate: { needs: { rate: true }, compute: (r) => n(r.rate) } },
      user: { costPerHour: { needs: { costPerHour: true }, compute: (r) => nOpt(r.costPerHour) } },
      client: { retainerFee: { needs: { retainerFee: true }, compute: (r) => nOpt(r.retainerFee) } },
      complianceType: { defaultFee: { needs: { defaultFee: true }, compute: (r) => nOpt(r.defaultFee) } },
      clientCompliance: { fee: { needs: { fee: true }, compute: (r) => nOpt(r.fee) } },
      complianceTask: { fee: { needs: { fee: true }, compute: (r) => nOpt(r.fee) } },
      notice: { amountDemanded: { needs: { amountDemanded: true }, compute: (r) => nOpt(r.amountDemanded) } },
    },
  });
}

type Db = ReturnType<typeof createClient>;
const globalForPrisma = globalThis as unknown as { prisma?: Db };

export const db: Db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
