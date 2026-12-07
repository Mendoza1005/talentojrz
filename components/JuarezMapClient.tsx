'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapMarkerItem {
  id: number;
  nombre: string;
  parque_industrial: string;
  direccion?: string;
  latitud: number;
  longitud: number;
  vacantesCount?: number;
}

interface JuarezMapClientProps {
  mode: 'view' | 'picker';
  markers?: MapMarkerItem[];
  selectedId?: number | null;
  onSelectMarker?: (id: number) => void;
  pickerCoords?: { lat: number; lng: number };
  onPickCoords?: (lat: number, lng: number) => void;
  heightClass?: string;
}

const JUAREZ_CENTER: [number, number] = [31.6904, -106.4245];

export default function JuarezMapClient({
  mode,
  markers = [],
  selectedId = null,
  onSelectMarker,
  pickerCoords,
  onPickCoords,
  heightClass = 'h-72',
}: JuarezMapClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      mode === 'picker' && pickerCoords
        ? [pickerCoords.lat, pickerCoords.lng]
        : JUAREZ_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: mode === 'picker' ? 13 : 12,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Manejar clic en modo picker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== 'picker' || !onPickCoords) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      onPickCoords(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    };
    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [mode, onPickCoords]);

  // Renderizar pines
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (mode === 'picker' && pickerCoords) {
      const pin = L.circleMarker([pickerCoords.lat, pickerCoords.lng], {
        radius: 10,
        color: '#9B2226',
        weight: 3,
        fillColor: '#164232',
        fillOpacity: 0.9,
      }).addTo(group);

      pin.bindPopup(
        `<div style="font-family:system-ui;font-size:12px;">
          <strong>Ubicación seleccionada</strong><br/>
          Lat: ${pickerCoords.lat}, Lng: ${pickerCoords.lng}
        </div>`
      );
      map.panTo([pickerCoords.lat, pickerCoords.lng]);
      return;
    }

    markers.forEach((m) => {
      const isSelected = m.id === selectedId;
      const circle = L.circleMarker([m.latitud, m.longitud], {
        radius: isSelected ? 11 : 8,
        color: isSelected ? '#9B2226' : '#164232',
        weight: isSelected ? 3 : 2,
        fillColor: isSelected ? '#9B2226' : '#164232',
        fillOpacity: isSelected ? 0.9 : 0.72,
      }).addTo(group);

      const safeTitle = m.nombre.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const safePark = m.parque_industrial.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const safeDir = (m.direccion || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      circle.bindPopup(
        `<div style="font-family:system-ui;font-size:12px;min-width:170px;">
          <strong style="color:#164232;">${safeTitle}</strong><br/>
          <span style="color:#525D57;">${safePark}</span><br/>
          ${safeDir ? `<span style="color:#646F69;font-size:11px;">${safeDir}</span><br/>` : ''}
          ${
            m.vacantesCount !== undefined
              ? `<span style="color:#9B2226;font-weight:600;">${m.vacantesCount} vacante(s)</span>`
              : ''
          }
        </div>`
      );

      circle.on('click', () => {
        onSelectMarker?.(m.id);
      });

      if (isSelected) {
        map.setView([m.latitud, m.longitud], 14, { animate: true });
        circle.openPopup();
      }
    });
  }, [mode, markers, selectedId, pickerCoords, onSelectMarker]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-lg border border-[#D8D2C7] bg-[#ECE7DD] ${heightClass}`}
      style={{ zIndex: 1 }}
    />
  );
}
