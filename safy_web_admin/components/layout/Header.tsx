'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Search, Activity, Wifi } from 'lucide-react';

export default function Header() {
  const [currentTime, setCurrentTime] = useState<string>('');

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

  return (
    <header className="h-16 bg-white border-b border-brand-slate-200 px-6 flex items-center justify-between sticky top-0 z-20 shadow-sm">
      {/* Search Input */}
      <div className="relative w-80">
        <Search className="w-4 h-4 text-brand-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="بحث سريع عن حافلة، سائق، أو طالب..."
          className="w-full h-9 ps-9 pe-4 bg-brand-slate-50 border border-brand-slate-200 rounded-lg text-xs text-brand-slate-900 placeholder:text-brand-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500/20 focus:border-brand-emerald-500 transition-all"
        />
      </div>

      {/* Center / Time Display */}
      <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-brand-slate-600 bg-brand-slate-50 px-3 py-1.5 rounded-lg border border-brand-slate-200/60">
        <span className="w-2 h-2 rounded-full bg-brand-emerald-500 animate-ping" />
        <span>توقيت القاهرة الموحد:</span>
        <span className="font-semibold text-brand-slate-900 font-numeric">{currentTime}</span>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* Connection Status Pill */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-brand-emerald-50 border border-brand-emerald-200 text-brand-emerald-700 text-xs font-semibold">
          <Wifi className="w-3.5 h-3.5 text-brand-emerald-600" />
          <span>خوادم التتبع متصلة</span>
        </div>

        {/* Telemetry Indicator */}
        <div className="p-2 rounded-lg bg-brand-slate-100 text-brand-slate-700 hover:bg-brand-slate-200 transition-colors cursor-pointer" title="نبض الاتصال المباشر">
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
    </header>
  );
}
