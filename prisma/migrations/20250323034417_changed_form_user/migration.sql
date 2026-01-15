/*
  Warnings:

  - You are about to drop the `FormPermission` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `FormPermissionGrant` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "FormPermission" DROP CONSTRAINT "FormPermission_formId_fkey";

-- DropForeignKey
ALTER TABLE "FormPermission" DROP CONSTRAINT "FormPermission_grantedById_fkey";

-- DropForeignKey
ALTER TABLE "FormPermission" DROP CONSTRAINT "FormPermission_userId_fkey";

-- DropForeignKey
ALTER TABLE "FormPermissionGrant" DROP CONSTRAINT "FormPermissionGrant_formId_fkey";

-- DropForeignKey
ALTER TABLE "FormPermissionGrant" DROP CONSTRAINT "FormPermissionGrant_grantedById_fkey";

-- DropForeignKey
ALTER TABLE "FormPermissionGrant" DROP CONSTRAINT "FormPermissionGrant_grantedToId_fkey";

-- DropTable
DROP TABLE "FormPermission";

-- DropTable
DROP TABLE "FormPermissionGrant";

-- CreateTable
CREATE TABLE "FormUser" (
    "id" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "permissions" JSONB NOT NULL,
    "grantedById" TEXT NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "settings" JSONB,

    CONSTRAINT "FormUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormUserModification" (
    "id" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "grantedById" TEXT NOT NULL,
    "grantedToId" TEXT NOT NULL,
    "permissions" JSONB NOT NULL,
    "action" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FormUserModification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FormUser_grantedById_idx" ON "FormUser"("grantedById");

-- CreateIndex
CREATE UNIQUE INDEX "FormUser_formId_userId_key" ON "FormUser"("formId", "userId");

-- CreateIndex
CREATE INDEX "FormUserModification_formId_idx" ON "FormUserModification"("formId");

-- CreateIndex
CREATE INDEX "FormUserModification_grantedById_idx" ON "FormUserModification"("grantedById");

-- CreateIndex
CREATE INDEX "FormUserModification_grantedToId_idx" ON "FormUserModification"("grantedToId");

-- AddForeignKey
ALTER TABLE "FormUser" ADD CONSTRAINT "FormUser_formId_fkey" FOREIGN KEY ("formId") REFERENCES "Form"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUser" ADD CONSTRAINT "FormUser_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUser" ADD CONSTRAINT "FormUser_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUserModification" ADD CONSTRAINT "FormUserModification_formId_fkey" FOREIGN KEY ("formId") REFERENCES "Form"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUserModification" ADD CONSTRAINT "FormUserModification_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormUserModification" ADD CONSTRAINT "FormUserModification_grantedToId_fkey" FOREIGN KEY ("grantedToId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
