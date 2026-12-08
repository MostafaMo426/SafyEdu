import { Module } from '@nestjs/common';
import { GradeService } from './services/grade.service';
import { SubstitutionService } from './services/substitution.service';
import { PtmService } from './services/ptm.service';
import { ClassroomService } from './services/classroom.service';
import { EnrollmentService } from './services/enrollment.service';
import { TimetableService } from './services/timetable.service';
import { AttendanceService } from './services/attendance.service';
import { StudentImportService } from './services/student-import.service';
import { AcademicController } from './controllers/academic.controller';
import { PtmController } from './controllers/ptm.controller';
import { ClassroomController } from './controllers/classroom.controller';
import { TimetableController } from './controllers/timetable.controller';
import { AttendanceController } from './controllers/attendance.controller';
import { StudentImportController } from './controllers/student-import.controller';

@Module({
  controllers: [
    AcademicController,
    PtmController,
    ClassroomController,
    TimetableController,
    AttendanceController,
    StudentImportController,
  ],
  providers: [
    GradeService,
    SubstitutionService,
    PtmService,
    ClassroomService,
    EnrollmentService,
    TimetableService,
    AttendanceService,
    StudentImportService,
  ],
  exports: [
    GradeService,
    SubstitutionService,
    PtmService,
    ClassroomService,
    EnrollmentService,
    TimetableService,
    AttendanceService,
    StudentImportService,
  ],
})
export class AcademicModule {}
