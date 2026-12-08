-- AlterTable
ALTER TABLE "wallets" ADD COLUMN "dailySpent" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN "dailySpentDate" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "canteen_transactions" ADD COLUMN "idempotencyKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "canteen_transactions_tenantId_idempotencyKey_key" ON "canteen_transactions"("tenantId", "idempotencyKey");
