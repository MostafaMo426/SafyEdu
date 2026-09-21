import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { TicketService } from '../src/communication/services/ticket.service';
import { MessageService } from '../src/communication/services/message.service';
import { AnnouncementService } from '../src/communication/services/announcement.service';
import {
  DepartmentType,
  SystemRole,
  UserStatus,
} from '@prisma/client';
import * as assert from 'assert';
import { ForbiddenException, BadRequestException } from '@nestjs/common';
import Redis from 'ioredis';

async function runPhase6Tests() {
  console.log('══════════════════════════════════════════════════════');
  console.log('  SafyEdu Phase 6 — Communication & Tickets Test Suite');
  console.log('══════════════════════════════════════════════════════\n');

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
    { logger: ['error', 'warn'] },
  );
  await app.init();

  const prisma = app.get(PrismaService);
  const redisService = app.get(RedisService);
  const ticketService = app.get(TicketService);
  const messageService = app.get(MessageService);
  const announcementService = app.get(AnnouncementService);

  const testSuffix = Date.now().toString().slice(-6);
  let passedCount = 0;
  let totalCount = 0;

  function testPass(desc: string) {
    totalCount++;
    passedCount++;
    console.log(`  ✅ PASS — ${desc}`);
  }

  function testFail(desc: string, err: any) {
    totalCount++;
    console.error(`  ❌ FAIL — ${desc}`);
    console.error(`     Error: ${err.message || err}`);
  }

  try {
    // ──────────────────────────────────────────────────────────
    // 0. Seed Test Fixtures (Tenant, Departments, Classrooms, Users)
    // ──────────────────────────────────────────────────────────
    console.log('📦 0. Setting up test fixtures (Tenant, Departments, Classrooms, Users)...');

    const tenant = await prisma.tenant.create({
      data: {
        nameAr: `أكاديمية التواصل الحديثة ${testSuffix}`,
        nameEn: `Modern Comms Academy ${testSuffix}`,
        slug: `comms-academy-${testSuffix}`,
      },
    });

    // 1. Departments: IGCSE & National
    const igcseDept = await prisma.department.create({
      data: {
        tenantId: tenant.id,
        type: DepartmentType.IGCSE,
        nameAr: 'القسم البريطاني الدولي',
        nameEn: 'British IGCSE Section',
        gradingScale: { A_star: 90, A: 80, B: 70, C: 60, U: 0 },
      },
    });

    const nationalDept = await prisma.department.create({
      data: {
        tenantId: tenant.id,
        type: DepartmentType.NATIONAL,
        nameAr: 'القسم الوطني للغات',
        nameEn: 'National Languages Section',
        gradingScale: { Excellent: 85, VeryGood: 75, Good: 65, Pass: 50 },
      },
    });

    // 2. Academic structure for enrollment
    const academicYear = await prisma.academicYear.create({
      data: {
        tenantId: tenant.id,
        label: `2025/2026-${testSuffix}`,
        startDate: new Date('2025-09-01'),
        endDate: new Date('2026-06-30'),
        isCurrent: true,
      },
    });

    const igcseStage = await prisma.stage.create({
      data: {
        departmentId: igcseDept.id,
        nameAr: 'المرحلة الثانوية البريطانية',
        nameEn: 'IGCSE Secondary Stage',
        order: 1,
      },
    });
    const igcseGrade = await prisma.gradeLevel.create({
      data: {
        stageId: igcseStage.id,
        nameAr: 'الصف العاشر كامبريدج',
        nameEn: 'Year 10 Cambridge',
        order: 1,
      },
    });
    const igcseClassroom = await prisma.classroom.create({
      data: {
        tenantId: tenant.id,
        academicYearId: academicYear.id,
        gradeLevelId: igcseGrade.id,
        section: 'A',
      },
    });

    const natStage = await prisma.stage.create({
      data: {
        departmentId: nationalDept.id,
        nameAr: 'المرحلة الثانوية العامة',
        nameEn: 'National Secondary Stage',
        order: 1,
      },
    });
    const natGrade = await prisma.gradeLevel.create({
      data: {
        stageId: natStage.id,
        nameAr: 'الصف الأول الثانوي',
        nameEn: 'Grade 10 National',
        order: 1,
      },
    });
    const natClassroom = await prisma.classroom.create({
      data: {
        tenantId: tenant.id,
        academicYearId: academicYear.id,
        gradeLevelId: natGrade.id,
        section: 'A',
      },
    });

    // 3. Bus Route
    const busRoute = await prisma.busRoute.create({
      data: {
        tenantId: tenant.id,
        name: `Bus 4 - New Cairo Route ${testSuffix}`,
        vehiclePlate: `ق هـ د ${testSuffix.slice(-4)}`,
        capacity: 35,
      },
    });

    // 4. Users & Roles
    // A. School Admin
    const adminUser = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: `admin.${testSuffix}@comms.local`,
        passwordHash: 'dummy_hash',
        firstNameAr: 'محمود',
        lastNameAr: 'السيد',
        firstNameEn: 'Mahmoud',
        lastNameEn: 'El-Sayed',
        status: UserStatus.ACTIVE,
      },
    });
    const getRole = async (systemRole: SystemRole, name: string) => {
      const found = await prisma.role.findUnique({ where: { systemRole } });
      if (found) return found;
      return prisma.role.create({
        data: {
          name,
          systemRole,
          isSystem: true,
        },
      });
    };

    const adminRole = await getRole(SystemRole.SCHOOL_ADMIN, 'School Admin');
    await prisma.userRole.create({
      data: {
        userId: adminUser.id,
        roleId: adminRole.id,
        tenantId: tenant.id,
      },
    });

    // B. IGCSE HOD (Head of Department)
    const igcseHodUser = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: `hod.igcse.${testSuffix}@comms.local`,
        passwordHash: 'dummy_hash',
        firstNameAr: 'طارق',
        lastNameAr: 'المنشاوي',
        firstNameEn: 'Tarek',
        lastNameEn: 'El-Menshawy',
        status: UserStatus.ACTIVE,
      },
    });
    const hodRole = await getRole(SystemRole.HEAD_OF_DEPARTMENT, 'Head of Department');
    await prisma.userRole.create({
      data: {
        userId: igcseHodUser.id,
        roleId: hodRole.id,
        tenantId: tenant.id,
        departmentId: igcseDept.id,
      },
    });

    // C. Parent User 1
    const parentUser = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: `parent1.${testSuffix}@comms.local`,
        passwordHash: 'dummy_hash',
        firstNameAr: 'هشام',
        lastNameAr: 'بركات',
        firstNameEn: 'Hesham',
        lastNameEn: 'Barakat',
        status: UserStatus.ACTIVE,
      },
    });
    const parentRole = await getRole(SystemRole.PARENT, 'Parent');
    await prisma.userRole.create({
      data: {
        userId: parentUser.id,
        roleId: parentRole.id,
        tenantId: tenant.id,
      },
    });

    // D. Parent User 2 (Unauthorized stranger)
    const strangerParent = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: `stranger.${testSuffix}@comms.local`,
        passwordHash: 'dummy_hash',
        firstNameAr: 'ياسر',
        lastNameAr: 'جلال',
        status: UserStatus.ACTIVE,
      },
    });
    await prisma.userRole.create({
      data: {
        userId: strangerParent.id,
        roleId: parentRole.id,
        tenantId: tenant.id,
      },
    });

    // E. IGCSE Student Profile & Enrollment
    const igcseStudentUser = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: `igcse.student.${testSuffix}@comms.local`,
        passwordHash: 'dummy_hash',
        firstNameAr: 'عمر',
        lastNameAr: 'بركات',
        firstNameEn: 'Omar',
        lastNameEn: 'Barakat',
        status: UserStatus.ACTIVE,
      },
    });
    const igcseStudentProfile = await prisma.studentProfile.create({
      data: {
        userId: igcseStudentUser.id,
        tenantId: tenant.id,
        studentCode: `IGCSE-${testSuffix}`,
      },
    });
    await prisma.enrollment.create({
      data: {
        studentProfileId: igcseStudentProfile.id,
        classroomId: igcseClassroom.id,
        academicYearId: academicYear.id,
      },
    });

    // F. National Student Profile & Enrollment
    const natStudentUser = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: `nat.student.${testSuffix}@comms.local`,
        passwordHash: 'dummy_hash',
        firstNameAr: 'سلمى',
        lastNameAr: 'بركات',
        firstNameEn: 'Salma',
        lastNameEn: 'Barakat',
        status: UserStatus.ACTIVE,
      },
    });
    const natStudentProfile = await prisma.studentProfile.create({
      data: {
        userId: natStudentUser.id,
        tenantId: tenant.id,
        studentCode: `NAT-${testSuffix}`,
      },
    });
    await prisma.enrollment.create({
      data: {
        studentProfileId: natStudentProfile.id,
        classroomId: natClassroom.id,
        academicYearId: academicYear.id,
      },
    });

    console.log('   Test fixtures seeded successfully.\n');

    // ──────────────────────────────────────────────────────────
    // SUITE 1: Ticket Routing & Management (Task 6.1)
    // ──────────────────────────────────────────────────────────
    console.log('🎫 Suite 1: Ticket Routing & Management (Task 6.1)');

    // Test 1: ACADEMIC ticket for IGCSE student routes to IGCSE queue
    let igcseTicket: any;
    try {
      igcseTicket = await ticketService.createTicket(
        parentUser.id,
        tenant.id,
        {
          subject: 'Cambridge IGCSE Physics Paper 2 discrepancy',
          description: 'Omar was marked absent for Paper 2 but attended the exam hall.',
          category: 'ACADEMIC',
          studentId: igcseStudentProfile.id,
          priority: 'HIGH',
        },
      );

      assert.ok(igcseTicket.id, 'Ticket must have an ID');
      assert.strictEqual(igcseTicket.status, 'OPEN', 'Initial status must be OPEN');
      assert.strictEqual(igcseTicket.queue.category, 'ACADEMIC');
      assert.strictEqual(
        igcseTicket.queue.departmentId,
        igcseDept.id,
        'ACADEMIC ticket for IGCSE student MUST route to IGCSE department queue',
      );
      testPass(
        'Parent ACADEMIC ticket for IGCSE student automatically routes to IGCSE queue',
      );
    } catch (err) {
      testFail('ACADEMIC ticket routing for IGCSE student', err);
    }

    // Test 2: ACADEMIC ticket for National student routes to National queue
    try {
      const natTicket = await ticketService.createTicket(
        parentUser.id,
        tenant.id,
        {
          subject: 'طلب مراجعة درجات اللغة العربية',
          description: 'برجاء إعادة تصحيح ورقة امتحان منتصف الفصل لمادة اللغة العربية',
          category: 'ACADEMIC',
          studentId: natStudentProfile.id,
          priority: 'NORMAL',
        },
      );

      assert.ok(natTicket.id);
      assert.strictEqual(natTicket.queue.category, 'ACADEMIC');
      assert.strictEqual(
        natTicket.queue.departmentId,
        nationalDept.id,
        'ACADEMIC ticket for National student MUST route to National department queue',
      );
      testPass(
        'Parent ACADEMIC ticket for National student automatically routes to National queue',
      );
    } catch (err) {
      testFail('ACADEMIC ticket routing for National student', err);
    }

    // Test 3: TRANSPORT ticket routes to general Transport queue (not department scoped)
    let transportTicket: any;
    try {
      transportTicket = await ticketService.createTicket(
        parentUser.id,
        tenant.id,
        {
          subject: 'Bus 4 late arrival',
          description: 'Bus 4 is arriving 30 minutes later than the timetable stop schedule.',
          category: 'TRANSPORT',
          priority: 'NORMAL',
        },
      );

      assert.ok(transportTicket.id);
      assert.strictEqual(transportTicket.queue.category, 'TRANSPORT');
      assert.strictEqual(
        transportTicket.queue.departmentId,
        null,
        'Transport ticket queue must not be tied to a curriculum department',
      );
      testPass('Parent TRANSPORT ticket correctly routes to school-wide transport queue');
    } catch (err) {
      testFail('TRANSPORT ticket routing', err);
    }

    // Test 4: Staff queue query with department scoping
    try {
      // IGCSE HOD fetches tickets in their queue
      const hodTickets = await ticketService.getQueueTickets(
        {
          id: igcseHodUser.id,
          roles: [SystemRole.HEAD_OF_DEPARTMENT],
          tenantId: tenant.id,
        },
        tenant.id,
      );

      const hasIgcse = hodTickets.some((t) => t.id === igcseTicket.id);
      const hasNational = hodTickets.some(
        (t) => t.queue.departmentId === nationalDept.id,
      );

      assert.ok(hasIgcse, 'HOD must see the IGCSE ticket');
      assert.ok(
        !hasNational,
        'IGCSE HOD must NOT see tickets from the National department queue',
      );
      testPass(
        'Department HOD retrieves tickets scoped strictly to their curriculum department',
      );
    } catch (err) {
      testFail('Department HOD queue filtering', err);
    }

    // ──────────────────────────────────────────────────────────
    // SUITE 2: Threaded Messaging & Automatic Status Transitions (Task 6.2)
    // ──────────────────────────────────────────────────────────
    console.log('\n💬 Suite 2: Threaded Messaging & Automatic Status Transitions (Task 6.2)');

    // Test 5: Admin replies to ticket -> status automatically becomes WAITING_ON_PARENT
    try {
      const adminReply = await messageService.addReply(
        igcseTicket.id,
        {
          id: adminUser.id,
          roles: [SystemRole.SCHOOL_ADMIN],
          tenantId: tenant.id,
        },
        tenant.id,
        {
          body: 'We checked the Cambridge exam attendance sheet. Please provide the candidate number.',
        },
      );

      assert.ok(adminReply.message.id);
      assert.strictEqual(
        adminReply.ticket.status,
        'WAITING_ON_PARENT',
        'Ticket status MUST transition to WAITING_ON_PARENT when admin replies',
      );
      testPass(
        'Admin reply automatically transitions ticket status from OPEN to WAITING_ON_PARENT',
      );
    } catch (err) {
      testFail('Admin reply state transition', err);
    }

    // Test 6: Parent replies back -> status automatically returns to OPEN
    try {
      const parentReply = await messageService.addReply(
        igcseTicket.id,
        {
          id: parentUser.id,
          roles: [SystemRole.PARENT],
          tenantId: tenant.id,
        },
        tenant.id,
        {
          body: 'The candidate number is EG042-9981. Thank you for checking.',
        },
      );

      assert.ok(parentReply.message.id);
      assert.strictEqual(
        parentReply.ticket.status,
        'OPEN',
        'Ticket status MUST transition back to OPEN when parent replies',
      );
      testPass(
        'Parent reply automatically transitions ticket status back to OPEN for staff action',
      );
    } catch (err) {
      testFail('Parent reply state transition', err);
    }

    // Test 7: Unauthorized stranger parent attempting to reply is rejected (403)
    try {
      await messageService.addReply(
        igcseTicket.id,
        {
          id: strangerParent.id,
          roles: [SystemRole.PARENT],
          tenantId: tenant.id,
        },
        tenant.id,
        {
          body: 'Attempting to inject reply into another parent ticket',
        },
      );
      testFail('Stranger parent reply security check', new Error('Expected 403 Forbidden'));
    } catch (err) {
      assert.ok(
        err instanceof ForbiddenException,
        'Must throw ForbiddenException for non-owner parent',
      );
      testPass(
        'Unauthorized parent attempting to reply to another parent’s ticket is rejected (403 Forbidden)',
      );
    }

    // Test 8: Admin resolves ticket -> status becomes RESOLVED with timestamp
    try {
      const resolved = await ticketService.resolveTicket(
        igcseTicket.id,
        {
          id: adminUser.id,
          roles: [SystemRole.SCHOOL_ADMIN],
          tenantId: tenant.id,
        },
        tenant.id,
        'Cambridge exam centre verified attendance and posted revised score.',
      );

      assert.strictEqual(resolved.status, 'RESOLVED');
      assert.ok(resolved.resolvedAt instanceof Date, 'resolvedAt must be set');
      testPass(
        'Admin marks ticket as RESOLVED with timestamp and closing resolution note',
      );
    } catch (err) {
      testFail('Admin resolve ticket', err);
    }

    // ──────────────────────────────────────────────────────────
    // SUITE 3: One-Way Announcements & Redis Pub/Sub (Task 6.3)
    // ──────────────────────────────────────────────────────────
    console.log('\n📢 Suite 3: One-Way Announcements & Redis Pub/Sub (Task 6.3)');

    // Test 9: School Admin broadcasts department-specific announcement -> dispatched to Redis
    try {
      // Connect an independent Redis client to verify Pub/Sub delivery
      const redisSub = redisService.getClient().duplicate();

      let receivedPayload: any = null;
      await redisSub.subscribe('announcements');

      const messagePromise = new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Timed out waiting for Redis Pub/Sub announcement'));
        }, 4000);

        redisSub.on('message', (channel, message) => {
          if (channel === 'announcements') {
            clearTimeout(timeout);
            receivedPayload = JSON.parse(message);
            resolve();
          }
        });
      });

      // School Admin publishes department-specific announcement
      const announcement = await announcementService.createAnnouncement(
        adminUser.id,
        [SystemRole.SCHOOL_ADMIN],
        tenant.id,
        {
          titleAr: 'جدول اختبارات كامبريدج التجريبية',
          titleEn: 'Cambridge Mock Exam Timetable Published',
          bodyAr: 'يرجى مراجعة الجدول الدراسي لاختبارات المحاكاة للقسم البريطاني.',
          bodyEn: 'Please review the mock exam schedule on the portal.',
          targetType: 'department_specific',
          departmentId: igcseDept.id,
        },
      );

      assert.ok(announcement.id, 'Announcement record must be persisted');
      assert.strictEqual(announcement.targetType, 'department_specific');
      assert.strictEqual(announcement.departmentId, igcseDept.id);
      assert.strictEqual(announcement.targetRoom, `dept:${igcseDept.id}`);

      // Wait for Redis subscriber to catch the message
      await messagePromise;
      await redisSub.quit();

      assert.ok(receivedPayload, 'Payload must be received on Redis channel');
      assert.strictEqual(receivedPayload.event, 'ANNOUNCEMENT_BROADCAST');
      assert.strictEqual(receivedPayload.announcementId, announcement.id);
      assert.strictEqual(receivedPayload.targetType, 'department_specific');
      assert.strictEqual(receivedPayload.targetRoom, `dept:${igcseDept.id}`);
      testPass(
        'Admin broadcasts department-specific announcement; payload dispatched to Redis Pub/Sub',
      );
    } catch (err) {
      testFail('Department-specific announcement Redis dispatch', err);
    }

    // Test 10: Bus Route Specific announcement targeting Bus 4
    try {
      const busAnnouncement = await announcementService.createAnnouncement(
        adminUser.id,
        [SystemRole.SCHOOL_ADMIN],
        tenant.id,
        {
          titleAr: 'تأخر حافلة رقم ٤ التجمع الخامس',
          titleEn: 'Bus 4 Delayed',
          bodyAr: 'نحيطكم علماً بوجود عطل بسيط في الحافلة وسوف تصل خلال 20 دقيقة.',
          targetType: 'bus_route_specific',
          busRouteId: busRoute.id,
        },
      );

      assert.ok(busAnnouncement.id);
      assert.strictEqual(busAnnouncement.targetType, 'bus_route_specific');
      assert.strictEqual(busAnnouncement.busRouteId, busRoute.id);
      assert.strictEqual(busAnnouncement.targetRoom, `bus_route_${busRoute.id}`);
      testPass('Bus route specific announcement targets correct bus room (bus_route_UUID)');
    } catch (err) {
      testFail('Bus route announcement', err);
    }

    // Test 11: Non-admin (Parent) attempting to broadcast an announcement is rejected (403)
    try {
      await announcementService.createAnnouncement(
        parentUser.id,
        [SystemRole.PARENT],
        tenant.id,
        {
          titleAr: 'إعلان غير مصرح به',
          bodyAr: 'محاولة نشر إعلان من حساب ولي أمر',
          targetType: 'school_wide',
        },
      );
      testFail('Parent announcement security check', new Error('Expected 403 Forbidden'));
    } catch (err) {
      assert.ok(
        err instanceof ForbiddenException,
        'Must throw ForbiddenException for non-admin user',
      );
      testPass('Non-admin user broadcast attempt is rejected with 403 Forbidden');
    }

    // ──────────────────────────────────────────────────────────
    // Results Summary
    // ──────────────────────────────────────────────────────────
    console.log('\n══════════════════════════════════════════════════════');
    console.log(`  Results: ${passedCount}/${totalCount} tests passed`);
    if (passedCount === totalCount) {
      console.log('  🎉  All Phase 6 tests passed!');
    } else {
      console.log(`  ⚠️  ${totalCount - passedCount} tests failed`);
    }
    console.log('══════════════════════════════════════════════════════\n');

  } catch (globalErr: any) {
    console.error('Fatal test error:', globalErr);
  } finally {
    await app.close();
    process.exit(passedCount === totalCount ? 0 : 1);
  }
}

runPhase6Tests();
