/**
 * DB-level regression test for the partial unique index
 * `enrollments_one_active_per_student_year`
 * (studentProfileId, academicYearId) WHERE withdrawnAt IS NULL.
 *
 * Runs only when RUN_DB_SPECS=1 and DATABASE_URL is set — it needs a real
 * Postgres. Skipped in the normal unit suite.
 */
import { PrismaClient } from '@prisma/client';

const RUN = process.env.RUN_DB_SPECS === '1' && !!process.env.DATABASE_URL;
const describeDb = RUN ? describe : describe.skip;

describeDb('Enrollment one-active constraint (real DB)', () => {
  const prisma = new PrismaClient();
  const suffix = Date.now().toString(36);
  let tenantId: string;
  let academicYearId: string;
  let classroomId: string;
  let studentProfileId: string;
  let userId: string;

  beforeAll(async () => {
    // Anchor on an existing academic year so tenantId always matches.
    const year = await prisma.academicYear.findFirstOrThrow();
    academicYearId = year.id;
    tenantId = year.tenantId;
    // Reuse an existing grade level under this tenant for the classroom FK chain.
    const gradeLevel = await prisma.gradeLevel.findFirstOrThrow({
      where: { stage: { department: { tenantId } } },
    });
    const classroom = await prisma.classroom.create({
      data: {
        tenantId,
        academicYearId,
        gradeLevelId: gradeLevel.id,
        section: `T${suffix}`,
      },
    });
    classroomId = classroom.id;
    const user = await prisma.user.create({
      data: {
        tenantId,
        email: `dbtest-${suffix}@safyedu.local`,
        passwordHash: 'x',
        firstNameAr: 'اختبار',
        lastNameAr: 'قاعدة',
        status: 'ACTIVE',
      },
    });
    userId = user.id;
    const profile = await prisma.studentProfile.create({
      data: {
        userId,
        tenantId,
        studentCode: `DBT-${suffix}`,
      },
    });
    studentProfileId = profile.id;
  });

  afterAll(async () => {
    // Guard every delete: if beforeAll failed partway, an undefined id
    // would make deleteMany({id: undefined}) match ALL rows.
    if (studentProfileId) {
      await prisma.enrollment.deleteMany({ where: { studentProfileId } });
      await prisma.studentProfile.deleteMany({ where: { id: studentProfileId } });
    }
    if (userId) await prisma.user.deleteMany({ where: { id: userId } });
    if (classroomId) await prisma.classroom.deleteMany({ where: { id: classroomId } });
    await prisma.$disconnect();
  });

  it('rejects a second active enrollment at the database level', async () => {
    await prisma.enrollment.create({
      data: { studentProfileId, classroomId, academicYearId },
    });

    await expect(
      prisma.enrollment.create({
        data: { studentProfileId, classroomId, academicYearId },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('allows a new active row once the old one is withdrawn', async () => {
    await prisma.enrollment.updateMany({
      where: { studentProfileId, academicYearId },
      data: { withdrawnAt: new Date(), closeReason: 'test' },
    });
    const second = await prisma.enrollment.create({
      data: { studentProfileId, classroomId, academicYearId },
    });
    expect(second.withdrawnAt).toBeNull();
  });
});
