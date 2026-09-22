import 'package:equatable/equatable.dart';

enum CurriculumTrack {
  igcse,
  national,
  american;

  String get displayNameAr {
    switch (this) {
      case CurriculumTrack.igcse:
        return 'البريطاني (IGCSE)';
      case CurriculumTrack.national:
        return 'الوطني للغات';
      case CurriculumTrack.american:
        return 'الدبلومة الأمريكية';
    }
  }

  String get badgeLabel {
    switch (this) {
      case CurriculumTrack.igcse:
        return 'Cambridge IGCSE';
      case CurriculumTrack.national:
        return 'MoE National';
      case CurriculumTrack.american:
        return 'American Diploma';
    }
  }
}

class AcademicSubjectGrade extends Equatable {
  final String subjectNameAr;
  final String subjectNameEn;
  final double score;
  final double maxScore;
  final String? letterGrade; // For IGCSE (A*, A, B) & American (A, B)
  final String? appreciationAr; // For National (ممتاز، جيد جداً)
  final double? gpaPoints; // For American (4.0 scale)

  const AcademicSubjectGrade({
    required this.subjectNameAr,
    required this.subjectNameEn,
    required this.score,
    required this.maxScore,
    this.letterGrade,
    this.appreciationAr,
    this.gpaPoints,
  });

  double get percentage => (score / maxScore) * 100.0;

  @override
  List<Object?> get props => [
        subjectNameAr,
        subjectNameEn,
        score,
        maxScore,
        letterGrade,
        appreciationAr,
        gpaPoints,
      ];
}

class ChildSummary extends Equatable {
  final String id;
  final String nameAr;
  final String nameEn;
  final String studentCode;
  final CurriculumTrack curriculumTrack;
  final String gradeNameAr;
  final String section;
  final double canteenBalanceEGP;
  final double tuitionDueEGP;
  final String busStatus;
  final String? busRouteName;
  final double attendanceRate;
  final List<AcademicSubjectGrade> grades;

  const ChildSummary({
    required this.id,
    required this.nameAr,
    required this.nameEn,
    required this.studentCode,
    required this.curriculumTrack,
    required this.gradeNameAr,
    required this.section,
    required this.canteenBalanceEGP,
    required this.tuitionDueEGP,
    required this.busStatus,
    this.busRouteName,
    required this.attendanceRate,
    required this.grades,
  });

  @override
  List<Object?> get props => [
        id,
        nameAr,
        nameEn,
        studentCode,
        curriculumTrack,
        gradeNameAr,
        section,
        canteenBalanceEGP,
        tuitionDueEGP,
        busStatus,
        busRouteName,
        attendanceRate,
        grades,
      ];
}
