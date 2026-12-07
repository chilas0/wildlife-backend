/*
  Warnings:

  - You are about to drop the column `refreshToken` on the `AuthSession` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[refreshTokenHash]` on the table `AuthSession` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `refreshTokenHash` to the `AuthSession` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "AuthSession_refreshToken_key";

-- AlterTable
ALTER TABLE "AuthSession" DROP COLUMN "refreshToken",
ADD COLUMN     "refreshTokenHash" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "AuthSession_refreshTokenHash_key" ON "AuthSession"("refreshTokenHash");
