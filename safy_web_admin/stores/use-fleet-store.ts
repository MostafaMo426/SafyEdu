import { create } from 'zustand';

export type FleetFilter = 'ALL' | 'IN_PROGRESS' | 'IDLE' | 'ALERT';
export type ViewMode = 'split' | 'map' | 'table';

interface FleetState {
  selectedBusId: string | null;
  hoveredBusId: string | null;
  activeFilter: FleetFilter;
  searchQuery: string;
  viewMode: ViewMode;

  setSelectedBusId: (busId: string | null) => void;
  setHoveredBusId: (busId: string | null) => void;
  setActiveFilter: (filter: FleetFilter) => void;
  setSearchQuery: (query: string) => void;
  setViewMode: (mode: ViewMode) => void;
  resetFilters: () => void;
}

export const useFleetStore = create<FleetState>((set) => ({
  selectedBusId: null,
  hoveredBusId: null,
  activeFilter: 'ALL',
  searchQuery: '',
  viewMode: 'split',

  setSelectedBusId: (busId) => set({ selectedBusId: busId }),
  setHoveredBusId: (busId) => set({ hoveredBusId: busId }),
  setActiveFilter: (activeFilter) => set({ activeFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setViewMode: (viewMode) => set({ viewMode }),
  resetFilters: () => set({ activeFilter: 'ALL', searchQuery: '', selectedBusId: null }),
}));
