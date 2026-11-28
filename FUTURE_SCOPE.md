# Future Scope — CA ORG Management Tool

Where the product stands today, how it is built and scales, and what to build next.
Status markers: ✅ built · 🟡 partly built · ⬜ not built.

---

## 1. Architecture today

```
 Browser (staff of each CA firm)
     │  HTTPS
     ▼
 ┌──────────────────────────────────────────────┐
 │ Vercel — Next.js 15 app (region bom1, Mumbai)│
 │  • Server-rendered pages (React Server Comp.)│
 │  • Server actions (create issue, invoice …)  │
 │  • Middleware: verifies login cookie (JWT)   │
 │  • Each request runs in a serverless function│
 └──────────────────────────────────────────────┘
     │  Prisma ORM → Supabase pooler (port 6543)
     ▼
 ┌──────────────────────────────────────────────┐
 │ Supabase — PostgreSQL 17 (ap-south-1, Mumbai)│
 │  • Supavisor connection pooler               │
 │  • 18 tables, RLS on (public REST API blocked)│
 └──────────────────────────────────────────────┘

 Code: GitHub (private) → every push to main auto-deploys on Vercel.
 Secrets: DATABASE_URL, DIRECT_URL, AUTH_SECRET as Vercel environment variables.
```

- **Modular monolith.** One Next.js app; the "backend" is the server code inside it (`src/app/**/actions.ts`, server components). No separate API server.
- **Stateless auth.** Login is a signed JWT in an httpOnly cookie; no session is held in server memory.
- **Multi-tenant, shared schema.** All firms share the same tables; every row carries `orgId` and every query filters by the signed-in user's `orgId`.
- **Co-located.** App and database are both in Mumbai, so each query is a few ms.

## 2. Scaling

### Horizontal (more machines)

| Layer | How it scales | Managed by |
|---|---|---|
| App (Vercel) | Automatic: more traffic → more function instances in parallel. Instances are stateless, so any instance serves any request. | Vercel |
| DB connections | Supavisor pools thousands of short-lived serverless connections onto a few real Postgres connections. `connection_limit=1` per function instance. | Already configured |
| Database | One Postgres primary today. Add **read replicas** (Supabase paid) for read-heavy load. Sharding firms across databases only at very large scale — the `orgId` design allows it. | Later |

### Vertical (bigger machines)

| Layer | How |
|---|---|
| Vercel functions | Memory/CPU/duration per function depend on the Vercel plan (Hobby → Pro). Rarely the bottleneck. |
| Supabase Postgres | Main lever: compute add-ons (Micro → Small → Medium → Large …) from the dashboard, a few minutes of downtime. |

### Known limits and fixes

| # | Limit | Fix | Priority |
|---|---|---|---|
| 1 | ~~No indexes on `orgId` and foreign keys~~ | ✅ Added (migration `prisma/migrations-sql/002_compliance_engine.sql`) | Done |
| 2 | Supabase free plan: pauses after ~7 days idle, 500 MB, shared CPU, no restorable backups | Supabase Pro before real customers | High |
| 3 | Vercel Hobby is non-commercial only | Vercel Pro before charging firms | High |
| 4 | ~~Money stored as floating point~~ | ✅ NUMERIC(14,2) since migration 003 | Done |
| 5 | No caching; every change revalidates the whole app | Per-page / per-firm cache tags | Medium |
| 6 | Background jobs ✅ (Vercel Cron, daily task generation). File storage: small files in Postgres for now. No email/WhatsApp API sending (click-to-send links instead) | Supabase Storage when files grow; email/WhatsApp provider for automatic sending | Medium |
| 7 | Prisma 6 (7 is a major upgrade) | Upgrade when convenient | Low |

**Rough capacity as built:** tens of firms / a few hundred users comfortably once indexes exist. Next steps beyond that: Supabase compute upgrade → caching → read replicas.

---

## 3. Product direction — core data model ⚠️

> **The core data model should be Client → Applicable Compliances → Periodic Tasks, not Projects → Issues.**
> If the product turns into a Jira clone, it is pointed the wrong way.

What exists today is a Jira-style **Projects → Issues** engine (boards, sprints, epics), built because the first brief asked for Jira-like features. It is useful as the generic task layer, but the product's centre of gravity should move to compliance:

```
Client ──< ClientCompliance >── ComplianceType (GSTR-1, GSTR-3B, TDS, ITR, AOC-4 …)
                 │                     │
                 │                     └── DueDateRule (editable config, per period/FY)
                 ▼
          ComplianceTask (one per client × compliance × period)
             • status: not started → docs pending → in progress → under review → filed
             • preparer, reviewer, approver (maker-checker)
             • document requests, filing proof (ARN/ack), UDIN, time logs
             • fee → invoice line
```

**Plan:** keep Projects/Issues for ad-hoc work (audits, notices, internal tasks); build the compliance engine as a first-class module that generates `ComplianceTask`s, and make the **filing status grid** the home screen instead of the Jira-style board.

---

## 4. Roadmap

_Updated 15 Nov 2026 after the compliance build._

### MVP

| Feature | What it means | Status | Notes |
|---|---|---|---|
| **Client master** | PAN, GSTIN, TAN, CIN, entity type, applicable compliances. | ✅ | TAN, retainer fee and an "Applicable compliances" table (preparer, reviewer, fee per compliance) on each client page. |
| **Compliance engine (recurring tasks)** | Auto-create tasks per client and period; due dates as editable config. | ✅ | 10 default compliances (GSTR-1, GSTR-3B, GSTR-9, TDS payment, TDS return, advance tax, ITR, tax audit, AOC-4, MGT-7), editable under **Compliance setup**: due day, months after period, fee, default document checklist. **Deadline extensions** per period move existing tasks automatically. Tasks generate from a button or a **daily Vercel Cron** job (needs `CRON_SECRET`). |
| **Filing status dashboard** | Client × compliance grid, overdue in red, filters. | ✅ | New home screen (`/compliance`). Filters: compliance, staff / "my tasks", status, include older overdue. Month navigation, summary stats, DSC expiry alert. |
| **Pending documents tracker** | What's waiting on clients, with one-click reminders. | ✅ | `/documents` grouped by client; per-task document checklists; **WhatsApp** (wa.me) and **email** reminders pre-filled with the pending list; reminder count/date logged. Opens WhatsApp / mail app — no paid API needed. |
| **Assignment & review workflow** | Maker-checker: preparer → reviewer → filed. | ✅ | Not started → Docs pending → In progress → **Submit for review** → reviewer **Approve & mark filed** or **Send back** with a note. The preparer can't approve their own work. Managers can reopen. |
| **Filing proof upload** | ARN / acknowledgement on every filed task. | ✅ | A task can't be marked filed without an ARN or an uploaded acknowledgement (PDF/image, 4 MB, stored in Postgres; move to Supabase Storage as volume grows). |
| **Billing linked to work** | Fees per service per client; invoices from completed tasks or retainers; reminders. | ✅ | Fee per client compliance (falls back to default). **"Create invoice"** on the client page bills all filed, unbilled tasks as one draft GST invoice. **"Create retainer invoices"** makes monthly drafts for retainer clients. WhatsApp/email **payment reminders** on unpaid invoices. Cancelling an invoice frees its tasks for re-billing. |

### Phase 2

| Feature | Status | Notes |
|---|---|---|
| **Attendance & leave** | ✅ | Leave/absent/OOO/WFH, approvals, holidays, calendar, monthly CSV, plus **peak-season leave blackouts** (staff can't request leave in blocked windows; shown on the calendar). Leave balances/policies not built. |
| **Timesheets on tasks** | ✅ | Time logged on compliance tasks (and project issues) with billable flag. |
| **Client profitability** | ✅ | `/reports/profitability`: billed (ex-GST, net of credit notes) vs hours × cost per hour, per client, per FY. Cost per hour is set per member on the Team page. |
| **Staff workload view** | ✅ | `/reports/workload`: overdue, due in 7 / 8–14 days, review queue, open issues, days away in the next 14 days, load bar. |
| **DSC expiry tracker** | ✅ | `/dsc` with expired / ≤30-day highlighting, client link, custody; alert banner on Filing status; shown on client page. |
| **UDIN tracking** | ✅ | `/udin` register plus quick entry on each task. |

### Later, carefully

| Feature | Status | Notes |
|---|---|---|
| **Roles, permissions, audit log** | ✅ / 🟡 | Manager + Staff roles; firm-wide **audit log** (`/audit`) of filings, approvals, invoices, payments, team, settings, leave, DSC, UDIN. **Invite-only sign-up** (set `ALLOW_SIGNUP=true` to open it). Not built: staff limited to assigned clients, hiding billing from staff. |
| **Client portal credentials vault** | ⬜ | Deliberately not built: needs field-level encryption with a managed key, per-client grants, reveal-on-demand and access logging. |
| **Client portal** | ⬜ | Clients log in to see status / upload documents. |
| **WhatsApp / email API sending** | ⬜ | Today reminders open WhatsApp or the mail app pre-filled. Automatic sending needs a provider (WhatsApp Business API, SES/Resend). |
| **E-invoicing / e-way bills** | ⬜ | Needs a GSP; start with IRP JSON export. |
| **Payroll** | ⬜ | Integrate a payroll provider. |
| **Decimal money columns** | ✅ | All money is NUMERIC(14,2) in Postgres (migration 003); totals verified unchanged after conversion. |
| **Caching, Prisma 7 upgrade** | ⬜ | Not needed at current scale. |

**Database indexes** (limit #1): ✅ added on `orgId` and every foreign key used in queries.

---

### Added 28 Nov 2026

| Feature | Status | Notes |
|---|---|---|
| **Exact money storage** | ✅ | NUMERIC(14,2) for every amount, rate, fee and tax. |
| **In-app notifications** | ✅ | Bell + `/notifications`: task assigned, review needed, sent back, filed, leave requested/decided, issue assigned, comments, notice assigned. Email digest not built (needs a provider). |
| **Notices tracker** | ✅ | `/notices`: GST / income-tax / TDS / ROC notices, reply due, hearing, demand, status, files (notice, reply, order), history; shown on the client page and the due-date calendar. |
| **Client import** | ✅ | `/clients/import`: CSV from Excel/Tally with a template; duplicates (name/PAN/GSTIN) and invalid rows skipped and listed. Direct .xlsx upload not built. |
| **Due-date calendar** | ✅ | `/compliance/calendar`: month view of filings and notice dates, "My deadlines" filter. |
| **Leave balances** | ✅ | Yearly quota in Firm settings; balance on Availability; staff blocked beyond quota. Carry-forward / leave types not built. |
| **Client documents & KYC** | ✅ | Engagement letter and KYC files per client with expiry flags. |
| **Task checklists** | ✅ | Default steps per compliance (editable in Setup); tick-off with who/when; review blocked until complete. |
| **Mobile layout** | ✅ | Top bar wraps for phones; no horizontal scrolling at 375px. |

---

### Added 28 Nov 2026 (second batch)

| Feature | Status | Notes |
|---|---|---|
| **Client portal** | ✅ | `/portal`: separate sign-in (own cookie and token audience). Clients see plain-language filing status and ARNs, upload requested documents (auto-marked received, firm notified) and view/print invoices. Managers grant/revoke access per client contact. |
| **Staff see only their clients** | ✅ (off by default) | Firm settings → Access. Applies to filings, calendar, documents, notices, clients, invoices, quotations, search, dashboard and the command bar. |
| **Leave types** | ✅ | Casual / Sick / Earned quotas; earned leave carries forward (capped). Older entries count as Earned. |
| **Excel import** | ✅ | `.xlsx` (first sheet) as well as CSV. |
| **GST sales register** | ✅ | Invoices page → invoice-wise and HSN-wise CSV for any month (credit notes negative). |
| **Automated tests** | ✅ | `npm test` — 34 tests on GST maths, due dates, working days, CSV. |

Still open: Supabase Storage for files (needs a service key), automatic WhatsApp/email (needs a provider), e-invoicing (GSP), payroll, credentials vault.

---

## 5. Roles — proposed (to be confirmed)

Decided (2026-11-14): two roles — **Manager** (org admin; a firm can have several) and **Staff**. Each member has a
free-text **job designation** (e.g. Managing Partner, Audit Manager, Article Assistant) set by a manager. Possible later refinements:

| Area | Manager | Staff |
|---|---|---|
| Compliance grid, tasks | All clients | All today → assigned clients only (later) |
| Review / approve tasks | ✅ | ❌ |
| Billing (invoices, payments) | ✅ | ✅ today → hide from staff (later, optional) |
| Clients, items | ✅ | ✅ |
| Team, roles, designations | ✅ | ❌ |
| Leave approvals | ✅ | ❌ |
| Firm settings, project settings | ✅ | ❌ |
| Credentials vault (later) | ✅ | per-client grant |

Sign-up: invite-only while testing with known firms.

---

## 6. Suggested order of work (remaining)

2. Supabase Pro + Vercel Pro before onboarding paying firms.
3. Staff scope (assigned clients only) and optional billing restriction for staff.
4. WhatsApp Business / email API for automatic reminders.
5. Client portal (status + document upload), then the credentials vault with proper encryption.
6. Leave balances and policies; e-invoicing JSON export.
