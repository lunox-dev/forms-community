/*
  Warnings:

  - You are about to drop the column `customDomainId` on the `Form` table. All the data in the column will be lost.
  - You are about to drop the column `urlSlug` on the `Form` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[formUrlId]` on the table `Form` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "Form" DROP CONSTRAINT "Form_customDomainId_fkey";

-- DropIndex
DROP INDEX "Form_customDomainId_urlSlug_key";

-- AlterTable
ALTER TABLE "Domain" ALTER COLUMN "userId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Form" DROP COLUMN "customDomainId",
DROP COLUMN "urlSlug",
ADD COLUMN     "formUrlId" TEXT;

-- CreateTable
CREATE TABLE "FormUrl" (
    "id" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FormUrl_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FormUrl_domainId_slug_key" ON "FormUrl"("domainId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Form_formUrlId_key" ON "Form"("formUrlId");

-- AddForeignKey
ALTER TABLE "Form" ADD CONSTRAINT "Form_formUrlId_fkey" FOREIGN KEY ("formUrlId") REFERENCES "FormUrl"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUrl" ADD CONSTRAINT "FormUrl_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;
