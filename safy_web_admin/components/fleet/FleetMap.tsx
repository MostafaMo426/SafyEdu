'use client';

import React, { useMemo, useState } from 'react';
import Map, {
  Marker,
  Popup,
  NavigationControl,
  FullscreenControl,
  MapRef,
} from 'react-map-gl/maplibre';
import maplibregl from 'maplibre-gl';
import { Bus, Users, Gauge, Phone, Navigation, Clock } from 'lucide-react';
import { ActiveFleetBus } from '@/lib/types/fleet';
import { useFleetStore } from '@/stores/use-fleet-store';
import { formatDateTime } from '@/lib/utils';

interface FleetMapProps {
  buses: ActiveFleetBus[];
  className?: string;
}

export default function FleetMap({ buses, className = 'h-[540px]' }: FleetMapProps) {
  const mapRef = React.useRef<MapRef>(null);
  const { selectedBusId, setSelectedBusId } = useFleetStore();
  const [hoveredBus, setHoveredBus] = useState<ActiveFleetBus | null>(null);

  // Cairo center default
  const defaultViewState = {
    latitude: 30.0444,
    longitude: 31.2357,
    zoom: 11.8,
  };

  // Zero-cost OpenStreetMap raster style (No Mapbox Token required)
  const mapStyle: maplibregl.StyleSpecification = useMemo(
    () => ({
      version: 8,
      sources: {
        'osm-raster': {
          type: 'raster',
          tiles: [
            'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
            'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
            'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png',
          ],
          tileSize: 256,
          attribution: '&copy; OpenStreetMap Contributors',
        },
      },
      layers: [
        {
          id: 'osm-layer',
          type: 'raster',
          source: 'osm-raster',
          minzoom: 0,
          maxzoom: 19,
        },
      ],
    }),
    []
  );

  // Selected bus detail object
  const activePopupBus = useMemo(() => {
    return (
      hoveredBus ||
      (selectedBusId ? buses.find((b) => b.busId === selectedBusId) : null)
    );
  }, [hoveredBus, selectedBusId, buses]);

  // Center on selected bus when changed
  React.useEffect(() => {
    if (selectedBusId && mapRef.current) {
      const bus = buses.find((b) => b.busId === selectedBusId);
      if (bus?.location) {
        mapRef.current.flyTo({
          center: [bus.location.longitude, bus.location.latitude],
          zoom: 14,
          duration: 1200,
        });
      }
    }
  }, [selectedBusId, buses]);

  return (
    <div className={`relative w-full rounded-2xl overflow-hidden border border-brand-slate-200 shadow-sm ${className}`}>
      <Map
        ref={mapRef}
        initialViewState={defaultViewState}
        style={{ width: '100%', height: '100%' }}
        mapStyle={mapStyle}
        mapLib={maplibregl}
        attributionControl={false}
      >
        <NavigationControl position="bottom-left" showCompass showZoom />
        <FullscreenControl position="bottom-left" />

        {/* Bus Markers */}
        {buses.map((bus) => {
          if (!bus.location) return null;

          const isSelected = bus.busId === selectedBusId;
          const isMoving = (bus.location.speed ?? 0) > 0;
          const isAlert = bus.status === 'ALERT' || (bus.location.speed ?? 0) > 65;

          // Pin colors based on state
          const markerColor = isAlert
            ? 'bg-rose-600 border-white'
            : isMoving
            ? 'bg-brand-emerald-600 border-white'
            : 'bg-brand-slate-800 border-brand-slate-300';

          return (
            <Marker
              key={bus.busId}
              latitude={bus.location.latitude}
              longitude={bus.location.longitude}
              anchor="center"
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                setSelectedBusId(bus.busId);
              }}
            >
              <div
                className="relative cursor-pointer group"
                onMouseEnter={() => setHoveredBus(bus)}
                onMouseLeave={() => setHoveredBus(null)}
              >
                {/* Ping Radar Animation if moving */}
                {isMoving && (
                  <span className="absolute -inset-2 rounded-full bg-brand-emerald-500/30 animate-ping" />
                )}

                {/* Marker Body */}
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-white shadow-xl border-2 transition-all duration-200 ${markerColor} ${
                    isSelected ? 'ring-4 ring-brand-emerald-400 scale-125 z-20' : 'group-hover:scale-110'
                  }`}
                  style={{
                    transform: bus.location.heading
                      ? `rotate(${bus.location.heading}deg)`
                      : undefined,
                  }}
                >
                  <Bus className="w-5 h-5 drop-shadow" />
                </div>

                {/* Micro Label under Marker */}
                <div className="absolute -bottom-5 start-1/2 -translate-x-1/2 whitespace-nowrap bg-brand-slate-900/90 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow pointer-events-none font-numeric">
                  {bus.vehiclePlate}
                </div>
              </div>
            </Marker>
          );
        })}

        {/* Interactive Popup Tooltip */}
        {activePopupBus && activePopupBus.location && (
          <Popup
            latitude={activePopupBus.location.latitude}
            longitude={activePopupBus.location.longitude}
            anchor="bottom"
            offset={24}
            closeOnClick={false}
            onClose={() => {
              setHoveredBus(null);
              if (selectedBusId === activePopupBus.busId) {
                setSelectedBusId(null);
              }
            }}
          >
            <div className="p-4 bg-white min-w-[280px] max-w-[320px] text-brand-slate-900 text-start">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-brand-slate-100 pb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-brand-slate-900">
                      {activePopupBus.routeName}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        activePopupBus.status === 'IN_PROGRESS'
                          ? 'bg-brand-emerald-50 text-brand-emerald-700 border border-brand-emerald-200'
                          : 'bg-brand-slate-100 text-brand-slate-700'
                      }`}
                    >
                      {activePopupBus.status === 'IN_PROGRESS' ? 'في المسار' : 'متوقفة'}
                    </span>
                  </div>
                  <p className="text-xs text-brand-slate-500 font-numeric font-medium mt-0.5">
                    لوحة الحافلة: {activePopupBus.vehiclePlate}
                  </p>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-2 my-3">
                <div className="p-2 rounded-lg bg-brand-slate-50 border border-brand-slate-100">
                  <div className="flex items-center gap-1.5 text-brand-slate-500 text-[11px]">
                    <Gauge className="w-3.5 h-3.5 text-brand-emerald-600" />
                    <span>السرعة</span>
                  </div>
                  <p className="text-sm font-bold text-brand-slate-900 font-numeric mt-0.5">
                    {activePopupBus.location.speed ?? 0}{' '}
                    <span className="text-[10px] font-normal text-brand-slate-500">كم/س</span>
                  </p>
                </div>

                <div className="p-2 rounded-lg bg-brand-slate-50 border border-brand-slate-100">
                  <div className="flex items-center gap-1.5 text-brand-slate-500 text-[11px]">
                    <Users className="w-3.5 h-3.5 text-blue-600" />
                    <span>الركاب</span>
                  </div>
                  <p className="text-sm font-bold text-brand-slate-900 font-numeric mt-0.5">
                    {activePopupBus.passengerCount}{' '}
                    <span className="text-[10px] font-normal text-brand-slate-500">
                      / {activePopupBus.capacity}
                    </span>
                  </p>
                </div>
              </div>

              {/* Occupancy Bar */}
              <div className="space-y-1 mb-3">
                <div className="flex justify-between text-[11px] text-brand-slate-500 font-numeric">
                  <span>نسبة الإشغال</span>
                  <span>
                    {Math.round((activePopupBus.passengerCount / activePopupBus.capacity) * 100)}%
                  </span>
                </div>
                <div className="w-full bg-brand-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-brand-emerald-600 h-1.5 rounded-full"
                    style={{
                      width: `${Math.min(
                        (activePopupBus.passengerCount / activePopupBus.capacity) * 100,
                        100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Driver & Telemetry Footer */}
              <div className="pt-2.5 border-t border-brand-slate-100 space-y-1.5 text-xs text-brand-slate-600">
                {activePopupBus.driverName && (
                  <div className="flex items-center justify-between">
                    <span className="text-brand-slate-400 text-[11px]">السائق:</span>
                    <span className="font-semibold text-brand-slate-800">
                      {activePopupBus.driverName}
                    </span>
                  </div>
                )}
                {activePopupBus.driverPhone && (
                  <div className="flex items-center justify-between">
                    <span className="text-brand-slate-400 text-[11px]">الهاتف:</span>
                    <a
                      href={`tel:${activePopupBus.driverPhone}`}
                      className="font-numeric text-brand-emerald-600 hover:underline flex items-center gap-1"
                    >
                      <Phone className="w-3 h-3" />
                      {activePopupBus.driverPhone}
                    </a>
                  </div>
                )}
                <div className="flex items-center justify-between text-[10px] text-brand-slate-400 pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>آخر إشارة:</span>
                  </span>
                  <span className="font-numeric">
                    {formatDateTime(activePopupBus.location.lastUpdated)}
                  </span>
                </div>
              </div>
            </div>
          </Popup>
        )}
      </Map>

      {/* Floating Map Controls Overlay */}
      <div className="absolute top-4 end-4 bg-white/95 backdrop-blur-sm border border-brand-slate-200 rounded-xl p-2.5 shadow-md flex items-center gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-brand-emerald-500 animate-pulse" />
          <span className="font-bold text-brand-slate-800">خريطة حية (OpenStreetMap)</span>
        </div>
        <span className="text-brand-slate-300">|</span>
        <span className="text-brand-slate-500 font-numeric">{buses.length} حافلات معروضة</span>
      </div>
    </div>
  );
}
