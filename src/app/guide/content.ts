// Everything the user guide says. Keep it in step with the screens: button and field names are quoted exactly.

export type Role = "manager" | "staff" | "client";
/** The guide has two journeys: one for the firm (managers and staff), one for the firm's clients. */
export type View = "firm" | "client";
export const VIEW_NAME: Record<View, string> = { firm: "Firm team", client: "Client" };

export type SceneId =
  | "navigate" | "firm" | "clients" | "compliance" | "documents" | "work"
  | "review" | "billing" | "registers" | "people" | "projects" | "reports" | "portal";

export type Step = {
  title: string;
  /** What to do. **Text in double asterisks** is a button, field or menu name on screen. */
  how: string;
  /** What you should see when it worked. */
  result: string;
  who: Role[];
};

export type Chapter = {
  id: SceneId;
  nav: string;
  title: string;
  intro: string;
  href: string;
  open: string;
  /** The stamp on the travelling filing slip once the reader reaches this chapter. */
  stamp: string;
  steps: Step[];
};

const ALL: Role[] = ["manager", "staff"];
const MGR: Role[] = ["manager"];
const CLIENT: Role[] = ["client"];

export const CHAPTERS: Chapter[] = [
  {
    id: "navigate",
    nav: "Find your way",
    title: "Sign in and find your way",
    intro: "Two rows at the top take you everywhere. The first row picks a section, the second row picks a page inside it.",
    href: "/dashboard",
    open: "Open the dashboard",
    stamp: "Not yet created",
    steps: [
      { who: ALL, title: "Sign in", how: "Enter your **Work email** and **Password**, then press **Sign in**. Your manager gives you a temporary password the first time.", result: "The dashboard greets you by name and tells you what needs attention first." },
      { who: ALL, title: "Move between sections", how: "Pick **Home, Compliance, Clients, Projects, People, Billing** or **Reports**. Then pick a tab in the row underneath.", result: "The section is highlighted and the current tab is underlined." },
      { who: ALL, title: "Jump with search", how: "Press **Ctrl K** (or **/**) and type a page, a client or an action such as “new quotation”. Press Enter.", result: "You land on that screen without clicking through menus." },
      { who: ALL, title: "Create from anywhere", how: "Press **+ New** for a tax invoice, quotation, issue, client, or a leave / WFH entry. The bell shows work assigned to you; the palette icon changes the colour theme.", result: "The right form opens. Your theme is remembered on this browser." },
    ],
  },
  {
    id: "firm",
    nav: "Set up the firm",
    title: "Set up your firm and team",
    intro: "Do this once. Invoices, GST split and leave rules all read from here.",
    href: "/settings",
    open: "Open firm settings",
    stamp: "Firm ready",
    steps: [
      { who: MGR, title: "Fill in firm details", how: "Open the gear icon. Enter **Display name, Legal name, GSTIN, PAN**, address and **State**. Press **Save settings**.", result: "Your details appear on invoices. State decides CGST + SGST or IGST." },
      { who: MGR, title: "Add bank, UPI and numbering", how: "Under **Bank & UPI** add the account and **UPI ID**. Under **Numbering & terms** set prefixes and default terms.", result: "Printed invoices carry bank details and a scan-to-pay QR code." },
      { who: MGR, title: "Set leave policy and access", how: "Set **Casual, Sick, Earned** days. Tick **Staff see only their clients** if staff should see only work assigned to them.", result: "Leave balances follow your quota. Managers still see everything." },
      { who: MGR, title: "Add your team", how: "Go to **People → Team**. Fill **Full name, Email, Role, Job designation** and a **Temporary password** (8+ characters). Press **Add member**.", result: "The person can sign in and then changes the password under **Change your password**." },
    ],
  },
  {
    id: "clients",
    nav: "Add clients",
    title: "Bring in your clients",
    intro: "Every filing, document and invoice hangs off a client, so this comes before any compliance work.",
    href: "/clients",
    open: "Open clients",
    stamp: "Client added",
    steps: [
      { who: ALL, title: "Add one client", how: "On **Clients**, fill the **Add client** form: name, entity type, PAN, GSTIN, contact, phone and email. Press **Add client**.", result: "The client appears in the list. State is filled from the GSTIN if you leave it blank." },
      { who: ALL, title: "Or import the whole list", how: "Press **Import from Excel / CSV**, **Download template**, fill it and upload the .xlsx or CSV. Only **Name** is required.", result: "Each row becomes a client. Duplicates and rows with errors are skipped and listed." },
      { who: ALL, title: "Keep KYC on file", how: "Open the client. Under **Documents & KYC** choose a category, an optional expiry date and a file (up to 4 MB), then **Upload**.", result: "Files show on the client page, flagged when expired or close to expiry." },
      { who: MGR, title: "Give portal access", how: "On the client page, under **Client portal access**, enter the contact’s name, email and a temporary password. Press **Give access**.", result: "The contact can sign in at the client portal and sees only their own firm’s work." },
    ],
  },
  {
    id: "compliance",
    nav: "Create filings",
    title: "Tell it what each client must file",
    intro: "You set the rules once. The tool then creates a task for every client and every period.",
    href: "/compliance",
    open: "Open filing status",
    stamp: "Scheduled",
    steps: [
      { who: MGR, title: "Check the due-date rules", how: "Open **Compliance → Setup**. Ten common compliances are ready. Press **Edit** to change due day, fee, default documents or checklist.", result: "New tasks use your rules, documents and checklist steps." },
      { who: MGR, title: "Tick what applies to the client", how: "Open the client. In **Applicable compliances** tick each one and choose **Preparer, Reviewer** and **Fee**. Press **Save compliances**.", result: "An empty fee uses the default. Preparer and reviewer should be different people." },
      { who: MGR, title: "Generate the month", how: "On **Filing status**, move to the month and press **Generate tasks for …**. Running it twice is safe.", result: "A grid of client × compliance fills up. A daily job can also create tasks for you." },
      { who: ALL, title: "Read the grid", how: "Cells show **NS** not started, **DP** docs pending, **IP** in progress, **UR** under review and **✓** filed. Filter by compliance, staff or status.", result: "A red ring marks overdue work. Older overdue items are carried into the current month." },
      { who: MGR, title: "When a deadline is extended", how: "In **Setup**, find the compliance, pick the period and the new date under **Deadline extension**, then press **Extend**.", result: "Existing tasks for that period move to the new date automatically." },
    ],
  },
  {
    id: "documents",
    nav: "Collect documents",
    title: "Chase the documents",
    intro: "Most delays start here. See everything you are waiting for on one page and remind clients in one click.",
    href: "/documents",
    open: "Open pending documents",
    stamp: "Docs pending",
    steps: [
      { who: ALL, title: "See what is missing", how: "Open **Compliance → Pending documents**. Requests are grouped by client, oldest first.", result: "Red text shows documents blocking a filing due within 5 days." },
      { who: ALL, title: "Ask for something extra", how: "Use **Request documents** on that page, or **+ Request a document** inside a task. One document per line.", result: "The request joins the client’s pending list and shows in their portal." },
      { who: ALL, title: "Send the reminder", how: "Press **WhatsApp all** or **Email all**. The message opens already written. Check it and press send in your app.", result: "The reminder count goes up. WhatsApp needs a phone number on the client." },
      { who: ALL, title: "Mark papers received by hand", how: "Uploads from the client portal are marked received by themselves. If a document arrives by email or in person, press the tick beside it.", result: "Once nothing is pending, the task leaves **Docs pending**." },
    ],
  },
  {
    id: "work",
    nav: "Prepare the filing",
    title: "Do the work",
    intro: "Open any cell in the grid. The task page holds the checklist, documents, proof, time and history.",
    href: "/compliance?staff=me",
    open: "Open my filings",
    stamp: "In progress",
    steps: [
      { who: ALL, title: "Start the task", how: "Open it from the grid or from **My filings** in search. Under **Workflow** press **In progress**.", result: "The progress bar moves and the grid cell changes to **IP**." },
      { who: ALL, title: "Tick the checklist", how: "Tick each step as you finish it. Add your own with **+ Add a step**.", result: "Every step must be ticked before the task can go for review." },
      { who: ALL, title: "Log your time", how: "Under **Time spent** enter a value such as **1h 30m**, mark it billable or not, and press **Log**.", result: "The hours feed the client profitability report." },
      { who: ALL, title: "Submit for review", how: "Make sure a reviewer is set under **Details**, then press **Submit for review**.", result: "The status becomes **Under review** and the reviewer is notified." },
    ],
  },
  {
    id: "review",
    nav: "Review and file",
    title: "Review, then mark it filed",
    intro: "Maker-checker: the person who prepared a filing can never approve it.",
    href: "/compliance?status=UNDER_REVIEW",
    open: "Open items under review",
    stamp: "Filed",
    steps: [
      { who: ALL, title: "Open the review", how: "The reviewer (or a manager) opens it from the notification or the **Under review** figure on Filing status.", result: "The task shows the checklist, documents, time and history." },
      { who: ALL, title: "Send it back if needed", how: "Write **What needs fixing?** and press **Send back to preparer**.", result: "The task returns to **In progress** with your note on top." },
      { who: ALL, title: "Add the proof", how: "Enter the **ARN / acknowledgement no.**, or upload the acknowledgement under **Filing proof** (PDF or image, up to 4 MB).", result: "Without one of these, the task cannot be marked filed." },
      { who: ALL, title: "Approve and mark filed", how: "Press **Approve & mark filed**.", result: "The cell turns solid, the preparer is notified and the fee is ready to bill." },
    ],
  },
  {
    id: "billing",
    nav: "Bill and collect",
    title: "Bill the work and collect",
    intro: "Filed work becomes an invoice without retyping it.",
    href: "/invoices",
    open: "Open invoices",
    stamp: "Billed and paid",
    steps: [
      { who: ALL, title: "Bill filed tasks", how: "Open the client. Under **Filed, not yet billed** press **Create invoice**.", result: "A draft opens with one line per filed task, plus GST." },
      { who: ALL, title: "Or write one yourself", how: "Use **+ New → Tax invoice**. Pick the client and items, then **Save as draft** or **Save & finalise**. Your rate card lives under **Items & services**.", result: "GST, round-off and amount in words are worked out for you." },
      { who: MGR, title: "Bill monthly retainers", how: "On **Invoices** press **Create retainer invoices**.", result: "One draft per retainer client. Clients already billed for the month are skipped." },
      { who: ALL, title: "Send and record payment", how: "Press **Print** and save as PDF. When money arrives, fill **Amount, Date, Mode, Reference** and press **Record payment**.", result: "Part payments show a balance. Reminders go by **Remind on WhatsApp** or **Email**." },
      { who: ALL, title: "Quotes and corrections", how: "Open a quotation and press **Convert to tax invoice**. On a finalised invoice use **Issue credit note** or **Cancel document**.", result: "Records stay intact. An invoice with payments cannot be edited." },
      { who: MGR, title: "Prepare GSTR-1 data", how: "On **Invoices**, in **GST sales register**, pick the month and download **Invoice-wise** or **HSN summary**.", result: "A CSV file downloads." },
    ],
  },
  {
    id: "registers",
    nav: "Notices and registers",
    title: "Notices, DSC, UDIN and the calendar",
    intro: "The dates that hurt when missed, kept next to the filings.",
    href: "/notices",
    open: "Open notices",
    stamp: "On record",
    steps: [
      { who: ALL, title: "Record a notice", how: "On **Notices** choose client and authority, enter the section, dates and demand, then **Add notice**. Upload the notice, reply and orders on its page.", result: "Overdue replies are flagged. Reply and hearing dates appear on the calendar." },
      { who: ALL, title: "Track digital signatures", how: "On **DSC tracker** add the holder, expiry date and who keeps the token. Press **Add DSC**.", result: "Filing status warns you when a certificate expires within 30 days." },
      { who: ALL, title: "Register a UDIN", how: "On **UDIN register**, or inside a task, enter the 18-character UDIN, document type, date and signer.", result: "You can search every signed report later. Repeated UDINs are refused." },
      { who: ALL, title: "Check the month ahead", how: "Open **Compliance → Calendar**. Press **My deadlines** to see only yours.", result: "Filings, notice dates and holidays on one month view." },
    ],
  },
  {
    id: "people",
    nav: "Leave and team",
    title: "Know who is in",
    intro: "Mark leave, absence, out-of-office or work from home, so work is not given to someone who is away.",
    href: "/availability",
    open: "Open availability",
    stamp: "Team planned",
    steps: [
      { who: ALL, title: "Mark your status", how: "On **Availability** choose **Status**, dates and **Leave type** if it is leave. Tick **Half day** for a single date. Press **Save**.", result: "Leave waits for approval. Out of office and work from home are recorded at once." },
      { who: MGR, title: "Approve requests", how: "Under **Pending approvals** press **Approve** or **Reject**.", result: "The person is notified and the team calendar updates." },
      { who: MGR, title: "Protect peak weeks", how: "Add dates under **Leave blackout periods** and press **Block**. Add **Holidays** below it.", result: "Staff cannot request leave in a blocked window." },
      { who: ALL, title: "Export for payroll", how: "In **Monthly summary** press **Excel (CSV)**.", result: "Leave, absence, WFH and days in office per person." },
    ],
  },
  {
    id: "projects",
    nav: "Projects",
    title: "Run one-off engagements",
    intro: "Audits, due diligence and other work that does not repeat each month gets a board of its own.",
    href: "/projects",
    open: "Open projects",
    stamp: "Engagement open",
    steps: [
      { who: ALL, title: "Create a project", how: "Enter a **Name** and a short **Key** (such as AUD), pick a client and lead, then **Create project**.", result: "Tasks are numbered AUD-1, AUD-2 and so on." },
      { who: ALL, title: "Work the board", how: "Press **Create issue** in the first column. Drag cards between columns.", result: "Open a card to comment, log time, add sub-tasks, link issues or watch it." },
      { who: ALL, title: "Plan sprints", how: "In **Backlog** press **Create sprint**, move issues in, then **Start sprint**. Later press **Complete sprint**.", result: "Unfinished issues move to the next sprint or back to the backlog." },
      { who: MGR, title: "Shape the workflow", how: "In the project’s **Settings** rename, reorder, add or delete statuses and set a limit per column.", result: "The board follows your process. Project reports show progress." },
    ],
  },
  {
    id: "reports",
    nav: "Reports",
    title: "See how the firm is doing",
    intro: "Check these before the next deadline week, not after it.",
    href: "/reports/workload",
    open: "Open staff workload",
    stamp: "Month closed",
    steps: [
      { who: ALL, title: "Balance the workload", how: "Open **Reports → Staff workload**.", result: "Open filings, project work and planned time off for each person." },
      { who: MGR, title: "Check profitability", how: "Open **Client profitability**. Set each member’s cost per hour on the **Team** page first.", result: "Fees billed against the cost of hours, client by client." },
      { who: MGR, title: "Audit who did what", how: "Open **Audit log**.", result: "Filings, approvals, invoices, payments and settings changes, newest first." },
    ],
  },
];

/** What a client contact sees: their own journey, with nothing about the firm's internal work. */
export const CLIENT_CHAPTERS: Chapter[] = [
  {
    id: "portal",
    nav: "Your portal",
    title: "Your client portal",
    intro: "One page for the documents your CA firm needs, the progress of your filings and your invoices.",
    href: "/portal",
    open: "Open the client portal",
    stamp: "Your portal",
    steps: [
      { who: CLIENT, title: "Sign in", how: "On the sign-in page choose **Are you a client?**, then enter the email and temporary password your CA firm gave you.", result: "A greeting with your name, the documents needed, filings coming up and any amount due." },
      { who: CLIENT, title: "Upload your documents", how: "Under **Documents we need from you**, choose a file next to each item and press **Upload**. PDF, image, Excel, CSV or ZIP, up to 4 MB.", result: "The item is marked received and your CA firm is notified straight away." },
      { who: CLIENT, title: "Check filings and invoices", how: "Read **Your filings** for progress, and open anything under **Invoices** to see it in full.", result: "A plain status for each filing, the ARN once it is filed, and any amount still due." },
    ],
  },
];

export const CLIENT_STUCK = [
  { says: "Email or password is incorrect.", fix: "Check the spelling. If it still fails, ask your CA firm to confirm your portal access." },
  { says: "Files up to 4 MB only.", fix: "Split the file into smaller parts, or send it to your CA firm directly." },
  { says: "Upload a PDF, image, Excel, CSV or ZIP file.", fix: "Save the document in one of these formats and upload it again." },
  { says: "This request is no longer open.", fix: "Refresh the page. The firm may have removed or already closed that request." },
];

export const MONTH_STOPS = [
  { day: "7", name: "TDS payment", note: "Challan 281, monthly" },
  { day: "11", name: "GSTR-1", note: "Outward supplies, monthly" },
  { day: "15", name: "Advance tax", note: "In Jun, Sep, Dec and Mar" },
  { day: "20", name: "GSTR-3B", note: "Summary return, monthly" },
  { day: "31", name: "TDS return", note: "24Q / 26Q, after the quarter" },
];

export const ROUTINE = [
  { when: "Every morning", who: "Everyone", items: ["Read the line under your greeting on the dashboard", "Clear the bell: reviews and send-backs", "Open My filings and work the overdue ones first"] },
  { when: "Every week", who: "Manager", items: ["Chase pending documents", "Approve leave requests", "Check staff workload before the next due date"] },
  { when: "Every month", who: "Manager", items: ["Generate the month’s tasks", "Bill filed work and create retainer invoices", "Download the GST sales register", "Review profitability and DSC expiries"] },
];

export const STUCK = [
  { says: "Assign a reviewer (in Details) before submitting for review.", fix: "Open the task, choose a Reviewer under Details and press Save details. Then submit again." },
  { says: "Checklist step(s) are not ticked yet.", fix: "Tick every step in the checklist. Remove a step that does not apply to this filing." },
  { says: "Client document(s) are still pending.", fix: "Tick each document you have received, or remove a request that is no longer needed." },
  { says: "Maker-checker: the preparer can’t approve their own work.", fix: "Ask the reviewer or another manager to approve it." },
  { says: "Add the ARN / acknowledgement number or upload the acknowledgement first.", fix: "Type the ARN next to the approve button, or upload the file under Filing proof." },
  { says: "No compliance tasks for this month.", fix: "Tick the applicable compliances on each client, then press Generate tasks." },
  { says: "This invoice has payments recorded. Remove them before editing.", fix: "Remove the payment, edit, then record it again. Or issue a credit note." },
  { says: "Leave is blocked on these dates.", fix: "The dates fall in a blackout period. Speak to a manager if it is urgent." },
];
