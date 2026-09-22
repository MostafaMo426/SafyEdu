'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import {
  Bus,
  RefreshCw,
  SlidersHorizontal,
  Map as MapIcon,
  Table as TableIcon,
  Columns,
  Radio,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { ActiveFleetBus } from '@/lib/types/fleet';
import { useFleetStore } from '@/stores/use-fleet-store';
import FleetSummaryCards from '@/components/fleet/FleetSummaryCards';
import FleetTable from '@/components/fleet/FleetTable';

// Dynamically import MapLibre component to avoid SSR errors
const FleetMap = dynamic(() => import('@/components/fleet/FleetMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[540px] bg-brand-slate-100 rounded-2xl flex flex-col items-center justify-center border border-brand-slate-200 animate-pulse">
      <Bus className="w-12 h-12 text-brand-slate-400 mb-2 animate-bounce" />
      <p className="text-sm font-bold text-brand-slate-600">جاري تحميل خريطة الأسطول المباشرة (OpenStreetMap)...</p>
      <p className="text-xs text-brand-slate-400 mt-1">تجهيز محرك الرسوميات WebGL ومواقع الحافلات</p>
    </div>
  ),
});

// Seeded active fleet fallback data modeled from Backend Phase 2
const fallbackFleet: ActiveFleetBus[] = [
  {
    busId: 'bus-001',
    routeId: 'route-cairo-01',
    routeName: 'خط التجمع الخامس — الرحاب (حافلة رقم ١)',
    vehiclePlate: 'ب ر ق ٤ ٩ ٢',
    capacity: 40,
    passengerCount: 28,
    status: 'IN_PROGRESS',
    driverName: 'عم إبراهيم الشناوي',
    driverPhone: '+201012345671',
    isOnline: true,
    location: {
      latitude: 30.0284,
      longitude: 31.4385,
      speed: 48.5,
      heading: 95,
      lastUpdated: new Date().toISOString(),
    },
  },
  {
    busId: 'bus-002',
    routeId: 'route-cairo-02',
    routeName: 'خط المعادي — زهراء المعادي (حافلة رقم ٧)',
    vehiclePlate: 'س ط ع ٧ ١ ٨',
    capacity: 35,
    passengerCount: 24,
    status: 'IN_PROGRESS',
    driverName: 'أ. محمود الدسوقي',
    driverPhone: '+201012345672',
    isOnline: true,
    location: {
      latitude: 29.9602,
      longitude: 31.2569,
      speed: 42.0,
      heading: 180,
      lastUpdated: new Date().toISOString(),
    },
  },
  {
    busId: 'bus-003',
    routeId: 'route-cairo-03',
    routeName: 'خط مدينة نصر — مصر الجديدة (حافلة رقم ١٢)',
    vehiclePlate: 'ن م ر ٥ ٥ ٣',
    capacity: 45,
    passengerCount: 39,
    status: 'ALERT', // Speed alert
    driverName: 'كابتن حسام عبد الله',
    driverPhone: '+201012345673',
    isOnline: true,
    location: {
      latitude: 30.0626,
      longitude: 31.3361,
      speed: 72.0, // Alert: speed > 65
      heading: 45,
      lastUpdated: new Date().toISOString(),
    },
  },
  {
    busId: 'bus-004',
    routeId: 'route-cairo-04',
    routeName: 'خط الشيخ زايد — السادس من أكتوبر (حافلة رقم ٩)',
    vehiclePlate: 'أ ب ج ٩ ٠ ١',
    capacity: 40,
    passengerCount: 0,
    status: 'IDLE',
    driverName: 'أ. عصام رضوان',
    driverPhone: '+201012345674',
    isOnline: false,
    location: {
      latitude: 30.0211,
      longitude: 30.9839,
      speed: 0,
      heading: 0,
      lastUpdated: new Date(Date.now() - 25 * 60000).toISOString(),
    },
  },
  {
    busId: 'bus-005',
    routeId: 'route-cairo-05',
    routeName: 'خط الشروق — مدينتي (حافلة رقم ٣)',
    vehiclePlate: 'ط ر ق ٨ ٨ ٤',
    capacity: 30,
    passengerCount: 22,
    status: 'IN_PROGRESS',
    driverName: 'عم سامي منصور',
    driverPhone: '+201012345675',
    isOnline: true,
    location: {
      latitude: 30.1198,
      longitude: 31.6322,
      speed: 55.4,
      heading: 270,
      lastUpdated: new Date().toISOString(),
    },
  },
  {
    busId: 'bus-006',
    routeId: 'route-cairo-06',
    routeName: 'خط المقطم — الهضبة الوسطى (حافلة رقم ٥)',
    vehiclePlate: 'م ن هـ ٣ ٤ ٢',
    capacity: 35,
    passengerCount: 31,
    status: 'IN_PROGRESS',
    driverName: 'أ. عادل لطفي',
    driverPhone: '+201012345676',
    isOnline: true,
    location: {
      latitude: 30.0076,
      longitude: 31.3039,
      speed: 38.0,
      heading: 120,
      lastUpdated: new Date().toISOString(),
    },
  },
];

export default function FleetControlRoomPage() {
  const { viewMode, setViewMode } = useFleetStore();

  // Query Backend endpoint: GET /api/v1/logistics/active-fleet
  const {
    data: fleetData,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['active-fleet'],
    queryFn: async () => {
      try {
        const response = await apiClient.get<ActiveFleetBus[]>('/logistics/active-fleet');
        if (Array.isArray(response.data) && response.data.length > 0) {
          return response.data;
        }
        return fallbackFleet;
      } catch {
        // Return seeded fallback data when backend is not listening
        return fallbackFleet;
      }
    },
    refetchInterval: 5000, // Poll every 5 seconds as specified in Phase 2
  });

  const buses = useMemo(() => fleetData || fallbackFleet, [fleetData]);

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Control Room Header & View Switches */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-slate-900 text-brand-emerald-400 flex items-center justify-center shadow">
              <Bus className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-brand-slate-900">
                  غرفة عمليات أسطول الحافلات المدرسية
                </h1>
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-emerald-50 text-brand-emerald-700 border border-brand-emerald-200">
                  <Radio className="w-3 h-3 text-brand-emerald-600 animate-pulse" />
                  <span>تتبع حي مباشر</span>
                </span>
              </div>
              <p className="text-xs text-brand-slate-500 mt-0.5">
                نظام المراقبة اللوجستية، السرعة الآنية، ونسب إشغال الطلاب المدعوم بتقنية Redis MGET
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls & View Mode Buttons */}
        <div className="flex items-center gap-2.5 self-end md:self-auto">
          {/* View Mode Toggle */}
          <div className="flex items-center p-1 bg-brand-slate-100 rounded-xl border border-brand-slate-200">
            <button
              onClick={() => setViewMode('split')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'split'
                  ? 'bg-white text-brand-slate-900 shadow-sm'
                  : 'text-brand-slate-600 hover:text-brand-slate-900'
              }`}
              title="عرض مقسم: خريطة وجدول"
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">مقسم</span>
            </button>

            <button
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'map'
                  ? 'bg-white text-brand-slate-900 shadow-sm'
                  : 'text-brand-slate-600 hover:text-brand-slate-900'
              }`}
              title="الخريطة فقط"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">الخريطة</span>
            </button>

            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'table'
                  ? 'bg-white text-brand-slate-900 shadow-sm'
                  : 'text-brand-slate-600 hover:text-brand-slate-900'
              }`}
              title="الجدول فقط"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">الجدول</span>
            </button>
          </div>

          {/* Manual Refresh Button */}
          <button
            onClick={() => refetch()}
            disabled={isLoading || isRefetching}
            className="px-3 py-2 bg-white border border-brand-slate-200 hover:bg-brand-slate-50 text-brand-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
            title="تحديث البيانات فوراً"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-brand-slate-500 ${
                isLoading || isRefetching ? 'animate-spin text-brand-emerald-600' : ''
              }`}
            />
            <span className="hidden sm:inline">تحديث</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <FleetSummaryCards buses={buses} />

      {/* Main Viewport Container */}
      <div className="space-y-6">
        {/* Split View */}
        {viewMode === 'split' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Map Container (7 cols) */}
            <div className="xl:col-span-7 flex flex-col">
              <FleetMap buses={buses} className="h-[520px] xl:h-[600px]" />
            </div>

            {/* Table Container (5 cols) */}
            <div className="xl:col-span-5 flex flex-col">
              <FleetTable buses={buses} />
            </div>
          </div>
        )}

        {/* Map-Only View */}
        {viewMode === 'map' && (
          <div className="w-full">
            <FleetMap buses={buses} className="h-[750px]" />
          </div>
        )}

        {/* Table-Only View */}
        {viewMode === 'table' && (
          <div className="w-full">
            <FleetTable buses={buses} />
          </div>
        )}
      </div>
    </div>
  );
}
