-- AlterTable
ALTER TABLE "classrooms" ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "canteen_items" ADD COLUMN "stockCount" INTEGER;

-- One active enrollment per student per academic year, enforced at the
-- database level. Historical (withdrawn) rows are exempt so section
-- transfers keep their audit trail. Prisma cannot express partial unique
-- indexes in schema.prisma — this is raw SQL by design.
CREATE UNIQUE INDEX "enrollments_one_active_per_student_year"
  ON "enrollments" ("studentProfileId", "academicYearId")
  WHERE "withdrawnAt" IS NULL;
