'use client';

import React from 'react';
import { Bus, Users, Gauge, AlertTriangle } from 'lucide-react';
import { ActiveFleetBus } from '@/lib/types/fleet';

interface FleetSummaryCardsProps {
  buses: ActiveFleetBus[];
}

export default function FleetSummaryCards({ buses }: FleetSummaryCardsProps) {
  const totalBuses = buses.length;
  const activeBuses = buses.filter(
    (b) => b.status === 'IN_PROGRESS' || (b.location && (b.location.speed ?? 0) > 0)
  ).length;

  const totalStudents = buses.reduce((acc, b) => acc + (b.passengerCount || 0), 0);
  const totalCapacity = buses.reduce((acc, b) => acc + (b.capacity || 0), 0);
  const occupancyPercentage =
    totalCapacity > 0 ? Math.round((totalStudents / totalCapacity) * 100) : 0;

  const movingBuses = buses.filter((b) => (b.location?.speed ?? 0) > 0);
  const avgSpeed =
    movingBuses.length > 0
      ? Math.round(
          movingBuses.reduce((acc, b) => acc + (b.location?.speed ?? 0), 0) /
            movingBuses.length
        )
      : 0;

  const alertBuses = buses.filter(
    (b) => b.status === 'ALERT' || (b.location?.speed ?? 0) > 65
  ).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Active Fleet */}
      <div className="bg-white border border-brand-slate-200 rounded-xl p-4 shadow-sm hover:border-brand-slate-300 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-brand-slate-500">حافلات قيد الخدمة اليوم</span>
          <div className="p-2 rounded-lg bg-brand-emerald-50 text-brand-emerald-600">
            <Bus className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-brand-slate-900 font-numeric">{activeBuses}</span>
          <span className="text-xs text-brand-slate-500 font-numeric">من إجمالي {totalBuses} حافلة</span>
        </div>
        <div className="mt-2 w-full bg-brand-slate-100 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-brand-emerald-500 h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${totalBuses > 0 ? (activeBuses / totalBuses) * 100 : 0}%` }}
          />
        </div>
      </div>

      {/* Card 2: Student Occupancy */}
      <div className="bg-white border border-brand-slate-200 rounded-xl p-4 shadow-sm hover:border-brand-slate-300 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-brand-slate-500">الطلاب على متن الحافلات</span>
          <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-brand-slate-900 font-numeric">{totalStudents}</span>
          <span className="text-xs text-brand-slate-500 font-numeric">سعة {totalCapacity} ({occupancyPercentage}%)</span>
        </div>
        <div className="mt-2 w-full bg-brand-slate-100 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${Math.min(occupancyPercentage, 100)}%` }}
          />
        </div>
      </div>

      {/* Card 3: Average Speed */}
      <div className="bg-white border border-brand-slate-200 rounded-xl p-4 shadow-sm hover:border-brand-slate-300 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-brand-slate-500">متوسط السرعة اللحظية</span>
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
            <Gauge className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-brand-slate-900 font-numeric">{avgSpeed}</span>
          <span className="text-xs font-semibold text-brand-slate-600">كم / ساعة</span>
          <span className="text-xs text-brand-emerald-600 font-medium ms-2 bg-brand-emerald-50 px-1.5 py-0.5 rounded">
            حركة انسيابية
          </span>
        </div>
        <p className="mt-2 text-[11px] text-brand-slate-400">حساب فوري من نبضات GPS المباشرة</p>
      </div>

      {/* Card 4: Alerts */}
      <div className="bg-white border border-brand-slate-200 rounded-xl p-4 shadow-sm hover:border-brand-slate-300 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-brand-slate-500">تنبيهات السرعة والمسار</span>
          <div
            className={`p-2 rounded-lg ${
              alertBuses > 0 ? 'bg-rose-50 text-rose-600' : 'bg-brand-slate-100 text-brand-slate-500'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span
            className={`text-2xl font-bold font-numeric ${
              alertBuses > 0 ? 'text-rose-600' : 'text-brand-slate-900'
            }`}
          >
            {alertBuses}
          </span>
          <span className="text-xs text-brand-slate-500">
            {alertBuses === 0 ? 'لا توجد مخالفات مسجلة' : 'حافلات تحتاج متابعة'}
          </span>
        </div>
        <p className="mt-2 text-[11px] text-brand-slate-400">مراقبة حدود السرعة والوقوف العشوائي</p>
      </div>
    </div>
  );
}
