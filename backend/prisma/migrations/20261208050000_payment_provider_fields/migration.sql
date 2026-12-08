-- AlterTable
ALTER TABLE "wallet_transactions" ADD COLUMN "providerOrderId" TEXT,
ADD COLUMN "providerTransactionId" TEXT,
ADD COLUMN "amountCents" INTEGER,
ADD COLUMN "providerStatus" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "wallet_transactions_providerTransactionId_key" ON "wallet_transactions"("providerTransactionId");
