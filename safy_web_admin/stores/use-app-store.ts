import { create } from 'zustand';

export interface Tenant {
  tenantId: string;
  schoolName: string;
  schoolNameEn: string;
  totalStudents: number;
  totalTeachers: number;
  status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL';
  plan: 'STANDARD' | 'PRO' | 'ENTERPRISE';
  city: string;
  joinedAt: string;
}

interface AppState {
  // Tenant Switcher (Super Admin)
  activeTenantId: string | null;
  activeTenantName: string | null;
  availableTenants: Tenant[];

  setActiveTenant: (tenant: Tenant | null) => void;
  setAvailableTenants: (tenants: Tenant[]) => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeTenantId: null,
  activeTenantName: null,
  availableTenants: [],

  setActiveTenant: (tenant) =>
    set({
      activeTenantId: tenant?.tenantId ?? null,
      activeTenantName: tenant?.schoolName ?? null,
    }),

  setAvailableTenants: (tenants) => set({ availableTenants: tenants }),
}));
