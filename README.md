# CA ORG Management Tool

One workspace for a chartered accountant firm. The core is **Client → Applicable compliances → Periodic tasks**: a filing status grid, maker-checker review, filing proof, pending-document chasing and billing from filed work. Around it: team availability, GST billing, DSC/UDIN registers, reports, and a Jira-style project module for ad-hoc engagements.

## Run it locally

The database is PostgreSQL on Supabase (project "PM Tool", Mumbai). Put the two connection strings in `.env`
(Supabase → Connect → ORMs → Prisma): `DATABASE_URL` (transaction pooler, port 6543, `?pgbouncer=true`)
and `DIRECT_URL` (session pooler, port 5432), plus `AUTH_SECRET`. On Vercel also set `CRON_SECRET` (daily task generation) and, only if you want open self-sign-up, `ALLOW_SIGNUP=true`. See `.env.example`.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # GST maths, due dates, working days, CSV parsing (Vitest)
```

`npm run db:push` applies schema changes; `npm run db:seed` loads the demo firm into an **empty** database only.
Row Level Security is on for every table with no policies, so Supabase's public REST API can't read the data —
the app talks to Postgres directly through Prisma.

### Demo logins (demo firm only — the password is the same as the email)

| Email / password | Role | Designation |
|---|---|---|
| `manager@demo.in` | Manager | Audit Manager |
| `staff@demo.in` | Staff | Article Assistant |
| `rohit@demo.in` | Manager | Managing Partner |
| `aman@demo.in`, `kiran@demo.in` | Staff | Semi-qualified Assistant, Accounts Executive |

**Client portal demo:** sign in at `/portal/login` with `patil@client.demo` (password is the same) — Patil Engineering's contact.
Managers give portal access from a client's page → *Client portal access*.

**Roles:** a firm can have several **Managers** (admins: team, settings, approvals, project settings) and any number of **Staff**.
Every member has a free-text **job designation** that managers set on the Team page.

Or click **Create a workspace** on the login page to start a fresh firm.

## What's in it

**Home**
- Bento dashboard: month progress ring, overdue / due-soon / review / pending-docs tiles, next deadlines, per-client progress, team today, receivables, quick actions
- Six colour themes (palette icon, top right), remembered per browser

**Compliance**
- Filing status grid: client × compliance for the month, overdue in red, filters by compliance / staff / status
- Compliance setup: editable due-date rules, default fees and document checklists, deadline extensions per period
- Tasks generated per client and period (button, or daily Vercel Cron at 06:00 IST via `/api/cron/generate`)
- Maker-checker: submit for review → reviewer approves & files (ARN or uploaded acknowledgement required) or sends back
- Pending documents tracker with one-click WhatsApp / email reminders
- DSC expiry tracker, UDIN register, time logs on tasks
- Billing from filed tasks, monthly retainer invoices, payment reminders
- Reports: client profitability, staff workload; firm-wide audit log; peak-season leave blackouts


**Work management**
- Projects with keys (`GST-12`), optional client link, project lead
- Issue types: Epic, Story, Task, Bug, Sub-task · priorities · labels · story points · estimates · start/due dates
- Kanban board with drag-and-drop, WIP limits, quick-create, filters (assignee, type, priority, text)
- Backlog and sprints: create, start (with goal and length), complete (unfinished work moves to the next sprint or backlog)
- Epics with progress, sub-tasks, issue links (blocks / relates / duplicates)
- Issue page: inline editing, comments, work log (billable / non-billable), full change history, watchers
- List view with sorting and CSV export · reports: status mix, sprint burndown, workload, created vs resolved, time logged
- Custom workflow per project (rename, reorder, add, delete statuses; category drives "done")
- My work, dashboard, global search (type an issue key like `GST-3` to jump to it)

**People**
- Mark Leave / Absent / Out of office / Work from home, single day, range or half day
- Leave goes to partners/managers for approval; managers can mark entries for others
- Team calendar by month, holidays, "who's out today", monthly summary with CSV export for payroll
- Warnings when an issue's assignee is away today or on the due date
- Team management: roles (Manager / Staff, multiple managers allowed), job designation per member, deactivate

**Billing**
- Tax invoices, quotations, proforma invoices, credit notes with their own number series
- GST: CGST + SGST for intra-state, IGST for inter-state (from place of supply vs firm state), round-off, amount in words, HSN/SAC tax summary
- Item & service catalogue with SAC/HSN, unit, rate and GST rate
- Printable A4 document (Print → Save as PDF) with bank details and a UPI scan-to-pay QR
- Payments (partial or full), outstanding and overdue tracking, convert quote → invoice, issue credit note, duplicate, cancel
- Client master with PAN / GSTIN / CIN validation and per-client billing history

## Tech

Next.js 15 (App Router, server actions) · TypeScript · Tailwind CSS 4 · Prisma 6 · PostgreSQL on Supabase · JWT session cookie.

```
prisma/schema.prisma        data model
prisma/seed.ts              demo firm
src/lib/                    auth, GST maths, dates, availability helpers
src/app/(auth)/             login, signup
src/app/(app)/              every signed-in page, each with its own actions.ts
```

## Not built yet

See `FUTURE_SCOPE.md`: credentials vault, client portal, automatic WhatsApp/email sending, e-invoicing, payroll, Decimal money columns.
