-- AlterTable
ALTER TABLE "RuleConfirmation" ADD COLUMN     "confirmedByUserId" TEXT,
ADD COLUMN     "confirmedByUserName" TEXT,
ADD COLUMN     "confirmedByUserRole" TEXT,
ADD COLUMN     "proofFileName" TEXT,
ADD COLUMN     "proofFileUrl" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isStatutoryApprover" BOOLEAN NOT NULL DEFAULT false;
