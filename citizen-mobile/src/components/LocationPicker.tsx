import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Crosshair, Layers, Loader2, MapPin } from 'lucide-react';
import { QUICK_LOCATIONS } from '../constants/catalogs';

interface LocationPickerProps {
  longitude: number;
  latitude: number;
  streetAddress: string;
  narrative: string;
  onCoordsChange: (lon: number, lat: number) => void;
  onAddressChange: (address: string) => void;
  onNarrativeChange: (narrative: string) => void;
}

const TILE_LAYERS = {
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    label: 'OpenStreetMap',
  },
  sat: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, Maxar, Earthstar Geographics',
    label: 'Satélite',
  },
} as const;

function createTacticalMarkerIcon(): L.DivIcon {
  return L.divIcon({
    className: 'sentinel-custom-pin',
    html: `
      <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
        <span class="sentinel-pin-pulse" style="position:absolute;inset:0;border-radius:9999px;background:rgba(34,211,238,0.45);"></span>
        <span style="position:relative;width:16px;height:16px;border-radius:9999px;background:#06b6d4;border:3px solid #ecfeff;box-shadow:0 0 12px rgba(6,182,212,0.85);"></span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function LocationPicker({
  longitude,
  latitude,
  streetAddress,
  narrative,
  onCoordsChange,
  onAddressChange,
  onNarrativeChange,
}: LocationPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const onCoordsChangeRef = useRef(onCoordsChange);
  onCoordsChangeRef.current = onCoordsChange;

  const [tileMode, setTileMode] = useState<'osm' | 'sat'>('osm');
  const [locating, setLocating] = useState(false);
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [latitude, longitude],
      zoom: 15,
      zoomControl: true,
    });

    const initialLayer = L.tileLayer(TILE_LAYERS.osm.url, {
      attribution: TILE_LAYERS.osm.attribution,
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current = initialLayer;

    const marker = L.marker([latitude, longitude], {
      draggable: true,
      icon: createTacticalMarkerIcon(),
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onCoordsChangeRef.current(
        Number(pos.lng.toFixed(6)),
        Number(pos.lat.toFixed(6))
      );
    });

    map.on('click', (event: L.LeafletMouseEvent) => {
      const { lat, lng } = event.latlng;
      marker.setLatLng([lat, lng]);
      onCoordsChangeRef.current(
        Number(lng.toFixed(6)),
        Number(lat.toFixed(6))
      );
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (markerRef.current && mapRef.current) {
      const currentPos = markerRef.current.getLatLng();
      const moved =
        Math.abs(currentPos.lat - latitude) > 0.00001 ||
        Math.abs(currentPos.lng - longitude) > 0.00001;
      if (moved) {
        markerRef.current.setLatLng([latitude, longitude]);
        mapRef.current.panTo([latitude, longitude], { animate: true });
      }
    }
  }, [latitude, longitude]);

  const handleToggleTiles = () => {
    if (!mapRef.current) return;
    const nextMode = tileMode === 'osm' ? 'sat' : 'osm';
    if (tileLayerRef.current) {
      mapRef.current.removeLayer(tileLayerRef.current);
    }
    const nextLayer = L.tileLayer(TILE_LAYERS[nextMode].url, {
      attribution: TILE_LAYERS[nextMode].attribution,
      maxZoom: 19,
    }).addTo(mapRef.current);
    tileLayerRef.current = nextLayer;
    setTileMode(nextMode);
  };

  const applyCoordinateUpdate = (lon: number, lat: number, zoom = 16) => {
    const cleanLon = Number(lon.toFixed(6));
    const cleanLat = Number(lat.toFixed(6));
    onCoordsChange(cleanLon, cleanLat);
    if (markerRef.current && mapRef.current) {
      markerRef.current.setLatLng([cleanLat, cleanLon]);
      mapRef.current.setView([cleanLat, cleanLon], zoom, { animate: true });
    }
  };

  const handleGetGps = async () => {
    setLocating(true);
    setGpsError(null);
    setGpsMessage(null);

    try {
      if (Capacitor.isNativePlatform()) {
        await Geolocation.requestPermissions();
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 12000,
        });
        applyCoordinateUpdate(pos.coords.longitude, pos.coords.latitude, 17);
        setGpsMessage(`GPS fijado (±${Math.round(pos.coords.accuracy)} m)`);
        setLocating(false);
        return;
      }

      if (!('geolocation' in navigator)) {
        setGpsError('Tu navegador no soporta geolocalización GPS.');
        setLocating(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyCoordinateUpdate(pos.coords.longitude, pos.coords.latitude, 17);
          setGpsMessage(`GPS fijado (±${Math.round(pos.coords.accuracy)} m)`);
          setLocating(false);
        },
        (err) => {
          const msgMap: Record<number, string> = {
            1: 'Permiso de ubicación denegado. Actívalo o mueve el pin manualmente.',
            2: 'Señal GPS no disponible. Usa el mapa o un punto rápido.',
            3: 'Tiempo de espera GPS agotado. Intenta nuevamente o fija el pin.',
          };
          setGpsError(msgMap[err.code] ?? 'No se pudo obtener el GPS.');
          setLocating(false);
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    } catch {
      setGpsError('Error al solicitar coordenadas GPS.');
      setLocating(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleGetGps}
          disabled={locating}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-500/15 px-3 py-2.5 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/40 transition active:scale-[0.99] hover:bg-cyan-500/25 disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Crosshair className="h-4 w-4" />
          )}
          {locating ? 'Obteniendo señal GPS...' : 'Obtener mi ubicación GPS'}
        </button>

        <button
          type="button"
          onClick={handleToggleTiles}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800/90 px-3 py-2.5 text-xs font-medium text-slate-300 ring-1 ring-slate-700 transition hover:text-cyan-300"
          title="Cambiar estilo de mapa"
        >
          <Layers className="h-3.5 w-3.5" />
          {tileMode === 'osm' ? 'Satélite' : 'Calles OSM'}
        </button>
      </div>

      {gpsMessage && (
        <p className="rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300 ring-1 ring-emerald-500/30">
          {gpsMessage}
        </p>
      )}
      {gpsError && (
        <p className="rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300 ring-1 ring-amber-500/30">
          {gpsError}
        </p>
      )}

      {/* Quick Test Presets */}
      <div>
        <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Puntos rápidos Lima / Callao (pruebas)
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {QUICK_LOCATIONS.map((preset) => {
            const isSelected =
              Math.abs(longitude - preset.longitude) < 0.0005 &&
              Math.abs(latitude - preset.latitude) < 0.0005;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  applyCoordinateUpdate(preset.longitude, preset.latitude, 16);
                  if (!streetAddress.trim()) {
                    onAddressChange(preset.sampleAddress);
                  }
                  setGpsError(null);
                  setGpsMessage(`Zona fijada: ${preset.label}`);
                }}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-left text-[11px] font-medium transition ring-1 ${
                  isSelected
                    ? 'bg-cyan-500/20 text-cyan-200 ring-cyan-400/60'
                    : 'bg-slate-900/80 text-slate-300 ring-slate-800 hover:ring-slate-600'
                }`}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Leaflet Map */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0b1220] shadow-inner">
        <div ref={mapContainerRef} className="h-56 w-full z-0" />
        <div className="pointer-events-none absolute bottom-2 left-2 z-[400] rounded-lg bg-slate-950/85 px-2.5 py-1 text-[10px] font-mono text-cyan-300 ring-1 ring-cyan-500/30 backdrop-blur">
          WGS84 (Lon, Lat): {longitude.toFixed(5)}, {latitude.toFixed(5)}
        </div>
      </div>
      <p className="text-[11px] text-slate-400">
        Toca el mapa o arrastra el pin cian para ajustar el punto exacto. Oracle Spatial asignará la comisaría y cuadrante automáticamente.
      </p>

      {/* Street Address */}
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300">
          Dirección o referencia exacta <span className="text-rose-400">*</span>
        </label>
        <input
          type="text"
          value={streetAddress}
          onChange={(e) => onAddressChange(e.target.value)}
          placeholder="Ej. Jr. Miller 342 frente al mercado, Callao"
          maxLength={240}
          className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
        />
      </div>

      {/* Narrative */}
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300">
          Relato de los hechos <span className="text-rose-400">*</span>
        </label>
        <textarea
          rows={4}
          value={narrative}
          onChange={(e) => onNarrativeChange(e.target.value)}
          placeholder="Describe cómo ocurrieron las amenazas, fechas, placas, modalidad de cobro o mensajes recibidos..."
          maxLength={2000}
          className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
        />
      </div>
    </div>
  );
}
