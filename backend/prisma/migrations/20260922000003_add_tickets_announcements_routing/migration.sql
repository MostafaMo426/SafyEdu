-- Phase 6: Administrative Ticket Center & One-Way Announcements
-- Add departmentId to ticket_queues for curriculum-scoped routing
ALTER TABLE "ticket_queues" ADD COLUMN IF NOT EXISTS "departmentId" UUID;
ALTER TABLE "ticket_queues" DROP CONSTRAINT IF EXISTS "ticket_queues_departmentId_fkey";
ALTER TABLE "ticket_queues" ADD CONSTRAINT "ticket_queues_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "ticket_queues_tenantId_category_idx" ON "ticket_queues"("tenantId", "category");
CREATE INDEX IF NOT EXISTS "ticket_queues_departmentId_idx" ON "ticket_queues"("departmentId");

-- Add tenantId and studentId to tickets
ALTER TABLE "tickets" ADD COLUMN IF NOT EXISTS "tenantId" UUID NOT NULL;
ALTER TABLE "tickets" ADD COLUMN IF NOT EXISTS "studentId" UUID;

ALTER TABLE "tickets" DROP CONSTRAINT IF EXISTS "tickets_tenantId_fkey";
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tickets" DROP CONSTRAINT IF EXISTS "tickets_studentId_fkey";
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "student_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "tickets_tenantId_status_idx" ON "tickets"("tenantId", "status");
CREATE INDEX IF NOT EXISTS "tickets_raisedById_idx" ON "tickets"("raisedById");
CREATE INDEX IF NOT EXISTS "tickets_studentId_idx" ON "tickets"("studentId");

-- Add targetType, departmentId, and busRouteId to announcements
ALTER TABLE "announcements" ADD COLUMN IF NOT EXISTS "targetType" TEXT NOT NULL DEFAULT 'school_wide';
ALTER TABLE "announcements" ADD COLUMN IF NOT EXISTS "departmentId" UUID;
ALTER TABLE "announcements" ADD COLUMN IF NOT EXISTS "busRouteId" UUID;

ALTER TABLE "announcements" DROP CONSTRAINT IF EXISTS "announcements_departmentId_fkey";
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "announcements" DROP CONSTRAINT IF EXISTS "announcements_busRouteId_fkey";
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_busRouteId_fkey" FOREIGN KEY ("busRouteId") REFERENCES "bus_routes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "announcements_departmentId_idx" ON "announcements"("departmentId");
CREATE INDEX IF NOT EXISTS "announcements_busRouteId_idx" ON "announcements"("busRouteId");
