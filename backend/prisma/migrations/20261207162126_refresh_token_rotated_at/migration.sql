-- AlterTable
ALTER TABLE "library_documents" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "refresh_tokens" ADD COLUMN     "rotatedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "videos" ALTER COLUMN "updatedAt" DROP DEFAULT;
