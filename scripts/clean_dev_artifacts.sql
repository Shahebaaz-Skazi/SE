-- 1. Reset all statutory and company rules to unconfirmed state with no fake sign-offs
UPDATE "RuleConfirmation"
SET "isConfirmed" = false,
    "confirmedByName" = NULL,
    "confirmedByLicense" = NULL,
    "confirmedAt" = NULL,
    "notes" = NULL;

-- 2. Remove fake import batches created during tests
DELETE FROM "ImportBatch";

-- 3. Remove fake reconciliation batches created during tests
DELETE FROM "ReconciliationBatch";

-- 4. Remove test users created during test runs
DELETE FROM "User" WHERE email = 'director@sonalienterprises.in' OR email LIKE 'test_%' OR id LIKE 'usr-owner-179%';

-- 5. Clean up any test company profile overrides from first-run test
DELETE FROM "SystemSetting" WHERE key IN ('COMPANY_NAME', 'COMPANY_GSTIN', 'COMPANY_ADDRESS', 'COMPANY_BANK_NAME', 'COMPANY_ACCOUNT_NO', 'COMPANY_IFSC', 'COMPANY_LOGO', 'IS_PRODUCTION');
