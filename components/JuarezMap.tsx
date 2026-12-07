'use client';

import dynamic from 'next/dynamic';
import type { MapMarkerItem } from './JuarezMapClient';

const JuarezMapClient = dynamic(() => import('./JuarezMapClient'), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full items-center justify-center rounded-lg border border-[#D8D2C7] bg-[#FAF8F5] text-xs text-[#646F69]">
      Cargando mapa interactivo de Ciudad Juárez...
    </div>
  ),
});

export const JUAREZ_ZONAS_PRESETS: { label: string; lat: number; lng: number }[] = [
  { label: 'Zona Pronaf', lat: 31.7376, lng: -106.4472 },
  { label: 'Parque Ind. Antonio J. Bermúdez', lat: 31.7165, lng: -106.3914 },
  { label: 'Parque Ind. Intermex', lat: 31.6518, lng: -106.3689 },
  { label: 'Campos Elíseos / Consulado', lat: 31.7031, lng: -106.3982 },
  { label: 'Parque Ind. Los Fuentes', lat: 31.7112, lng: -106.4223 },
  { label: 'Zona Las Torres / Blvd. Independencia', lat: 31.6382, lng: -106.3821 },
  { label: 'Zona Zaragoza / Waterfill', lat: 31.6625, lng: -106.3428 },
  { label: 'Zona Centro / Paso del Norte', lat: 31.7394, lng: -106.4869 },
];

export type { MapMarkerItem };
export { JuarezMapClient as JuarezMap };
