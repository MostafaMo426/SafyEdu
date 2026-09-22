import React from 'react';
import {
  Building2,
  Users,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Pause,
  Crown,
  Globe,
  Server,
  MoreHorizontal,
} from 'lucide-react';
import { Tenant } from '@/lib/types/index';

// ── Seeded Tenant Data ────────────────────────────────────────────────────────
const TENANTS: Tenant[] = [
  {
    tenantId: 'tenant-001',
    schoolName: 'مدرسة صفي الدولية للغات (التجمع الخامس)',
    schoolNameEn: 'Safy International School - 5th Settlement',
    totalStudents: 1482,
    totalTeachers: 87,
    status: 'ACTIVE',
    plan: 'ENTERPRISE',
    city: 'القاهرة الجديدة',
    joinedAt: '2024-09-01',
  },
  {
    tenantId: 'tenant-002',
    schoolName: 'مدرسة الرواد الدولية (المعادي)',
    schoolNameEn: 'Al-Rowad International School - Maadi',
    totalStudents: 984,
    totalTeachers: 61,
    status: 'ACTIVE',
    plan: 'PRO',
    city: 'المعادي',
    joinedAt: '2025-01-15',
  },
  {
    tenantId: 'tenant-003',
    schoolName: 'مدرسة النخبة البريطانية (الشيخ زايد)',
    schoolNameEn: 'Al-Nokhba British School - Sheikh Zayed',
    totalStudents: 723,
    totalTeachers: 48,
    status: 'TRIAL',
    plan: 'STANDARD',
    city: 'الشيخ زايد',
    joinedAt: '2026-08-20',
  },
  {
    tenantId: 'tenant-004',
    schoolName: 'مدرسة الفكر للغات (6 أكتوبر)',
    schoolNameEn: 'Al-Fekr Language School - 6th October',
    totalStudents: 1104,
    totalTeachers: 72,
    status: 'ACTIVE',
    plan: 'PRO',
    city: '6 أكتوبر',
    joinedAt: '2024-11-05',
  },
  {
    tenantId: 'tenant-005',
    schoolName: 'مدرسة منارة (مدينة نصر)',
    schoolNameEn: 'Manara School - Nasr City',
    totalStudents: 1893,
    totalTeachers: 112,
    status: 'ACTIVE',
    plan: 'ENTERPRISE',
    city: 'مدينة نصر',
    joinedAt: '2023-09-01',
  },
  {
    tenantId: 'tenant-006',
    schoolName: 'مدرسة النور الأمريكية (الإسكندرية)',
    schoolNameEn: 'Al-Nour American School - Alexandria',
    totalStudents: 512,
    totalTeachers: 34,
    status: 'SUSPENDED',
    plan: 'STANDARD',
    city: 'الإسكندرية',
    joinedAt: '2025-03-20',
  },
];

// ── Status & Plan Configs ─────────────────────────────────────────────────────
const statusConfig = {
  ACTIVE: {
    label: 'نشط ومشغّل',
    icon: CheckCircle2,
    className: 'bg-brand-emerald-50 text-brand-emerald-700 border-brand-emerald-200',
    dotColor: 'bg-brand-emerald-500',
  },
  TRIAL: {
    label: 'تجريبي',
    icon: Clock,
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    dotColor: 'bg-amber-500',
  },
  SUSPENDED: {
    label: 'موقوف',
    icon: Pause,
    className: 'bg-rose-50 text-rose-700 border-rose-200',
    dotColor: 'bg-rose-500',
  },
};

const planConfig = {
  ENTERPRISE: {
    label: 'Enterprise',
    icon: Crown,
    className: 'text-purple-700 bg-purple-50 border-purple-200',
  },
  PRO: {
    label: 'Pro',
    icon: TrendingUp,
    className: 'text-brand-emerald-700 bg-brand-emerald-50 border-brand-emerald-200',
  },
  STANDARD: {
    label: 'Standard',
    icon: Globe,
    className: 'text-brand-slate-600 bg-brand-slate-100 border-brand-slate-200',
  },
};

export default function SuperAdminPage() {
  const totalStudents = TENANTS.reduce((s, t) => s + t.totalStudents, 0);
  const totalTeachers = TENANTS.reduce((s, t) => s + t.totalTeachers, 0);
  const activeTenants = TENANTS.filter((t) => t.status === 'ACTIVE').length;
  const suspendedTenants = TENANTS.filter((t) => t.status === 'SUSPENDED').length;

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Page Header */}
      <div className="border-b border-brand-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-700 text-white flex items-center justify-center shadow">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-brand-slate-900">
                مركز تحكم المسؤول الأعلى — إدارة الفروع المدرسية
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200">
                SUPERADMIN ONLY
              </span>
            </div>
            <p className="text-xs text-brand-slate-500 mt-0.5">
              عرض شامل لجميع المدارس المسجلة في المنصة، إدارة الاشتراكات، والتبديل بين الفروع
            </p>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">إجمالي الفروع</span>
            <Building2 className="w-5 h-5 text-purple-600 bg-purple-50 p-1 rounded-lg box-content border border-purple-100" />
          </div>
          <div className="text-3xl font-extrabold text-brand-slate-900 font-numeric">{TENANTS.length}</div>
          <p className="text-[11px] text-brand-slate-400 mt-1 font-numeric">{activeTenants} نشط · {TENANTS.filter(t => t.status === 'TRIAL').length} تجريبي · {suspendedTenants} موقوف</p>
        </div>

        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">إجمالي الطلاب</span>
            <Users className="w-5 h-5 text-blue-600 bg-blue-50 p-1 rounded-lg box-content border border-blue-100" />
          </div>
          <div className="text-3xl font-extrabold text-brand-slate-900 font-numeric">
            {totalStudents.toLocaleString('ar-EG')}
          </div>
          <p className="text-[11px] text-brand-slate-400 mt-1">عبر جميع الفروع والأقسام الأكاديمية</p>
        </div>

        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">إجمالي المعلمين</span>
            <ShieldCheck className="w-5 h-5 text-brand-emerald-600 bg-brand-emerald-50 p-1 rounded-lg box-content border border-brand-emerald-100" />
          </div>
          <div className="text-3xl font-extrabold text-brand-slate-900 font-numeric">
            {totalTeachers.toLocaleString('ar-EG')}
          </div>
          <p className="text-[11px] text-brand-slate-400 mt-1">معلمون ومشرفون في جميع الفروع</p>
        </div>

        <div className="bg-white border border-brand-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-brand-slate-500">حالة الخوادم</span>
            <Server className="w-5 h-5 text-brand-emerald-600 bg-brand-emerald-50 p-1 rounded-lg box-content border border-brand-emerald-100" />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-brand-emerald-500 animate-pulse" />
            <span className="text-sm font-bold text-brand-emerald-700">جميع الأنظمة تعمل</span>
          </div>
          {suspendedTenants > 0 && (
            <div className="flex items-center gap-1.5 mt-2 text-rose-600 text-[11px] font-bold">
              <AlertTriangle className="w-3 h-3" />
              <span>{suspendedTenants} فروع موقوفة</span>
            </div>
          )}
        </div>
      </div>

      {/* High-Density Tenant Management Table */}
      <div className="bg-white border border-brand-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Table Header */}
        <div className="p-4 border-b border-brand-slate-200 bg-brand-slate-50/60 flex items-center justify-between">
          <h2 className="text-sm font-bold text-brand-slate-900">سجل الفروع المدرسية المسجلة</h2>
          <div className="flex items-center gap-2 text-xs text-brand-slate-500 font-numeric">
            <span>آخر مزامنة: الآن</span>
            <div className="w-1.5 h-1.5 rounded-full bg-brand-emerald-500 animate-ping" />
          </div>
        </div>

        {/* Dense Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-brand-slate-100/80 border-b border-brand-slate-200 text-brand-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4 text-start">الفرع المدرسي</th>
                <th className="py-3 px-4 text-start">معرّف الفرع (Tenant ID)</th>
                <th className="py-3 px-4 text-start">المدينة</th>
                <th className="py-3 px-4 text-start">الخطة</th>
                <th className="py-3 px-4 text-start">الحالة</th>
                <th className="py-3 px-4 text-start font-numeric">الطلاب النشطين</th>
                <th className="py-3 px-4 text-start font-numeric">المعلمون</th>
                <th className="py-3 px-4 text-start">تاريخ الانضمام</th>
                <th className="py-3 px-4 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-slate-100">
              {TENANTS.map((tenant) => {
                const sConf = statusConfig[tenant.status];
                const pConf = planConfig[tenant.plan];
                const StatusIcon = sConf.icon;
                const PlanIcon = pConf.icon;

                return (
                  <tr key={tenant.tenantId} className="hover:bg-brand-slate-50/70 transition-colors group">
                    {/* School Name */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-brand-slate-900 text-brand-emerald-400 flex items-center justify-center text-xs font-extrabold shrink-0">
                          {tenant.schoolName.charAt(8)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-brand-slate-900 truncate max-w-[220px]">
                            {tenant.schoolName}
                          </p>
                          <p className="text-[11px] text-brand-slate-400 truncate max-w-[220px]">
                            {tenant.schoolNameEn}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Tenant ID */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-mono text-[11px] bg-brand-slate-100 text-brand-slate-600 px-2 py-1 rounded border border-brand-slate-200">
                        {tenant.tenantId}
                      </span>
                    </td>

                    {/* City */}
                    <td className="py-3 px-4 font-medium text-brand-slate-700 whitespace-nowrap">
                      {tenant.city}
                    </td>

                    {/* Plan */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${pConf.className}`}>
                        <PlanIcon className="w-3 h-3" />
                        {pConf.label}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${sConf.className}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${sConf.dotColor}`} />
                        {sConf.label}
                      </span>
                    </td>

                    {/* Students */}
                    <td className="py-3 px-4 whitespace-nowrap font-numeric font-bold text-brand-slate-900 text-sm">
                      {tenant.totalStudents.toLocaleString('ar-EG')}
                    </td>

                    {/* Teachers */}
                    <td className="py-3 px-4 whitespace-nowrap font-numeric text-brand-slate-700">
                      {tenant.totalTeachers}
                    </td>

                    {/* Joined */}
                    <td className="py-3 px-4 whitespace-nowrap text-brand-slate-500 font-numeric">
                      {new Date(tenant.joinedAt).toLocaleDateString('ar-EG', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 whitespace-nowrap text-center">
                      <button
                        className="px-2.5 py-1.5 text-[11px] font-bold bg-white border border-brand-slate-200 hover:bg-brand-slate-100 text-brand-slate-700 rounded-lg flex items-center gap-1 mx-auto transition-colors"
                        title="خيارات إضافية"
                      >
                        <MoreHorizontal className="w-3.5 h-3.5" />
                        إجراء
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-brand-slate-200 bg-brand-slate-50/40 flex items-center justify-between text-xs text-brand-slate-500">
          <span className="font-numeric">
            عرض {TENANTS.length} فرع مسجل · إجمالي{' '}
            {totalStudents.toLocaleString('ar-EG')} طالب نشط على المنصة
          </span>
          <span className="text-[11px] font-bold text-brand-emerald-600">SafyEdu SaaS Platform v2.0</span>
        </div>
      </div>
    </div>
  );
}
