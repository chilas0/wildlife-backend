BEGIN;

-- DropForeignKey
ALTER TABLE "Photo" DROP CONSTRAINT "Photo_eventId_fkey";

-- DropTable
DROP TABLE "Event";

-- DropTable
DROP TABLE "Photo";

-- DropEnum
DROP TYPE "EventAccess";

COMMIT;
