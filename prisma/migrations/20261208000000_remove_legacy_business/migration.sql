BEGIN;

-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_businessId_fkey";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "businessId";

-- DropTable
DROP TABLE "Business";

COMMIT;
