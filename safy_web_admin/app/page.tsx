import React from 'react';
import Link from 'next/link';
import {
  Bus,
  Users,
  WalletCards,
  GraduationCap,
  LifeBuoy,
  ArrowLeft,
  Activity,
  CheckCircle2,
  Clock,
  TrendingUp,
  Film,
} from 'lucide-react';

export default function AdminDashboardPage() {
  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-brand-slate-900 to-brand-slate-800 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="absolute end-0 top-0 w-96 h-full bg-brand-emerald-500/10 -skew-x-12 pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold font-numeric bg-brand-emerald-500/20 text-brand-emerald-400 px-2 py-0.5 rounded border border-brand-emerald-500/30">
                العام الأكاديمي ٢٠٢٦ - ٢٠٢٧
              </span>
              <span className="text-xs text-brand-slate-400">الفصل الدراسي الأول</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">
              مرحباً بك في منصة العمليات والإدارة المركزية — SafyEdu
            </h1>
            <p className="text-xs text-brand-slate-300 mt-1 max-w-2xl leading-relaxed">
              مركز التحكم الموحد للمدارس الدولية والخاصة: متابعة خطوط الحافلات الحية، محافظ المقصف الإلكترونية، رصد درجات الطلاب، استوديو المحتوى المشفر، وتذاكر أولياء الأمور.
            </p>
          </div>

          <Link
            href="/logistics/fleet"
            className="self-start md:self-auto px-4 py-2.5 bg-brand-emerald-600 hover:bg-brand-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-brand-emerald-950/40 transition-all group"
          >
            <span>فتح غرفة عمليات الحافلات</span>
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          </Link>
        </div>
      </div>

      {/* Primary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Students */}
        <div className="bg-white border border-brand-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brand-slate-500">إجمالي الطلاب المقيدين</span>
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-brand-slate-900 font-numeric">١,٤٨٢</span>
            <span className="text-xs font-bold text-brand-emerald-600 flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" />
              <span>+١٢٪ نمو</span>
            </span>
          </div>
          <p className="text-[11px] text-brand-slate-400 mt-1">موزعين على الأقسام البريطاني والأمريكي والوطني</p>
        </div>

        {/* Card 2: Active Fleet */}
        <Link
          href="/logistics/fleet"
          className="bg-white border border-brand-slate-200 hover:border-brand-emerald-500 rounded-2xl p-5 shadow-sm transition-all block group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brand-slate-500 group-hover:text-brand-emerald-600 transition-colors">
              حافلات قيد التشغيل
            </span>
            <div className="p-2.5 rounded-xl bg-brand-emerald-50 text-brand-emerald-600">
              <Bus className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-brand-slate-900 font-numeric">١٤ / ١٦</span>
            <span className="text-xs font-bold text-brand-emerald-600">مباشر</span>
          </div>
          <p className="text-[11px] text-brand-slate-400 mt-1">متوسط الانضباط الزمني للمسارات ٩٨.٤٪</p>
        </Link>

        {/* Card 3: Finance / Canteen */}
        <Link
          href="/finance"
          className="bg-white border border-brand-slate-200 hover:border-brand-emerald-500 rounded-2xl p-5 shadow-sm transition-all block group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brand-slate-500 group-hover:text-brand-emerald-600 transition-colors">
              إيرادات المقصف اليومية
            </span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <WalletCards className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-1.5 font-numeric">
            <span className="text-3xl font-extrabold text-brand-slate-900">٣٤,٥٢٠</span>
            <span className="text-xs font-bold text-brand-slate-600">ج.م</span>
          </div>
          <p className="text-[11px] text-brand-slate-400 mt-1">معاملات عبر أساور وبطاقات NFC المدرسية</p>
        </Link>

        {/* Card 4: Support Tickets */}
        <Link
          href="/support"
          className="bg-white border border-brand-slate-200 hover:border-brand-emerald-500 rounded-2xl p-5 shadow-sm transition-all block group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brand-slate-500 group-hover:text-brand-emerald-600 transition-colors">
              تذاكر أولياء الأمور المفتوحة
            </span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
              <LifeBuoy className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-600 font-numeric">٤</span>
            <span className="text-xs font-bold text-brand-slate-500">تذاكر معلقة</span>
          </div>
          <p className="text-[11px] text-brand-slate-400 mt-1">متوسط زمن الاستجابة: ١٤ دقيقة</p>
        </Link>
      </div>

      {/* Quick Launchpad — All Active Modules */}
      <div>
        <h2 className="text-base font-bold text-brand-slate-900 mb-3">
          الوصول السريع إلى وحدات النظام
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Module 1: Fleet Logistics */}
          <Link
            href="/logistics/fleet"
            className="group bg-white border border-brand-slate-200 hover:border-brand-emerald-500 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-brand-slate-900 text-brand-emerald-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Bus className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-brand-slate-900 group-hover:text-brand-emerald-600 transition-colors">
                غرفة عمليات أسطول الحافلات
              </h3>
              <p className="text-xs text-brand-slate-500 mt-1 leading-relaxed">
                تتبع الحافلات المدرسية عبر MapLibre و OpenStreetMap مع رصد السرعات والإشغال لحظياً.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-brand-slate-100 flex items-center justify-between text-xs font-bold text-brand-emerald-600">
              <span>فتح غرفة العمليات</span>
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            </div>
          </Link>

          {/* Module 2: Academics */}
          <Link
            href="/academics"
            className="group bg-white border border-brand-slate-200 hover:border-brand-emerald-500 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-brand-slate-900 text-purple-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-brand-slate-900 group-hover:text-brand-emerald-600 transition-colors">
                الشؤون الأكاديمية والاحتياط
              </h3>
              <p className="text-xs text-brand-slate-500 mt-1 leading-relaxed">
                دفتر درجات المسارات (IGCSE, American, National) وجدول حصص الاحتياط السريعة.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-brand-slate-100 flex items-center justify-between text-xs font-bold text-brand-emerald-600">
              <span>فتح السجل الأكاديمي</span>
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            </div>
          </Link>

          {/* Module 3: Finance */}
          <Link
            href="/finance"
            className="group bg-white border border-brand-slate-200 hover:border-brand-emerald-500 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-brand-slate-900 text-amber-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <WalletCards className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-brand-slate-900 group-hover:text-brand-emerald-600 transition-colors">
                المالية وحسابات المقصف
              </h3>
              <p className="text-xs text-brand-slate-500 mt-1 leading-relaxed">
                شحن محافظ Paymob/فوري، فحص مشتريات بطاقات المقصف والتحقق من قيود الحساسية.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-brand-slate-100 flex items-center justify-between text-xs font-bold text-brand-emerald-600">
              <span>فتح الحسابات والمقصف</span>
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            </div>
          </Link>

          {/* Module 4: Content Studio */}
          <Link
            href="/content"
            className="group bg-white border border-brand-slate-200 hover:border-brand-emerald-500 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-brand-slate-900 text-brand-emerald-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Film className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-brand-slate-900 group-hover:text-brand-emerald-600 transition-colors">
                استوديو المحتوى و DRM
              </h3>
              <p className="text-xs text-brand-slate-500 mt-1 leading-relaxed">
                رفع محاضرات الفيديو المشفرة (HLS/AES-128) والكتب الرقمية المحمية بالعلامة المائية.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-brand-slate-100 flex items-center justify-between text-xs font-bold text-brand-emerald-600">
              <span>فتح استوديو المحتوى</span>
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

