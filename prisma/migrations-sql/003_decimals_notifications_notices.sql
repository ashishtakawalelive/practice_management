-- AlterTable
ALTER TABLE "Attachment" ADD COLUMN     "category" TEXT,
ADD COLUMN     "clientId" TEXT,
ADD COLUMN     "expiresOn" TIMESTAMP(3),
ADD COLUMN     "noticeId" TEXT;

-- AlterTable
ALTER TABLE "Client" ALTER COLUMN "retainerFee" SET DATA TYPE DECIMAL(14,2);

-- AlterTable
ALTER TABLE "ClientCompliance" ALTER COLUMN "fee" SET DATA TYPE DECIMAL(14,2);

-- AlterTable
ALTER TABLE "ComplianceTask" ALTER COLUMN "fee" SET DATA TYPE DECIMAL(14,2);

-- AlterTable
ALTER TABLE "ComplianceType" ADD COLUMN     "checklist" TEXT,
ALTER COLUMN "defaultFee" SET DATA TYPE DECIMAL(14,2);

-- AlterTable
ALTER TABLE "Invoice" ALTER COLUMN "subtotal" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "cgst" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "sgst" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "igst" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "roundOff" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "total" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "amountPaid" SET DATA TYPE DECIMAL(14,2);

-- AlterTable
ALTER TABLE "InvoiceLine" ALTER COLUMN "rate" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "taxable" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "cgst" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "sgst" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "igst" SET DATA TYPE DECIMAL(14,2),
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(14,2);

-- AlterTable
ALTER TABLE "Item" ALTER COLUMN "rate" SET DATA TYPE DECIMAL(14,2);

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "annualLeaveDays" INTEGER NOT NULL DEFAULT 18;

-- AlterTable
ALTER TABLE "Payment" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(14,2);

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "costPerHour" SET DATA TYPE DECIMAL(14,2);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "href" TEXT,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notice" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "authority" TEXT NOT NULL,
    "noticeType" TEXT NOT NULL,
    "reference" TEXT,
    "period" TEXT,
    "issueDate" TIMESTAMP(3) NOT NULL,
    "responseDue" TIMESTAMP(3),
    "hearingDate" TIMESTAMP(3),
    "amountDemanded" DECIMAL(14,2),
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "assigneeId" TEXT,
    "repliedOn" TIMESTAMP(3),
    "outcome" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Notice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskChecklistItem" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "doneAt" TIMESTAMP(3),
    "doneById" TEXT,

    CONSTRAINT "TaskChecklistItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE INDEX "Notice_orgId_status_idx" ON "Notice"("orgId", "status");

-- CreateIndex
CREATE INDEX "Notice_clientId_idx" ON "Notice"("clientId");

-- CreateIndex
CREATE INDEX "TaskChecklistItem_taskId_idx" ON "TaskChecklistItem"("taskId");

-- CreateIndex
CREATE INDEX "Attachment_noticeId_idx" ON "Attachment"("noticeId");

-- CreateIndex
CREATE INDEX "Attachment_clientId_idx" ON "Attachment"("clientId");

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_noticeId_fkey" FOREIGN KEY ("noticeId") REFERENCES "Notice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notice" ADD CONSTRAINT "Notice_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notice" ADD CONSTRAINT "Notice_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notice" ADD CONSTRAINT "Notice_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskChecklistItem" ADD CONSTRAINT "TaskChecklistItem_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "ComplianceTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskChecklistItem" ADD CONSTRAINT "TaskChecklistItem_doneById_fkey" FOREIGN KEY ("doneById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Notification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Notice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TaskChecklistItem" ENABLE ROW LEVEL SECURITY;
