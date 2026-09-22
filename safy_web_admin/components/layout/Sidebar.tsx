'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  GraduationCap,
  WalletCards,
  Bus,
  LifeBuoy,
  LogOut,
  ShieldCheck,
  ChevronLeft,
} from 'lucide-react';
import { clearStoredAuthTokens } from '@/lib/api-client';

interface NavItem {
  name: string;
  nameEn: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const navItems: NavItem[] = [
  {
    name: 'لوحة التحكم',
    nameEn: 'Dashboard',
    href: '/',
    icon: LayoutDashboard,
  },
  {
    name: 'الشؤون الأكاديمية',
    nameEn: 'Academics',
    href: '/academics',
    icon: GraduationCap,
  },
  {
    name: 'الإدارة المالية والمقصف',
    nameEn: 'Finance & POS',
    href: '/finance',
    icon: WalletCards,
  },
  {
    name: 'غرفة عمليات الحافلات',
    nameEn: 'Fleet Logistics',
    href: '/logistics/fleet',
    icon: Bus,
    badge: 'مباشر',
  },
  {
    name: 'مركز التذاكر والدعم',
    nameEn: 'Support Tickets',
    href: '/support/tickets',
    icon: LifeBuoy,
    badge: '٤ جديدة',
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  const handleLogout = () => {
    clearStoredAuthTokens();
    window.location.href = '/login';
  };

  return (
    <aside className="w-72 bg-brand-slate-900 text-brand-slate-200 flex flex-col shrink-0 h-screen sticky top-0 border-e border-brand-slate-800 select-none z-30">
      {/* Brand Header */}
      <div className="p-5 border-b border-brand-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-emerald-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-brand-emerald-900/40">
            S
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-white tracking-wide">صفي التعليمية</span>
              <span className="text-[10px] font-semibold font-numeric bg-brand-emerald-500/20 text-brand-emerald-400 px-1.5 py-0.5 rounded border border-brand-emerald-500/30">
                PRO
              </span>
            </div>
            <p className="text-xs text-brand-slate-400">نظام الإدارة المدرسية الموحد</p>
          </div>
        </div>

        {/* Tenant Selector Pill */}
        <div className="mt-4 p-2.5 rounded-lg bg-brand-slate-800/80 border border-brand-slate-700/60 flex items-center justify-between">
          <div className="truncate">
            <p className="text-[11px] text-brand-slate-400 font-medium">الفرع الأكاديمي النشط</p>
            <p className="text-xs font-bold text-white truncate">مدرسة صفي الدولية للغات (التجمع)</p>
          </div>
          <div className="w-2 h-2 rounded-full bg-brand-emerald-500 shrink-0 ms-2 animate-pulse" />
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-brand-slate-400 uppercase">
          أقسام النظام الأساسية
        </div>

        {navItems.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);

          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-brand-emerald-600 text-white shadow-md shadow-brand-emerald-950/50'
                  : 'text-brand-slate-300 hover:bg-brand-slate-800/70 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-5 h-5 transition-transform duration-150 group-hover:scale-110 ${
                    isActive ? 'text-white' : 'text-brand-slate-400 group-hover:text-brand-emerald-400'
                  }`}
                />
                <span>{item.name}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.badge === 'مباشر'
                        ? 'bg-brand-emerald-500/20 text-brand-emerald-400 border border-brand-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                <ChevronLeft
                  className={`w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity ${
                    isActive ? 'opacity-100 text-white' : 'text-brand-slate-500'
                  }`}
                />
              </div>
            </Link>
          );
        })}
      </nav>

      {/* User Session Footer */}
      <div className="p-3 border-t border-brand-slate-800 bg-brand-slate-950/40">
        <div className="p-3 rounded-xl bg-brand-slate-800/60 border border-brand-slate-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5 truncate">
            <div className="w-8 h-8 rounded-lg bg-brand-slate-700 flex items-center justify-center text-white shrink-0 border border-brand-slate-600">
              <ShieldCheck className="w-4 h-4 text-brand-emerald-400" />
            </div>
            <div className="truncate">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-white truncate">أ. طارق عبد الرحمن</p>
              </div>
              <p className="text-[10px] text-brand-slate-400 font-numeric truncate">
                مدير العمليات واللوجستيات
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="تسجيل الخروج"
            className="p-1.5 rounded-lg text-brand-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
