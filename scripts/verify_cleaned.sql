SELECT COUNT(*) as unconfirmed_rules FROM "RuleConfirmation" WHERE "isConfirmed" = false;
SELECT COUNT(*) as confirmed_rules FROM "RuleConfirmation" WHERE "isConfirmed" = true;
SELECT COUNT(*) as import_batches FROM "ImportBatch";
SELECT COUNT(*) as recon_batches FROM "ReconciliationBatch";
SELECT COUNT(*) as test_users FROM "User" WHERE email = 'director@sonalienterprises.in';
