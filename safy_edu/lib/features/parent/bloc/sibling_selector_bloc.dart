import 'package:flutter_bloc/flutter_bloc.dart';
import '../data/models/child_summary.dart';
import 'sibling_selector_event.dart';
import 'sibling_selector_state.dart';

class SiblingSelectorBloc
    extends Bloc<SiblingSelectorEvent, SiblingSelectorState> {
  SiblingSelectorBloc() : super(const SiblingSelectorInitial()) {
    on<LoadSiblingsEvent>(_onLoadSiblings);
    on<SelectChildEvent>(_onSelectChild);
  }

  void _onLoadSiblings(
    LoadSiblingsEvent event,
    Emitter<SiblingSelectorState> emit,
  ) {
    emit(const SiblingSelectorLoading());

    // Curated high-fidelity siblings showcasing cross-curriculum morphing
    final mockChildren = _getMockChildren();
    emit(SiblingSelectorLoaded(
      children: mockChildren,
      selectedChild: mockChildren.first,
    ));
  }

  void _onSelectChild(
    SelectChildEvent event,
    Emitter<SiblingSelectorState> emit,
  ) {
    if (state is SiblingSelectorLoaded) {
      final loaded = state as SiblingSelectorLoaded;
      final child = loaded.children.firstWhere(
        (c) => c.id == event.childId,
        orElse: () => loaded.selectedChild,
      );
      emit(loaded.copyWith(selectedChild: child));
    }
  }

  static List<ChildSummary> _getMockChildren() {
    return const [
      // ── Child 1: IGCSE Cambridge Track ────────────────────────────────────
      ChildSummary(
        id: 'child-igcse-001',
        nameAr: 'عمر بركات',
        nameEn: 'Omar Barakat',
        studentCode: 'CBS-2024-0042',
        curriculumTrack: CurriculumTrack.igcse,
        gradeNameAr: 'السنة العاشرة (Year 10)',
        section: 'A',
        canteenBalanceEGP: 380.00,
        tuitionDueEGP: 0.00,
        busStatus: 'في الطريق إلى المدرسة',
        busRouteName: 'حافلة رقم ٤ (التجمع الخامس)',
        attendanceRate: 98.2,
        grades: [
          AcademicSubjectGrade(
            subjectNameAr: 'الفيزياء المتقدمة (Physics 0625)',
            subjectNameEn: 'IGCSE Physics',
            score: 94,
            maxScore: 100,
            letterGrade: 'A*',
          ),
          AcademicSubjectGrade(
            subjectNameAr: 'الرياضيات البحتة (Math 0580)',
            subjectNameEn: 'Extended Mathematics',
            score: 91,
            maxScore: 100,
            letterGrade: 'A*',
          ),
          AcademicSubjectGrade(
            subjectNameAr: 'الكيمياء (Chemistry 0620)',
            subjectNameEn: 'IGCSE Chemistry',
            score: 87,
            maxScore: 100,
            letterGrade: 'A',
          ),
          AcademicSubjectGrade(
            subjectNameAr: 'اللغة الإنجليزية لغة أولى (0500)',
            subjectNameEn: 'First Language English',
            score: 83,
            maxScore: 100,
            letterGrade: 'A',
          ),
        ],
      ),

      // ── Child 2: Egyptian National Language Track ────────────────────────
      ChildSummary(
        id: 'child-national-002',
        nameAr: 'سلمى بركات',
        nameEn: 'Salma Barakat',
        studentCode: 'EGY-2023-1189',
        curriculumTrack: CurriculumTrack.national,
        gradeNameAr: 'الصف الثاني الثانوي (لغات)',
        section: 'B',
        canteenBalanceEGP: 165.50,
        tuitionDueEGP: 12500.00,
        busStatus: 'تم صعود الحافلة ٠٧:١٥ ص',
        busRouteName: 'حافلة رقم ٤ (التجمع الخامس)',
        attendanceRate: 96.0,
        grades: [
          AcademicSubjectGrade(
            subjectNameAr: 'اللغة العربية والقصة',
            subjectNameEn: 'Arabic Language',
            score: 95,
            maxScore: 100,
            appreciationAr: 'ممتاز',
          ),
          AcademicSubjectGrade(
            subjectNameAr: 'الأحياء (Biology)',
            subjectNameEn: 'Biology',
            score: 88,
            maxScore: 100,
            appreciationAr: 'جيد جداً',
          ),
          AcademicSubjectGrade(
            subjectNameAr: 'التاريخ والجغرافيا',
            subjectNameEn: 'Social Studies',
            score: 92,
            maxScore: 100,
            appreciationAr: 'ممتاز',
          ),
          AcademicSubjectGrade(
            subjectNameAr: 'اللغة الفرنسية (لغة ثانية)',
            subjectNameEn: 'French Second Language',
            score: 89,
            maxScore: 100,
            appreciationAr: 'جيد جداً',
          ),
        ],
      ),

      // ── Child 3: American Diploma Track ──────────────────────────────────
      ChildSummary(
        id: 'child-american-003',
        nameAr: 'يوسف بركات',
        nameEn: 'Youssef Barakat',
        studentCode: 'AMS-2025-0812',
        curriculumTrack: CurriculumTrack.american,
        gradeNameAr: 'Grade 11 (American Diploma)',
        section: 'C',
        canteenBalanceEGP: 520.00,
        tuitionDueEGP: 0.00,
        busStatus: 'لا يوجد اشتراك حافلة',
        attendanceRate: 99.1,
        grades: [
          AcademicSubjectGrade(
            subjectNameAr: 'AP تفاضل وتكامل (Calculus AB)',
            subjectNameEn: 'AP Calculus AB',
            score: 97,
            maxScore: 100,
            letterGrade: 'A',
            gpaPoints: 4.0,
          ),
          AcademicSubjectGrade(
            subjectNameAr: 'AP فيزياء ١ (Physics 1)',
            subjectNameEn: 'AP Physics 1',
            score: 91,
            maxScore: 100,
            letterGrade: 'A',
            gpaPoints: 3.8,
          ),
          AcademicSubjectGrade(
            subjectNameAr: 'تاريخ العالم والأدب الأمريكي',
            subjectNameEn: 'US Literature & History',
            score: 89,
            maxScore: 100,
            letterGrade: 'B+',
            gpaPoints: 3.4,
          ),
          AcademicSubjectGrade(
            subjectNameAr: 'علوم الحاسب والذكاء الاصطناعي',
            subjectNameEn: 'Computer Science AP',
            score: 98,
            maxScore: 100,
            letterGrade: 'A+',
            gpaPoints: 4.0,
          ),
        ],
      ),
    ];
  }
}
