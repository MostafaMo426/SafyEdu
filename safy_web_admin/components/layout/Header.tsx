'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Search, Activity, Wifi, ChevronDown, Building2, Check } from 'lucide-react';
import { useAppStore, Tenant } from '@/stores/use-app-store';
import {
  setStoredAuthTokens,
  getStoredAccessToken,
  getStoredRefreshToken,
} from '@/lib/api-client';

// ── Seeded tenant list for Super Admin switcher (fallback data) ──────────────
const MOCK_TENANTS: Tenant[] = [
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
];

export default function Header() {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [tenantDropdownOpen, setTenantDropdownOpen] = useState(false);

  const { activeTenantId, activeTenantName, availableTenants, setActiveTenant, setAvailableTenants } =
    useAppStore();

  // Seed tenants on mount
  useEffect(() => {
    if (availableTenants.length === 0) {
      setAvailableTenants(MOCK_TENANTS);
      setActiveTenant(MOCK_TENANTS[0]);
    }
  }, [availableTenants.length, setAvailableTenants, setActiveTenant]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        new Intl.DateTimeFormat('ar-EG', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }).format(now)
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleTenantSwitch = (tenant: Tenant) => {
    setActiveTenant(tenant);
    // Update tenant ID in secure storage — this will be picked up by the Axios interceptor
    const accessToken = getStoredAccessToken();
    const refreshToken = getStoredRefreshToken();
    if (accessToken) {
      setStoredAuthTokens(accessToken, refreshToken || undefined, tenant.tenantId);
    }
    setTenantDropdownOpen(false);
  };

  const activeTenantsDisplay = availableTenants.find((t) => t.tenantId === activeTenantId);

  return (
    <header className="h-16 bg-white border-b border-brand-slate-200 px-6 flex items-center justify-between sticky top-0 z-20 shadow-sm">
      {/* Search Input */}
      <div className="relative w-72">
        <Search className="w-4 h-4 text-brand-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="بحث سريع عن طالب، سائق، أو تذكرة..."
          className="w-full h-9 ps-9 pe-4 bg-brand-slate-50 border border-brand-slate-200 rounded-lg text-xs text-brand-slate-900 placeholder:text-brand-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 transition-all"
        />
      </div>

      {/* Center: Super Admin Tenant Switcher */}
      <div className="relative">
        <button
          onClick={() => setTenantDropdownOpen((o) => !o)}
          className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-brand-slate-200 bg-white hover:bg-brand-slate-50 transition-all shadow-sm text-start group"
        >
          <div className="w-7 h-7 rounded-lg bg-brand-slate-900 text-brand-emerald-400 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0 max-w-[260px]">
            <div className="flex items-center gap-1.5">
              <p className="text-[11px] font-bold text-brand-slate-500 truncate">الفرع النشط (SUPERADMIN)</p>
              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold shrink-0">
                انتحال هوية
              </span>
            </div>
            <p className="text-xs font-bold text-brand-slate-900 truncate">
              {activeTenantsDisplay?.schoolName ?? 'اختر فرعاً...'}
            </p>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-brand-slate-400 shrink-0 transition-transform ${
              tenantDropdownOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {/* Dropdown Panel */}
        {tenantDropdownOpen && (
          <div className="absolute top-full start-0 mt-2 w-[340px] bg-white border border-brand-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
            <div className="p-3 bg-brand-slate-50 border-b border-brand-slate-200">
              <p className="text-xs font-bold text-brand-slate-800">
                تبديل الفرع المدرسي (وضع SUPERADMIN)
              </p>
              <p className="text-[11px] text-brand-slate-500 mt-0.5">
                يؤدي اختيار فرع إلى تحديث رأس x-tenant-id في جميع طلبات API
              </p>
            </div>

            <div className="divide-y divide-brand-slate-100 max-h-72 overflow-y-auto">
              {availableTenants.map((tenant) => {
                const isActive = tenant.tenantId === activeTenantId;
                return (
                  <button
                    key={tenant.tenantId}
                    onClick={() => handleTenantSwitch(tenant)}
                    className={`w-full px-4 py-3 text-start flex items-center justify-between gap-3 hover:bg-brand-slate-50 transition-colors ${
                      isActive ? 'bg-brand-emerald-50' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-brand-slate-900 truncate">
                          {tenant.schoolName}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                            tenant.status === 'ACTIVE'
                              ? 'bg-brand-emerald-50 text-brand-emerald-700 border border-brand-emerald-200'
                              : tenant.status === 'TRIAL'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {tenant.status === 'ACTIVE' ? 'نشط' : tenant.status === 'TRIAL' ? 'تجريبي' : 'موقوف'}
                        </span>
                      </div>
                      <p className="text-[11px] text-brand-slate-500 font-numeric mt-0.5">
                        {tenant.totalStudents.toLocaleString('ar-EG')} طالب · {tenant.city}
                      </p>
                    </div>
                    {isActive && <Check className="w-4 h-4 text-brand-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* Time Display */}
        <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-brand-slate-600 bg-brand-slate-50 px-3 py-1.5 rounded-lg border border-brand-slate-200/60">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-emerald-500 animate-ping" />
          <span className="font-semibold text-brand-slate-900 font-numeric">{currentTime}</span>
        </div>

        {/* Connection Status */}
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-brand-emerald-50 border border-brand-emerald-200 text-brand-emerald-700 text-xs font-semibold">
          <Wifi className="w-3.5 h-3.5 text-brand-emerald-600" />
          <span className="hidden sm:inline">متصل</span>
        </div>

        {/* Activity */}
        <div
          className="p-2 rounded-lg bg-brand-slate-100 text-brand-slate-700 hover:bg-brand-slate-200 transition-colors cursor-pointer"
          title="نبض الاتصال المباشر"
        >
          <Activity className="w-4 h-4 text-brand-emerald-600" />
        </div>

        {/* Notifications */}
        <button
          className="relative p-2 rounded-lg bg-brand-slate-100 text-brand-slate-700 hover:bg-brand-slate-200 transition-colors"
          title="الإشعارات والتنبيهات"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute -top-1 -end-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center font-numeric">
            ٣
          </span>
        </button>
      </div>

      {/* Click-away overlay */}
      {tenantDropdownOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setTenantDropdownOpen(false)}
        />
      )}
    </header>
  );
}
