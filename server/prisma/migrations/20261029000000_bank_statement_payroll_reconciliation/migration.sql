-- Persist bank-statement evidence, transaction matching, and payroll payment artifacts.
CREATE TABLE "BankStatementImport" (
    "id" TEXT NOT NULL,
    "payrollRunId" TEXT,
    "month" TEXT NOT NULL,
    "sourceFileUrl" TEXT NOT NULL,
    "sourceFileName" TEXT NOT NULL,
    "sourceHash" TEXT NOT NULL,
    "extractionProvider" TEXT NOT NULL,
    "extractionStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "extractedTransactions" JSONB,
    "uploadedByUserId" TEXT,
    "uploadedByUserName" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "BankStatementImport_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BankPaymentMatch" (
    "id" TEXT NOT NULL,
    "statementImportId" TEXT NOT NULL,
    "payrollLineId" TEXT,
    "workerId" TEXT,
    "workerName" TEXT,
    "transactionDate" TIMESTAMP(3),
    "transactionReference" TEXT,
    "narration" TEXT,
    "paidAmount" INTEGER NOT NULL,
    "expectedAmount" INTEGER,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'REVIEW_REQUIRED',
    "proofFileUrl" TEXT,
    "payslipFileUrl" TEXT,
    "whatsappStatus" TEXT NOT NULL DEFAULT 'NOT_QUEUED',
    "whatsappMessageId" TEXT,
    "whatsappError" TEXT,
    "appliedAt" TIMESTAMP(3),
    "appliedByUserId" TEXT,
    "appliedByUserName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "BankPaymentMatch_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BankStatementImport_month_sourceHash_key" ON "BankStatementImport"("month", "sourceHash");
CREATE INDEX "BankPaymentMatch_statementImportId_idx" ON "BankPaymentMatch"("statementImportId");
CREATE INDEX "BankPaymentMatch_payrollLineId_idx" ON "BankPaymentMatch"("payrollLineId");

ALTER TABLE "BankStatementImport" ADD CONSTRAINT "BankStatementImport_payrollRunId_fkey"
  FOREIGN KEY ("payrollRunId") REFERENCES "PayrollRun"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "BankPaymentMatch" ADD CONSTRAINT "BankPaymentMatch_statementImportId_fkey"
  FOREIGN KEY ("statementImportId") REFERENCES "BankStatementImport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BankPaymentMatch" ADD CONSTRAINT "BankPaymentMatch_payrollLineId_fkey"
  FOREIGN KEY ("payrollLineId") REFERENCES "PayrollLine"("id") ON DELETE SET NULL ON UPDATE CASCADE;
