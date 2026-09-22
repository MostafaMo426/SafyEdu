'use client';

import React, { useState } from 'react';
import {
  GraduationCap,
  Users,
  BookOpen,
  UserX,
  ChevronDown,
  ChevronUp,
  Search,
  ArrowDownToLine,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Star,
} from 'lucide-react';
import { StudentGrade, SubstituteRecord, Department, AbsenceStatus } from '@/lib/types';

// ── Seeded Data ───────────────────────────────────────────────────────────────
const GRADES: StudentGrade[] = [
  // IGCSE
  { studentId: 'stu-0088', studentName: 'فاطمة وائل درويش', classCode: '12A-IGCSE', department: 'IGCSE', subjectName: 'الرياضيات', subjectNameEn: 'Mathematics', rawScore: 87, maxScore: 100, percentage: 87, igcseGrade: 'A' },
  { studentId: 'stu-0421', studentName: 'ريا محمود شاهين', classCode: '11A-IGCSE', department: 'IGCSE', subjectName: 'علم الأحياء', subjectNameEn: 'Biology', rawScore: 94, maxScore: 100, percentage: 94, igcseGrade: 'A*' },
  { studentId: 'stu-0111', studentName: 'كريم وجدي ناصر', classCode: '12A-IGCSE', department: 'IGCSE', subjectName: 'الكيمياء', subjectNameEn: 'Chemistry', rawScore: 72, maxScore: 100, percentage: 72, igcseGrade: 'B' },
  { studentId: 'stu-0205', studentName: 'مريم أشرف سالم', classCode: '11A-IGCSE', department: 'IGCSE', subjectName: 'الفيزياء', subjectNameEn: 'Physics', rawScore: 61, maxScore: 100, percentage: 61, igcseGrade: 'C' },
  { studentId: 'stu-0290', studentName: 'أدهم سامح علي', classCode: '11B-IGCSE', department: 'IGCSE', subjectName: 'الأدب الإنجليزي', subjectNameEn: 'English Literature', rawScore: 45, maxScore: 100, percentage: 45, igcseGrade: 'U' },
  // American
  { studentId: 'stu-0094', studentName: 'يوسف أحمد حسن', classCode: '10A-AMER', department: 'AMERICAN', subjectName: 'الرياضيات المتقدمة', subjectNameEn: 'AP Calculus', rawScore: 96, maxScore: 100, percentage: 96, gpa: 4.0, gpaLetter: 'A' },
  { studentId: 'stu-0142', studentName: 'رنا علي فؤاد', classCode: '11B-AMER', department: 'AMERICAN', subjectName: 'اللغة الإنجليزية', subjectNameEn: 'AP English', rawScore: 89, maxScore: 100, percentage: 89, gpa: 3.7, gpaLetter: 'A-' },
  { studentId: 'stu-0315', studentName: 'زياد عمرو قاسم', classCode: '10B-AMER', department: 'AMERICAN', subjectName: 'العلوم الاجتماعية', subjectNameEn: 'US History', rawScore: 74, maxScore: 100, percentage: 74, gpa: 2.7, gpaLetter: 'B-' },
  { studentId: 'stu-0188', studentName: 'لانا نبيل خليل', classCode: '11A-AMER', department: 'AMERICAN', subjectName: 'علم الأحياء', subjectNameEn: 'AP Biology', rawScore: 82, maxScore: 100, percentage: 82, gpa: 3.0, gpaLetter: 'B' },
  // National
  { studentId: 'stu-0211', studentName: 'نورا سامي إبراهيم', classCode: '9C-NAT', department: 'NATIONAL', subjectName: 'الرياضيات', subjectNameEn: 'Mathematics', rawScore: 91, maxScore: 100, percentage: 91, moeMeaning: 'ممتاز' },
  { studentId: 'stu-0500', studentName: 'منى أشرف دياب', classCode: '7A-NAT', department: 'NATIONAL', subjectName: 'العلوم', subjectNameEn: 'Science', rawScore: 78, maxScore: 100, percentage: 78, moeMeaning: 'جيد جداً' },
  { studentId: 'stu-0037', studentName: 'عمر خالد رضا', classCode: '10B-NAT', department: 'NATIONAL', subjectName: 'اللغة العربية', subjectNameEn: 'Arabic', rawScore: 65, maxScore: 100, percentage: 65, moeMeaning: 'جيد' },
  { studentId: 'stu-0602', studentName: 'سلمى جمال أبو بكر', classCode: '9A-NAT', department: 'NATIONAL', subjectName: 'التربية الدينية', subjectNameEn: 'Religious Studies', rawScore: 55, maxScore: 100, percentage: 55, moeMeaning: 'مقبول' },
];

const SUBSTITUTES: SubstituteRecord[] = [
  { id: 'sub-001', absentTeacherName: 'أ. هاني طلعت محمود', absentTeacherSubject: 'الرياضيات', substituteTeacherName: 'أ. داليا عادل شريف', substituteTeacherSubject: 'إحصاء', affectedClass: '11A-IGCSE', period: 'الحصة الأولى (08:00 - 08:50)', room: 'فصل A-12', status: 'COVERED', notifiedAt: '2026-09-22T07:45:00Z' },
  { id: 'sub-002', absentTeacherName: 'أ. سحر منير قاسم', absentTeacherSubject: 'الكيمياء', substituteTeacherName: '—', substituteTeacherSubject: '—', affectedClass: '12A-IGCSE', period: 'الحصة الثانية (08:55 - 09:45)', room: 'معمل العلوم B', status: 'UNCOVERED', notifiedAt: '2026-09-22T08:10:00Z' },
  { id: 'sub-003', absentTeacherName: 'أ. محمود رجب الشافعي', absentTeacherSubject: 'اللغة الإنجليزية', substituteTeacherName: 'أ. نهى سمير يوسف', substituteTeacherSubject: 'أدب إنجليزي', affectedClass: '10B-AMER', period: 'الحصة الثالثة (09:50 - 10:40)', room: 'فصل C-05', status: 'COVERED', notifiedAt: '2026-09-22T09:00:00Z' },
  { id: 'sub-004', absentTeacherName: 'أ. أميرة فاروق حسن', absentTeacherSubject: 'التربية البدنية', substituteTeacherName: 'أ. حازم عبد الله نور', substituteTeacherSubject: 'تربية بدنية', affectedClass: '9C-NAT', period: 'الحصة الرابعة (10:55 - 11:45)', room: 'الملعب الرئيسي', status: 'PARTIAL', notifiedAt: '2026-09-22T10:00:00Z' },
  { id: 'sub-005', absentTeacherName: 'أ. باسم كمال زكريا', absentTeacherSubject: 'الفيزياء', substituteTeacherName: '—', substituteTeacherSubject: '—', affectedClass: '11B-IGCSE', period: 'الحصة الخامسة (11:50 - 12:40)', room: 'معمل الفيزياء', status: 'UNCOVERED', notifiedAt: '2026-09-22T11:20:00Z' },
];

// ── Department Config ─────────────────────────────────────────────────────────
const deptConfig: Record<Department, { label: string; color: string; badgeClass: string; gradeFn: (g: StudentGrade) => string; gradeColorFn: (g: StudentGrade) => string }> = {
  IGCSE: {
    label: 'البريطاني (IGCSE)',
    color: 'text-purple-700',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    gradeFn: (g) => g.igcseGrade ?? '—',
    gradeColorFn: (g) => {
      const grade = g.igcseGrade;
      if (grade === 'A*' || grade === 'A') return 'text-brand-emerald-700 font-extrabold';
      if (grade === 'B' || grade === 'C') return 'text-blue-700 font-bold';
      if (grade === 'D' || grade === 'E') return 'text-amber-700 font-bold';
      return 'text-rose-700 font-bold';
    },
  },
  AMERICAN: {
    label: 'الأمريكي (Diploma)',
    color: 'text-blue-700',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    gradeFn: (g) => g.gpaLetter ? `${g.gpaLetter} (${g.gpa?.toFixed(1)})` : '—',
    gradeColorFn: (g) => {
      const gpa = g.gpa ?? 0;
      if (gpa >= 3.7) return 'text-brand-emerald-700 font-extrabold';
      if (gpa >= 2.7) return 'text-blue-700 font-bold';
      if (gpa >= 2.0) return 'text-amber-700 font-bold';
      return 'text-rose-700 font-bold';
    },
  },
  NATIONAL: {
    label: 'الوطني (وزارة التربية)',
    color: 'text-brand-emerald-700',
    badgeClass: 'bg-brand-emerald-50 text-brand-emerald-700 border-brand-emerald-200',
    gradeFn: (g) => `${g.moeMeaning ?? '—'} (${g.percentage}%)`,
    gradeColorFn: (g) => {
      const pct = g.percentage;
      if (pct >= 90) return 'text-brand-emerald-700 font-extrabold';
      if (pct >= 75) return 'text-blue-700 font-bold';
      if (pct >= 65) return 'text-amber-700 font-bold';
      if (pct >= 50) return 'text-orange-700 font-bold';
      return 'text-rose-700 font-bold';
    },
  },
};

const absenceStatusCfg: Record<AbsenceStatus, { label: string; icon: React.ComponentType<{className?:string}>; rowClass: string; badgeClass: string }> = {
  COVERED:   { label: 'تم التغطية', icon: CheckCircle2, rowClass: 'hover:bg-brand-emerald-50/30', badgeClass: 'bg-brand-emerald-50 text-brand-emerald-700 border-brand-emerald-200' },
  UNCOVERED: { label: 'غير مغطّاة ⚠', icon: AlertTriangle, rowClass: 'bg-rose-50/20 hover:bg-rose-50/30', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
  PARTIAL:   { label: 'جزئي', icon: Clock, rowClass: 'bg-amber-50/20 hover:bg-amber-50/30', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
};

// ── Collapsible Department Section ────────────────────────────────────────────
function DepartmentSection({ dept, grades }: { dept: Department; grades: StudentGrade[] }) {
  const [open, setOpen] = useState(true);
  const cfg = deptConfig[dept];
  const avg = grades.length ? (grades.reduce((s, g) => s + g.percentage, 0) / grades.length).toFixed(1) : '—';

  return (
    <div className="border border-brand-slate-200 rounded-xl overflow-hidden">
      {/* Dept Header */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between p-4 bg-brand-slate-50/80 hover:bg-brand-slate-100/60 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${cfg.badgeClass}`}>
            {cfg.label}
          </span>
          <span className="text-xs font-bold text-brand-slate-700">
            {grades.length} سجل · متوسط النسبة المئوية:{' '}
            <span className="font-numeric text-brand-slate-900">{avg}%</span>
          </span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-brand-slate-500" /> : <ChevronDown className="w-4 h-4 text-brand-slate-500" />}
      </button>

      {open && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-brand-slate-100/60 text-brand-slate-600 font-bold border-b border-brand-slate-200">
              <tr>
                <th className="py-2.5 px-4 text-start">الطالب</th>
                <th className="py-2.5 px-4 text-start">الفصل</th>
                <th className="py-2.5 px-4 text-start">المادة</th>
                <th className="py-2.5 px-4 text-start">الدرجة الخام</th>
                <th className="py-2.5 px-4 text-start">النسبة</th>
                <th className="py-2.5 px-4 text-start">التقدير</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-slate-100">
              {grades.map((g) => (
                <tr key={`${g.studentId}-${g.subjectNameEn}`} className="hover:bg-brand-slate-50/50 transition-colors">
                  <td className="py-2.5 px-4 font-bold text-brand-slate-900 whitespace-nowrap">{g.studentName}</td>
                  <td className="py-2.5 px-4">
                    <span className="font-mono text-[11px] bg-brand-slate-100 text-brand-slate-600 px-1.5 py-0.5 rounded border border-brand-slate-200">
                      {g.classCode}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-brand-slate-700">{g.subjectName}</td>
                  <td className="py-2.5 px-4 font-numeric font-bold text-brand-slate-900">
                    {g.rawScore}
                    <span className="text-brand-slate-400 font-normal"> / {g.maxScore}</span>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-brand-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            g.percentage >= 75 ? 'bg-brand-emerald-500' :
                            g.percentage >= 50 ? 'bg-amber-400' : 'bg-rose-500'
                          }`}
                          style={{ width: `${g.percentage}%` }}
                        />
                      </div>
                      <span className="font-numeric font-bold text-brand-slate-700">{g.percentage}%</span>
                    </div>
                  </td>
                  <td className={`py-2.5 px-4 font-numeric whitespace-nowrap ${cfg.gradeColorFn(g)}`}>
                    {cfg.gradeFn(g)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AcademicsPage() {
  const [activeTab, setActiveTab] = useState<'gradebook' | 'substitutions'>('gradebook');
  const [searchQuery, setSearchQuery] = useState('');

  const uncoveredCount = SUBSTITUTES.filter((s) => s.status === 'UNCOVERED').length;

  const filteredGrades = GRADES.filter(
    (g) =>
      !searchQuery ||
      g.studentName.includes(searchQuery) ||
      g.subjectName.includes(searchQuery) ||
      g.classCode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const gradesByDept: Record<Department, StudentGrade[]> = {
    IGCSE: filteredGrades.filter((g) => g.department === 'IGCSE'),
    AMERICAN: filteredGrades.filter((g) => g.department === 'AMERICAN'),
    NATIONAL: filteredGrades.filter((g) => g.department === 'NATIONAL'),
  };

  const filteredSubs = SUBSTITUTES.filter(
    (s) =>
      !searchQuery ||
      s.absentTeacherName.includes(searchQuery) ||
      s.substituteTeacherName.includes(searchQuery) ||
      s.affectedClass.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Page Header */}
      <div className="border-b border-brand-slate-200 pb-5 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shadow">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-brand-slate-900">المحور الأكاديمي — دفتر الدرجات وجدول الاحتياط</h1>
            <p className="text-xs text-brand-slate-500 mt-0.5">
              إدارة الدرجات عبر الأقسام الثلاثة (IGCSE · الدبلوم الأمريكي · الوطني) وتنظيم جدول المعلمين البدلاء
            </p>
          </div>
        </div>
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-slate-900 text-white text-sm font-bold hover:bg-brand-slate-800 transition-colors shadow-sm shrink-0">
          <ArrowDownToLine className="w-4 h-4" />
          تصدير كشف الدرجات
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">إجمالي السجلات</span>
            <BookOpen className="w-5 h-5 text-brand-slate-600 bg-brand-slate-100 p-1 rounded-lg box-content border border-brand-slate-200" />
          </div>
          <div className="text-3xl font-extrabold text-brand-slate-900 font-numeric">{GRADES.length}</div>
          <p className="text-[11px] text-brand-slate-400 mt-1">عبر الأقسام الثلاثة</p>
        </div>

        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">متوسط النسبة الكلي</span>
            <Star className="w-5 h-5 text-amber-500 bg-amber-50 p-1 rounded-lg box-content border border-amber-100" />
          </div>
          <div className="text-3xl font-extrabold text-brand-slate-900 font-numeric">
            {(GRADES.reduce((s, g) => s + g.percentage, 0) / GRADES.length).toFixed(1)}%
          </div>
          <p className="text-[11px] text-brand-slate-400 mt-1">لجميع المواد المسجلة</p>
        </div>

        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">الغياب اليوم</span>
            <UserX className="w-5 h-5 text-rose-600 bg-rose-50 p-1 rounded-lg box-content border border-rose-100" />
          </div>
          <div className="text-3xl font-extrabold text-brand-slate-900 font-numeric">{SUBSTITUTES.length}</div>
          <p className="text-[11px] text-brand-slate-400 mt-1 font-numeric">معلم غائب · {uncoveredCount} بدون تغطية</p>
        </div>

        <div className={`rounded-2xl p-4 shadow-sm border ${uncoveredCount > 0 ? 'bg-rose-50 border-rose-200' : 'bg-white border-brand-slate-200'}`}>
          <div className="flex items-center justify-between mb-3">
            <span className={`text-[11px] font-bold ${uncoveredCount > 0 ? 'text-rose-700' : 'text-brand-slate-500'}`}>
              حصص بدون مدرس
            </span>
            <AlertTriangle className={`w-5 h-5 p-1 rounded-lg box-content border ${uncoveredCount > 0 ? 'text-rose-600 bg-rose-100 border-rose-200' : 'text-brand-emerald-600 bg-brand-emerald-50 border-brand-emerald-100'}`} />
          </div>
          <div className={`text-3xl font-extrabold font-numeric ${uncoveredCount > 0 ? 'text-rose-700' : 'text-brand-emerald-700'}`}>
            {uncoveredCount}
          </div>
          <p className={`text-[11px] mt-1 font-numeric ${uncoveredCount > 0 ? 'text-rose-600 font-bold' : 'text-brand-slate-400'}`}>
            {uncoveredCount > 0 ? '⚠ تتطلب تدخلاً فورياً' : '✓ جميع الحصص مغطاة'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-brand-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-brand-slate-200 flex items-center justify-between gap-4 flex-wrap">
          {/* Tab Nav */}
          <div className="flex gap-1 bg-brand-slate-100 p-1 rounded-xl">
            <button
              onClick={() => { setActiveTab('gradebook'); setSearchQuery(''); }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'gradebook' ? 'bg-white text-brand-slate-900 shadow-sm' : 'text-brand-slate-500 hover:text-brand-slate-700'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              دفتر الدرجات (متعدد المناهج)
            </button>
            <button
              onClick={() => { setActiveTab('substitutions'); setSearchQuery(''); }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all relative ${
                activeTab === 'substitutions' ? 'bg-white text-brand-slate-900 shadow-sm' : 'text-brand-slate-500 hover:text-brand-slate-700'
              }`}
            >
              <Users className="w-4 h-4" />
              جدول الاحتياط (الإحلال)
              {uncoveredCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center font-numeric">
                  {uncoveredCount}
                </span>
              )}
            </button>
          </div>

          {/* Search + Actions */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-brand-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالاسم أو المادة..."
                className="h-8 ps-8 pe-3 w-52 border border-brand-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 bg-brand-slate-50"
              />
            </div>
            <button className="h-8 w-8 rounded-lg border border-brand-slate-200 text-brand-slate-600 hover:bg-brand-slate-50 flex items-center justify-center transition-colors">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ── Tab 1: Gradebook ── */}
        {activeTab === 'gradebook' && (
          <div className="p-4 space-y-4">
            {(['IGCSE', 'AMERICAN', 'NATIONAL'] as Department[]).map((dept) =>
              gradesByDept[dept].length > 0 ? (
                <DepartmentSection key={dept} dept={dept} grades={gradesByDept[dept]} />
              ) : null
            )}
            {filteredGrades.length === 0 && (
              <div className="py-12 text-center text-brand-slate-400 text-sm">
                لا توجد نتائج مطابقة لـ &quot;{searchQuery}&quot;
              </div>
            )}
          </div>
        )}

        {/* ── Tab 2: Substitutions ── */}
        {activeTab === 'substitutions' && (
          <>
            {uncoveredCount > 0 && (
              <div className="mx-4 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                <p className="text-xs text-rose-800 font-bold">
                  تنبيه: هناك {uncoveredCount} حصة دراسية بدون مدرس بديل حتى الآن. يُرجى الإجراء الفوري.
                </p>
              </div>
            )}
            <div className="overflow-x-auto p-4">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-brand-slate-100/80 text-brand-slate-600 font-bold border border-brand-slate-200 rounded-xl overflow-hidden">
                  <tr>
                    <th className="py-3 px-4 text-start">المعلم الغائب</th>
                    <th className="py-3 px-4 text-start">المعلم البديل</th>
                    <th className="py-3 px-4 text-start">الفصل المتضرر</th>
                    <th className="py-3 px-4 text-start">الحصة والتوقيت</th>
                    <th className="py-3 px-4 text-start">القاعة</th>
                    <th className="py-3 px-4 text-start">الحالة</th>
                    <th className="py-3 px-4 text-start">وقت الإشعار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-slate-100">
                  {filteredSubs.map((sub) => {
                    const cfg = absenceStatusCfg[sub.status];
                    const StatusIcon = cfg.icon;
                    return (
                      <tr key={sub.id} className={`transition-colors ${cfg.rowClass}`}>
                        <td className="py-3 px-4">
                          <p className="font-bold text-brand-slate-900 whitespace-nowrap">{sub.absentTeacherName}</p>
                          <p className="text-[11px] text-brand-slate-400">{sub.absentTeacherSubject}</p>
                        </td>
                        <td className="py-3 px-4">
                          {sub.substituteTeacherName === '—' ? (
                            <span className="text-rose-600 font-bold text-[11px]">لم يُعيَّن بديل</span>
                          ) : (
                            <>
                              <p className="font-bold text-brand-slate-900 whitespace-nowrap">{sub.substituteTeacherName}</p>
                              <p className="text-[11px] text-brand-slate-400">{sub.substituteTeacherSubject}</p>
                            </>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-[11px] bg-brand-slate-100 text-brand-slate-700 px-1.5 py-0.5 rounded border border-brand-slate-200">
                            {sub.affectedClass}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-brand-slate-700 whitespace-nowrap">{sub.period}</td>
                        <td className="py-3 px-4 text-brand-slate-600 whitespace-nowrap">{sub.room}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${cfg.badgeClass}`}>
                            <StatusIcon className="w-3 h-3" />
                            {cfg.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-numeric text-brand-slate-500 whitespace-nowrap">
                          {new Date(sub.notifiedAt).toLocaleString('ar-EG', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true,
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Footer */}
        <div className="p-3 border-t border-brand-slate-200 bg-brand-slate-50/40 flex items-center justify-between text-xs text-brand-slate-500">
          <span className="font-numeric">
            {activeTab === 'gradebook'
              ? `${filteredGrades.length} سجل أكاديمي · ٣ مسارات دراسية`
              : `${filteredSubs.length} حالة غياب · ${SUBSTITUTES.filter(s => s.status === 'COVERED').length} مغطاة · ${uncoveredCount} تحتاج إجراء`}
          </span>
          <span className="text-[11px] font-bold text-blue-600">SafyEdu Academic Engine v2.0</span>
        </div>
      </div>
    </div>
  );
}
