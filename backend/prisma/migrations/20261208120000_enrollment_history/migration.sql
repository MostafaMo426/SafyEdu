-- AlterTable: allow closed-enrollment history (transfers keep old rows)
ALTER TABLE "enrollments" ADD COLUMN "closeReason" TEXT;

-- DropIndex: one enrollment per student per year is no longer unique —
-- closed rows are history; the service enforces a single ACTIVE row.
DROP INDEX "enrollments_studentProfileId_academicYearId_key";

-- CreateIndex
CREATE INDEX "enrollments_studentProfileId_academicYearId_idx" ON "enrollments"("studentProfileId", "academicYearId");
