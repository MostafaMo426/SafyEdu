/**
 * SafyEdu — Development Seed
 *
 * Creates a complete local dataset:
 *  - 1 tenant (school)
 *  - 1 user per SystemRole, all sharing the password below
 *  - Role + UserRole rows so JWTs carry the correct systemRole
 *  - Department → Stage → GradeLevel → AcademicYear → Classroom
 *  - Student/Teacher/Parent/Matron profiles + parent–student link
 *  - Wallet with balance for the student
 *  - Canteen category + items
 *
 * Idempotent: safe to run repeatedly (`npx prisma db seed`).
 * Passwords are hashed with argon2 — the same algorithm AuthService uses.
 */

import { PrismaClient, SystemRole, UserStatus, DepartmentType } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const SEED_PASSWORD = 'Password123!';

const TENANT = {
  nameAr: 'مدرسة سفي التعليمية',
  nameEn: 'Safy Demo School',
  slug: 'safy-demo-school',
  email: 'info@safyedu.local',
  moeCode: 'MOE-SEED-001',
};

const ROLE_USERS: Array<{
  systemRole: SystemRole;
  email: string;
  firstNameAr: string;
  lastNameAr: string;
  firstNameEn: string;
  lastNameEn: string;
  platformLevel?: boolean; // tenantId = null (SUPERADMIN only)
}> = [
  { systemRole: SystemRole.SUPERADMIN, email: 'superadmin@safyedu.local', firstNameAr: 'مدير', lastNameAr: 'المنصة', firstNameEn: 'Platform', lastNameEn: 'Admin', platformLevel: true },
  { systemRole: SystemRole.SCHOOL_ADMIN, email: 'admin@safyedu.local', firstNameAr: 'مدير', lastNameAr: 'المدرسة', firstNameEn: 'School', lastNameEn: 'Admin' },
  { systemRole: SystemRole.VICE_PRINCIPAL, email: 'viceprincipal@safyedu.local', firstNameAr: 'وكيل', lastNameAr: 'المدرسة', firstNameEn: 'Vice', lastNameEn: 'Principal' },
  { systemRole: SystemRole.HEAD_OF_DEPARTMENT, email: 'hod@safyedu.local', firstNameAr: 'رئيس', lastNameAr: 'القسم', firstNameEn: 'Head', lastNameEn: 'OfDept' },
  { systemRole: SystemRole.TEACHER, email: 'teacher@safyedu.local', firstNameAr: 'معلم', lastNameAr: 'الرياضيات', firstNameEn: 'Math', lastNameEn: 'Teacher' },
  { systemRole: SystemRole.STUDENT, email: 'student@safyedu.local', firstNameAr: 'طالب', lastNameAr: 'التجريبي', firstNameEn: 'Demo', lastNameEn: 'Student' },
  { systemRole: SystemRole.PARENT, email: 'parent@safyedu.local', firstNameAr: 'ولي', lastNameAr: 'الأمر', firstNameEn: 'Demo', lastNameEn: 'Parent' },
  { systemRole: SystemRole.BUS_MATRON, email: 'matron@safyedu.local', firstNameAr: 'مشرفة', lastNameAr: 'النقل', firstNameEn: 'Bus', lastNameEn: 'Matron' },
  { systemRole: SystemRole.CANTEEN_OPERATOR, email: 'canteen@safyedu.local', firstNameAr: 'موظف', lastNameAr: 'الكافتيريا', firstNameEn: 'Canteen', lastNameEn: 'Operator' },
  { systemRole: SystemRole.LIBRARIAN, email: 'librarian@safyedu.local', firstNameAr: 'أمين', lastNameAr: 'المكتبة', firstNameEn: 'School', lastNameEn: 'Librarian' },
  { systemRole: SystemRole.ACCOUNTANT, email: 'accountant@safyedu.local', firstNameAr: 'محاسب', lastNameAr: 'المدرسة', firstNameEn: 'School', lastNameEn: 'Accountant' },
  { systemRole: SystemRole.RECEPTIONIST, email: 'receptionist@safyedu.local', firstNameAr: 'موظف', lastNameAr: 'الاستقبال', firstNameEn: 'Front', lastNameEn: 'Desk' },
];

async function main() {
  console.log('🌱 Seeding SafyEdu database...');

  const passwordHash = await argon2.hash(SEED_PASSWORD);

  // ── 1. Tenant ──────────────────────────────────────────────
  const tenant = await prisma.tenant.upsert({
    where: { slug: TENANT.slug },
    update: {},
    create: TENANT,
  });
  console.log(`✔ Tenant: ${tenant.nameEn} (${tenant.id})`);

  // ── 2. Roles (one Role row per SystemRole) ─────────────────
  const roleIds = new Map<SystemRole, string>();
  for (const { systemRole } of ROLE_USERS) {
    const role = await prisma.role.upsert({
      where: { systemRole },
      update: {},
      create: {
        systemRole,
        name: systemRole,
        tenantId: systemRole === SystemRole.SUPERADMIN ? null : tenant.id,
        isSystem: true,
      },
    });
    roleIds.set(systemRole, role.id);
  }
  console.log(`✔ Roles: ${roleIds.size}`);

  // ── 3. Users + UserRole assignments ────────────────────────
  const userIds = new Map<SystemRole, string>();
  for (const u of ROLE_USERS) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { status: UserStatus.ACTIVE },
      create: {
        tenantId: u.platformLevel ? null : tenant.id,
        email: u.email,
        passwordHash,
        firstNameAr: u.firstNameAr,
        lastNameAr: u.lastNameAr,
        firstNameEn: u.firstNameEn,
        lastNameEn: u.lastNameEn,
        status: UserStatus.ACTIVE,
        emailVerifiedAt: new Date(),
      },
    });
    userIds.set(u.systemRole, user.id);

    // UserRole has a nullable departmentId inside a compound unique —
    // find-then-create keeps the seed idempotent without relying on
    // NULL semantics in unique indexes.
    const roleId = roleIds.get(u.systemRole)!;
    const existing = await prisma.userRole.findFirst({
      where: { userId: user.id, roleId, departmentId: null },
    });
    if (!existing) {
      await prisma.userRole.create({
        data: { userId: user.id, roleId, tenantId: tenant.id },
      });
    }
  }
  console.log(`✔ Users: ${userIds.size} (password: ${SEED_PASSWORD})`);

  // ── 4. Academic structure ──────────────────────────────────
  const department = await prisma.department.upsert({
    where: { tenantId_type: { tenantId: tenant.id, type: DepartmentType.NATIONAL } },
    update: {},
    create: {
      tenantId: tenant.id,
      type: DepartmentType.NATIONAL,
      nameAr: 'القسم الوطني',
      nameEn: 'National Department',
    },
  });

  const stage = await prisma.stage.upsert({
    where: { departmentId_order: { departmentId: department.id, order: 1 } },
    update: {},
    create: { departmentId: department.id, nameAr: 'المرحلة الابتدائية', nameEn: 'Primary', order: 1 },
  });

  const gradeLevel = await prisma.gradeLevel.upsert({
    where: { stageId_order: { stageId: stage.id, order: 1 } },
    update: {},
    create: { stageId: stage.id, nameAr: 'الصف الأول', nameEn: 'Grade 1', order: 1 },
  });

  const academicYear = await prisma.academicYear.upsert({
    where: { tenantId_label: { tenantId: tenant.id, label: '2025/2026' } },
    update: { isCurrent: true },
    create: {
      tenantId: tenant.id,
      label: '2025/2026',
      startDate: new Date('2025-09-01'),
      endDate: new Date('2026-06-30'),
      isCurrent: true,
    },
  });

  const classroom = await prisma.classroom.upsert({
    where: {
      gradeLevelId_academicYearId_section: {
        gradeLevelId: gradeLevel.id,
        academicYearId: academicYear.id,
        section: 'A',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      academicYearId: academicYear.id,
      gradeLevelId: gradeLevel.id,
      section: 'A',
      roomNumber: '101',
      capacity: 30,
      hometeacherId: userIds.get(SystemRole.TEACHER),
    },
  });
  console.log(`✔ Academic: ${department.nameEn} → ${stage.nameEn} → ${gradeLevel.nameEn} → ${classroom.section}`);

  // ── 5. Profiles ────────────────────────────────────────────
  const studentUserId = userIds.get(SystemRole.STUDENT)!;
  const teacherUserId = userIds.get(SystemRole.TEACHER)!;
  const parentUserId = userIds.get(SystemRole.PARENT)!;
  const matronUserId = userIds.get(SystemRole.BUS_MATRON)!;

  const studentProfile = await prisma.studentProfile.upsert({
    where: { userId: studentUserId },
    update: {},
    create: {
      userId: studentUserId,
      tenantId: tenant.id,
      studentCode: 'STU-0001',
      nfcCardUid: 'NFC-SEED-0001',
    },
  });

  const teacherProfile = await prisma.teacherProfile.upsert({
    where: { userId: teacherUserId },
    update: {},
    create: {
      userId: teacherUserId,
      tenantId: tenant.id,
      teacherCode: 'TCH-0001',
      qualifications: [],
      specialisations: ['Mathematics'],
    },
  });

  const parentProfile = await prisma.parentProfile.upsert({
    where: { userId: parentUserId },
    update: {},
    create: { userId: parentUserId, tenantId: tenant.id, occupation: 'Engineer' },
  });

  await prisma.busMatronProfile.upsert({
    where: { userId: matronUserId },
    update: {},
    create: { userId: matronUserId, tenantId: tenant.id, badgeNumber: 'MATRON-001' },
  });

  // Parent ↔ Student link (idempotent via compound unique)
  await prisma.parentStudentLink.upsert({
    where: {
      parentProfileId_studentProfileId: {
        parentProfileId: parentProfile.id,
        studentProfileId: studentProfile.id,
      },
    },
    update: {},
    create: {
      parentProfileId: parentProfile.id,
      studentProfileId: studentProfile.id,
      relationship: 'Father',
      isPrimary: true,
    },
  });
  console.log('✔ Profiles + parent-student link');

  // ── 6. Student enrollment ──────────────────────────────────
  const existingEnrollment = await prisma.enrollment.findFirst({
    where: {
      studentProfileId: studentProfile.id,
      academicYearId: academicYear.id,
      withdrawnAt: null,
    },
  });
  if (existingEnrollment) {
    await prisma.enrollment.update({
      where: { id: existingEnrollment.id },
      data: { withdrawnAt: null },
    });
  } else {
    await prisma.enrollment.create({
      data: {
        studentProfileId: studentProfile.id,
        classroomId: classroom.id,
        academicYearId: academicYear.id,
      },
    });
  }

  // ── 7. Wallet with balance ─────────────────────────────────
  await prisma.wallet.upsert({
    where: { userId: studentUserId },
    update: {},
    create: {
      userId: studentUserId,
      tenantId: tenant.id,
      balance: 500,
      dailyLimit: 50,
    },
  });
  console.log('✔ Wallet: student balance = 500 EGP, daily limit = 50 EGP');

  // ── 8. Canteen category + items ────────────────────────────
  const foodCategory = await prisma.canteenCategory.upsert({
    where: { id: '00000000-0000-0000-0000-0000000000c1' },
    update: {},
    create: { id: '00000000-0000-0000-0000-0000000000c1', tenantId: tenant.id, nameAr: 'وجبات', nameEn: 'Meals', icon: '🍽️' },
  });
  const drinksCategory = await prisma.canteenCategory.upsert({
    where: { id: '00000000-0000-0000-0000-0000000000c2' },
    update: {},
    create: { id: '00000000-0000-0000-0000-0000000000c2', tenantId: tenant.id, nameAr: 'مشروبات', nameEn: 'Drinks', icon: '🥤' },
  });

  const canteenItems = [
    { nameAr: 'ساندويتش جبنة', nameEn: 'Cheese Sandwich', price: 25, categoryId: foodCategory.id, allergens: ['Gluten', 'Dairy'] },
    { nameAr: 'سلطة خضراء', nameEn: 'Green Salad', price: 20, categoryId: foodCategory.id, allergens: [] },
    { nameAr: 'عصير برتقال', nameEn: 'Orange Juice', price: 15, categoryId: drinksCategory.id, allergens: [] },
    { nameAr: 'ماء معدني', nameEn: 'Mineral Water', price: 5, categoryId: drinksCategory.id, allergens: [] },
  ];

  for (const [i, item] of canteenItems.entries()) {
    const id = `00000000-0000-0000-0000-0000000001${String(i).padStart(2, '0')}`;
    await prisma.canteenItem.upsert({
      where: { id },
      update: {},
      create: { id, tenantId: tenant.id, ...item },
    });
  }
  console.log(`✔ Canteen: 2 categories, ${canteenItems.length} items`);

  console.log('\n✅ Seed complete. Login credentials (password for ALL):', SEED_PASSWORD);
  for (const u of ROLE_USERS) {
    console.log(`   ${u.systemRole.padEnd(18)} ${u.email}`);
  }
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
