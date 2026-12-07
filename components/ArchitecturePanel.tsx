'use client';

import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Leaf,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AuditoriaEvento, HealthStatus } from '@/lib/types';
import { SourceBadge } from './SourceBadge';

interface ArchitecturePanelProps {
  health: HealthStatus | null;
  auditoria: AuditoriaEvento[];
  onRefreshAll: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function ArchitecturePanel({
  health,
  auditoria,
  onRefreshAll,
  onNotify,
}: ArchitecturePanelProps) {
  const [seeding, setSeeding] = useState(false);
  const [clearingAudit, setClearingAudit] = useState(false);

  async function handleSeedMongo() {
    setSeeding(true);
    try {
      const res = await fetch('/api/setup/seed-mongo', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error al inicializar MongoDB');
      onNotify(
        `MongoDB Atlas inicializado (${json.insertedForo} hilos, ${json.insertedPerfiles} perfiles).`
      );
      await onRefreshAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al inicializar MongoDB', 'error');
    } finally {
      setSeeding(false);
    }
  }

  async function handleClearAudit() {
    setClearingAudit(true);
    try {
      const res = await fetch('/api/auditoria', { method: 'DELETE' });
      if (!res.ok) throw new Error('No se pudo limpiar la bitácora');
      onNotify('Bitácora de auditoría en MongoDB limpiada.');
      await onRefreshAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al limpiar bitácora', 'error');
    } finally {
      setClearingAudit(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Estado de conexiones en la nube */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-lg border border-[#E6E1D8] bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SourceBadge source="supabase" detail="PostgreSQL" />
              <h3 className="font-editorial mt-2.5 text-lg font-bold text-[#1A221E]">
                Supabase Cloud (SQL)
              </h3>
              <p className="mt-0.5 text-xs text-[#5E6862]">
                Conexión segura vía HTTPS/TLS usando <code>@supabase/supabase-js</code> desde el servidor.
              </p>
            </div>
            {health?.supabase.connected ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#BDD3C7] bg-[#ECF3EF] px-2.5 py-1 text-xs font-medium text-[#164232]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Online ({health.supabase.latencyMs} ms)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#DFCCA3] bg-[#FAF4E6] px-2.5 py-1 text-xs font-medium text-[#7A5918]">
                <AlertTriangle className="h-3.5 w-3.5" />{' '}
                {health?.supabase.configured ? 'Error' : 'Pendiente'}
              </span>
            )}
          </div>

          {health?.supabase.error && (
            <p className="mt-3 rounded-md border border-[#E6C2C4] bg-[#FBF0F0] p-2.5 text-xs text-[#8F1D21]">
              {health.supabase.error}
            </p>
          )}

          {health?.supabase.tablesCount && (
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
              {Object.entries(health.supabase.tablesCount).map(([table, count]) => (
                <div
                  key={table}
                  className="rounded-md border border-[#ECE7DD] bg-[#FAF8F5] p-2.5"
                >
                  <div className="text-[#5E6862]">{table}</div>
                  <div className="mt-0.5 text-base font-bold text-[#164232]">{count}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[#E6E1D8] bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SourceBadge source="mongodb" detail="Atlas Cluster" />
              <h3 className="font-editorial mt-2.5 text-lg font-bold text-[#1A221E]">
                MongoDB Atlas (NoSQL)
              </h3>
              <p className="mt-0.5 text-xs text-[#5E6862]">
                Protocolo cifrado <code>mongodb+srv://</code> · Base:{' '}
                <code className="font-semibold text-[#8F1D21]">
                  {health?.mongodb.dbName ?? 'talentojrz'}
                </code>
              </p>
            </div>
            {health?.mongodb.connected ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#E6C2C4] bg-[#FBF0F0] px-2.5 py-1 text-xs font-medium text-[#8F1D21]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Online ({health.mongodb.latencyMs} ms)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#DFCCA3] bg-[#FAF4E6] px-2.5 py-1 text-xs font-medium text-[#7A5918]">
                <AlertTriangle className="h-3.5 w-3.5" />{' '}
                {health?.mongodb.configured ? 'Error' : 'Pendiente'}
              </span>
            )}
          </div>

          {health?.mongodb.error && (
            <p className="mt-3 rounded-md border border-[#E6C2C4] bg-[#FBF0F0] p-2.5 text-xs text-[#8F1D21]">
              {health.mongodb.error}
            </p>
          )}

          {health?.mongodb.collectionsCount && (
            <div className="mt-4 grid grid-cols-3 gap-2.5 text-xs">
              {Object.entries(health.mongodb.collectionsCount).map(([col, count]) => (
                <div
                  key={col}
                  className="rounded-md border border-[#ECE7DD] bg-[#FAF8F5] p-2.5"
                >
                  <div className="truncate text-[#5E6862]" title={col}>
                    {col}
                  </div>
                  <div className="mt-0.5 text-base font-bold text-[#8F1D21]">{count}</div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSeedMongo}
              disabled={seeding || !health?.mongodb.connected}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#9B2226] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#7D1B1E] disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {seeding ? 'Cargando...' : 'Cargar Datos Iniciales'}
            </button>
            <button
              type="button"
              onClick={onRefreshAll}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D2C7] bg-white px-3 py-1.5 text-xs font-medium text-[#1A221E] transition hover:border-[#164232]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Probar Conexiones
            </button>
          </div>
        </section>
      </div>

      {/* Justificación de Arquitectura SQL vs NoSQL */}
      <section className="rounded-lg border border-[#E6E1D8] bg-white p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#164232]" />
          <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
            Distribución y Justificación: Supabase vs. MongoDB Atlas
          </h3>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6E1D8] text-[11px] uppercase tracking-wider text-[#646F69]">
                <th className="py-2.5 pr-4">Módulo / Entidad</th>
                <th className="py-2.5 pr-4">Base de Datos</th>
                <th className="py-2.5 pr-4">Estructura</th>
                <th className="py-2.5">Justificación Técnica</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE7DD] text-[#333D38]">
              <tr>
                <td className="py-3 pr-4 font-semibold text-[#1A221E]">
                  Empresas, Vacantes, Candidatos y Postulaciones
                </td>
                <td className="py-3 pr-4">
                  <SourceBadge source="supabase" />
                </td>
                <td className="py-3 pr-4 text-xs text-[#5E6862]">
                  4 Tablas SQL con PK, FK y UNIQUE
                </td>
                <td className="py-3 text-xs leading-relaxed">
                  Exige integridad referencial estricta, transacciones ACID, control de duplicados en postulaciones y precisión numérica en salarios.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-[#1A221E]">
                  Foro Laboral (<code>foro_publicaciones</code>)
                </td>
                <td className="py-3 pr-4">
                  <SourceBadge source="mongodb" />
                </td>
                <td className="py-3 pr-4 text-xs text-[#5E6862]">
                  Documentos BSON con arreglos embebidos
                </td>
                <td className="py-3 text-xs leading-relaxed">
                  Almacena etiquetas y comentarios anidados en un solo documento sin JOINs complejos, vinculándose opcionalmente vía <code>empresa_id_sql</code>.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-[#1A221E]">
                  Portafolios Dinámicos (<code>perfiles_extendidos</code>)
                </td>
                <td className="py-3 pr-4">
                  <SourceBadge source="mongodb" />
                </td>
                <td className="py-3 pr-4 text-xs text-[#5E6862]">
                  Esquema flexible por <code>candidato_id_sql</code>
                </td>
                <td className="py-3 text-xs leading-relaxed">
                  Cada especialidad requiere atributos distintos (habilidades, turnos, certificaciones) sin dejar columnas nulas en SQL.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-[#1A221E]">
                  Bitácora (<code>auditoria_eventos</code>)
                </td>
                <td className="py-3 pr-4">
                  <SourceBadge source="mongodb" />
                </td>
                <td className="py-3 pr-4 text-xs text-[#5E6862]">
                  Colección de eventos heterogéneos
                </td>
                <td className="py-3 text-xs leading-relaxed">
                  Registra trazabilidad en tiempo real de acciones SQL, NoSQL e híbridas con payloads JSON variables.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Bitácora en vivo desde MongoDB Atlas */}
      <section className="rounded-lg border border-[#E6E1D8] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#9B2226]" />
            <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
              Bitácora de Auditoría
            </h3>
            <SourceBadge source="mongodb" detail="auditoria_eventos" />
          </div>
          {auditoria.length > 0 && (
            <button
              type="button"
              onClick={handleClearAudit}
              disabled={clearingAudit}
              className="inline-flex items-center gap-1 rounded-md border border-[#D8D2C7] px-2.5 py-1 text-xs text-[#525D57] hover:border-[#9B2226] hover:text-[#9B2226]"
            >
              <Trash2 className="h-3.5 w-3.5" /> Limpiar
            </button>
          )}
        </div>

        {auditoria.length === 0 ? (
          <p className="mt-3 text-xs text-[#5E6862]">
            No hay eventos registrados aún. Realiza cualquier operación para visualizarla aquí.
          </p>
        ) : (
          <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
            {auditoria.map((ev) => (
              <div
                key={ev._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#ECE7DD] bg-[#FAF8F5] px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {ev.origen_bd === 'Supabase' ? (
                    <Database className="h-3.5 w-3.5 text-[#164232]" />
                  ) : ev.origen_bd === 'MongoDB' ? (
                    <Leaf className="h-3.5 w-3.5 text-[#9B2226]" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#8D6921]" />
                  )}
                  <span className="font-semibold text-[#1A221E]">{ev.accion}</span>
                  <span className="rounded bg-[#ECE7DD] px-1.5 py-0.5 text-[11px] text-[#333D38]">
                    {ev.origen_bd}
                  </span>
                  <span className="text-[#5E6862]">{JSON.stringify(ev.detalle)}</span>
                </div>
                <span className="text-[#7A847E]">
                  {new Date(ev.timestamp).toLocaleString('es-MX')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
