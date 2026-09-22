'use client';

import React from 'react';
import {
  Search,
  Filter,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Clock,
  Phone,
  ArrowUpRight,
} from 'lucide-react';
import { ActiveFleetBus } from '@/lib/types/fleet';
import { useFleetStore, FleetFilter } from '@/stores/use-fleet-store';
import { formatDateTime } from '@/lib/utils';

interface FleetTableProps {
  buses: ActiveFleetBus[];
}

export default function FleetTable({ buses }: FleetTableProps) {
  const {
    selectedBusId,
    setSelectedBusId,
    activeFilter,
    setActiveFilter,
    searchQuery,
    setSearchQuery,
  } = useFleetStore();

  // Filter and search logic
  const filteredBuses = buses.filter((bus) => {
    // Category filter
    if (activeFilter === 'IN_PROGRESS' && bus.status !== 'IN_PROGRESS') return false;
    if (activeFilter === 'IDLE' && bus.status === 'IN_PROGRESS') return false;
    if (activeFilter === 'ALERT' && bus.status !== 'ALERT' && (bus.location?.speed ?? 0) <= 65)
      return false;

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchPlate = bus.vehiclePlate.toLowerCase().includes(q);
      const matchRoute = bus.routeName.toLowerCase().includes(q);
      const matchDriver = (bus.driverName ?? '').toLowerCase().includes(q);
      return matchPlate || matchRoute || matchDriver;
    }

    return true;
  });

  return (
    <div className="bg-white border border-brand-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Table Toolbar */}
      <div className="p-4 border-b border-brand-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-brand-slate-50/50">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(
            [
              { key: 'ALL', label: 'كافة الحافلات', count: buses.length },
              {
                key: 'IN_PROGRESS',
                label: 'في المسار',
                count: buses.filter((b) => b.status === 'IN_PROGRESS').length,
              },
              {
                key: 'IDLE',
                label: 'متوقفة',
                count: buses.filter((b) => b.status !== 'IN_PROGRESS').length,
              },
              {
                key: 'ALERT',
                label: 'تنبيهات',
                count: buses.filter(
                  (b) => b.status === 'ALERT' || (b.location?.speed ?? 0) > 65
                ).length,
              },
            ] as const
          ).map((filter) => (
            <button
              key={filter.key}
              onClick={() => setActiveFilter(filter.key as FleetFilter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeFilter === filter.key
                  ? 'bg-brand-slate-900 text-white shadow-sm'
                  : 'bg-white text-brand-slate-600 hover:bg-brand-slate-100 border border-brand-slate-200'
              }`}
            >
              <span>{filter.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-numeric ${
                  activeFilter === filter.key
                    ? 'bg-white/20 text-white'
                    : 'bg-brand-slate-100 text-brand-slate-500'
                }`}
              >
                {filter.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-brand-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="فلترة باللوحة، الخط، أو السائق..."
            className="w-full h-8 ps-8 pe-3 bg-white border border-brand-slate-200 rounded-lg text-xs text-brand-slate-800 placeholder:text-brand-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-emerald-500 focus:border-brand-emerald-500"
          />
        </div>
      </div>

      {/* High-density Data Table */}
      <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
        <table className="w-full text-start text-xs border-collapse">
          {/* Sticky Header */}
          <thead className="sticky top-0 bg-brand-slate-100/90 backdrop-blur-sm border-b border-brand-slate-200 text-brand-slate-600 font-bold z-10 select-none">
            <tr>
              <th className="py-3 px-4 text-start">لوحة الحافلة</th>
              <th className="py-3 px-4 text-start">المسار والخط</th>
              <th className="py-3 px-4 text-start">السائق</th>
              <th className="py-3 px-4 text-start font-numeric">السرعة اللحظية</th>
              <th className="py-3 px-4 text-start">الحالة</th>
              <th className="py-3 px-4 text-start min-w-[150px]">نسبة الإشغال</th>
              <th className="py-3 px-4 text-start">آخر إشارة GPS</th>
              <th className="py-3 px-4 text-center">إجراء</th>
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-brand-slate-100">
            {filteredBuses.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-brand-slate-400">
                  <Filter className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="font-semibold text-sm">لا توجد حافلات مطابقة لخيارات الفلترة</p>
                  <p className="text-xs mt-1">يرجى تعديل معايير البحث أو اختيار قسم آخر</p>
                </td>
              </tr>
            ) : (
              filteredBuses.map((bus) => {
                const isSelected = bus.busId === selectedBusId;
                const speed = bus.location?.speed ?? 0;
                const isSpeeding = speed > 65;
                const occupancy = Math.round((bus.passengerCount / bus.capacity) * 100);

                return (
                  <tr
                    key={bus.busId}
                    onClick={() => setSelectedBusId(bus.busId)}
                    className={`cursor-pointer transition-colors group ${
                      isSelected
                        ? 'bg-brand-emerald-50/70 border-s-4 border-s-brand-emerald-600'
                        : 'hover:bg-brand-slate-50/80'
                    }`}
                  >
                    {/* Plate */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-2.5 h-2.5 rounded-full ${
                            bus.status === 'IN_PROGRESS'
                              ? 'bg-brand-emerald-500 animate-pulse'
                              : 'bg-brand-slate-300'
                          }`}
                        />
                        <span className="font-bold text-brand-slate-900 font-numeric tracking-wide bg-brand-slate-100 px-2 py-0.5 rounded border border-brand-slate-200">
                          {bus.vehiclePlate}
                        </span>
                      </div>
                    </td>

                    {/* Route */}
                    <td className="py-3 px-4 whitespace-nowrap font-medium text-brand-slate-800">
                      {bus.routeName}
                    </td>

                    {/* Driver */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-brand-slate-800 font-semibold">
                        {bus.driverName || 'غير مسجل'}
                      </div>
                      {bus.driverPhone && (
                        <div className="text-[11px] text-brand-slate-400 font-numeric flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-brand-emerald-600" />
                          <span>{bus.driverPhone}</span>
                        </div>
                      )}
                    </td>

                    {/* Speed */}
                    <td className="py-3 px-4 whitespace-nowrap font-numeric">
                      <span
                        className={`font-bold text-sm ${
                          isSpeeding
                            ? 'text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded'
                            : speed > 0
                            ? 'text-brand-emerald-700'
                            : 'text-brand-slate-400'
                        }`}
                      >
                        {speed}
                      </span>{' '}
                      <span className="text-[10px] text-brand-slate-400">كم/س</span>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {bus.status === 'IN_PROGRESS' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-emerald-50 text-brand-emerald-700 border border-brand-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-brand-emerald-600" />
                          <span>في المسار</span>
                        </span>
                      ) : bus.status === 'ALERT' || isSpeeding ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <AlertCircle className="w-3 h-3 text-rose-600" />
                          <span>تجاوز سرعة</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-slate-100 text-brand-slate-600 border border-brand-slate-200">
                          <span>متوقفة</span>
                        </span>
                      )}
                    </td>

                    {/* Occupancy Progress */}
                    <td className="py-3 px-4 whitespace-nowrap min-w-[150px]">
                      <div className="flex items-center justify-between text-[11px] font-numeric mb-1">
                        <span className="font-semibold text-brand-slate-800">
                          {bus.passengerCount} / {bus.capacity}
                        </span>
                        <span className="text-brand-slate-400">{occupancy}%</span>
                      </div>
                      <div className="w-full bg-brand-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-1.5 rounded-full ${
                            occupancy > 90
                              ? 'bg-amber-500'
                              : occupancy > 0
                              ? 'bg-brand-emerald-500'
                              : 'bg-brand-slate-300'
                          }`}
                          style={{ width: `${Math.min(occupancy, 100)}%` }}
                        />
                      </div>
                    </td>

                    {/* Last Telemetry Ping */}
                    <td className="py-3 px-4 whitespace-nowrap font-numeric text-brand-slate-500">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-brand-slate-400" />
                        <span>
                          {bus.location
                            ? formatDateTime(bus.location.lastUpdated)
                            : 'غير متوفر'}
                        </span>
                      </div>
                    </td>

                    {/* Action Button */}
                    <td className="py-3 px-4 whitespace-nowrap text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedBusId(bus.busId);
                        }}
                        className={`p-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                          isSelected
                            ? 'bg-brand-emerald-600 text-white border-brand-emerald-600 shadow-sm'
                            : 'bg-white text-brand-slate-700 border-brand-slate-200 hover:bg-brand-slate-100'
                        }`}
                        title="تتبع على الخريطة"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>تحديد</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-brand-slate-200 bg-brand-slate-50/60 flex items-center justify-between text-xs text-brand-slate-500">
        <span className="font-numeric">عرض {filteredBuses.length} من أصل {buses.length} حافلة</span>
        <span className="flex items-center gap-1 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-brand-emerald-500" />
          <span>تحديث مباشر عبر Redis MGET كل ٥ ثوانٍ</span>
        </span>
      </div>
    </div>
  );
}
