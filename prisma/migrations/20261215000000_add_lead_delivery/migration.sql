-- AlterTable
ALTER TABLE "Enquiry" ADD COLUMN     "notifiedAt" TIMESTAMP(3),
ADD COLUMN     "notifyError" TEXT,
ADD COLUMN     "notifyStatus" TEXT NOT NULL DEFAULT 'pending';

-- CreateTable
CREATE TABLE "CuratedRequest" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "message" TEXT NOT NULL,
    "notifyStatus" TEXT NOT NULL DEFAULT 'pending',
    "notifyError" TEXT,
    "notifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CuratedRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CuratedRequest_notifyStatus_createdAt_idx" ON "CuratedRequest"("notifyStatus", "createdAt");

