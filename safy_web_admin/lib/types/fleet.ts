export interface FleetBusLocation {
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  lastUpdated: string;
}

export interface ActiveFleetBus {
  busId: string;
  routeId: string;
  routeName: string;
  vehiclePlate: string;
  capacity: number;
  passengerCount: number;
  status: 'IN_PROGRESS' | 'IDLE' | 'COMPLETED' | 'ALERT' | string;
  driverName?: string;
  driverPhone?: string;
  location?: FleetBusLocation;
  isOnline: boolean;
}

export interface FleetStats {
  totalBuses: number;
  activeBuses: number;
  totalStudentsOnboard: number;
  totalCapacity: number;
  averageSpeedKmH: number;
  alertsCount: number;
}
