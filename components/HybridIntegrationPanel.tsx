'use client';

import { useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  ExternalLink,
  Layers,
  MessageSquarePlus,
  Snowflake,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import type {
  Candidato,
  Empresa,
  ForoPublicacion,
  PerfilExtendido,
  Postulacion,
  Vacante,
} from '@/lib/types';
import { SourceBadge } from './SourceBadge';

interface HybridIntegrationPanelProps {
  empresas: Empresa[];
  vacantes: Vacante[];
  candidatos: Candidato[];
  postulaciones: Postulacion[];
  foro: ForoPublicacion[];
  perfiles: PerfilExtendido[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function HybridIntegrationPanel({
  empresas,
  vacantes,
  candidatos,
  postulaciones,
  foro,
  perfiles,
  onRefresh,
  onNotify,
}: HybridIntegrationPanelProps) {
  const [selectedEmpresaId, setSelectedEmpresaId] = useState<number>(empresas[0]?.id ?? 1);
  const [selectedCandidatoId, setSelectedCandidatoId] = useState<number>(candidatos[0]?.id ?? 1);

  const [quickThread, setQuickThread] = useState({
    titulo: '',
    contenido: '',
    autor_nombre: '',
    categoria: 'Entrevistas' as ForoPublicacion['categoria'],
  });
  const [savingThread, setSavingThread] = useState(false);

  const [hybridForm, setHybridForm] = useState({
    nombre_completo: '',
    correo: '',
    telefono: '',
    colonia_zona: 'Las Torres',
    especialidad: '',
    nivel_ingles: 'Intermedio (B1)',
    anios_experiencia: '2',
    resumen_profesional: '',
    habilidades: '',
    disponibilidad_turnos: 'Matutino, Híbrido',
    enlace_portafolio: '',
  });
  const [savingHybrid, setSavingHybrid] = useState(false);
  const [lastHybridResult, setLastHybridResult] = useState<{
    sqlId: number;
    mongoId: string;
    nombre: string;
  } | null>(null);

  const activeEmpresa = empresas.find((e) => e.id === selectedEmpresaId) ?? empresas[0];
  const vacantesDeEmpresa = activeEmpresa
    ? vacantes.filter((v) => v.empresa_id === activeEmpresa.id)
    : [];
  const postulacionesEmpresa = postulaciones.filter((p) =>
    vacantesDeEmpresa.some((v) => v.id === p.vacante_id)
  );
  const hilosDeEmpresa = activeEmpresa
    ? foro.filter((f) => Number(f.empresa_id_sql) === activeEmpresa.id)
    : [];

  const activeCandidato =
    candidatos.find((c) => c.id === selectedCandidatoId) ?? candidatos[0];
  const postulacionesCand = activeCandidato
    ? postulaciones.filter((p) => p.candidato_id === activeCandidato.id)
    : [];
  const perfilMongo = activeCandidato
    ? perfiles.find((p) => Number(p.candidato_id_sql) === activeCandidato.id)
    : undefined;

  async function handleQuickForumPost(e: React.FormEvent) {
    e.preventDefault();
    if (!activeEmpresa) return;
    setSavingThread(true);
    try {
      const res = await fetch('/api/foro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...quickThread,
          autor_rol: 'Candidato',
          etiquetas: [activeEmpresa.parque_industrial, activeEmpresa.sector],
          empresa_id_sql: activeEmpresa.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify(
        `Hilo guardado en MongoDB Atlas y vinculado a "${activeEmpresa.nombre}" (SQL #${activeEmpresa.id}).`
      );
      setQuickThread({ titulo: '', contenido: '', autor_nombre: '', categoria: 'Entrevistas' });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSavingThread(false);
    }
  }

  async function handleHybridCreate(e: React.FormEvent) {
    e.preventDefault();
    setSavingHybrid(true);
    try {
      const res = await fetch('/api/integracion/expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...hybridForm,
          anios_experiencia: Number(hybridForm.anios_experiencia),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setLastHybridResult({
        sqlId: json.sql_candidato.id,
        mongoId: json.nosql_perfil_extendido._id,
        nombre: json.sql_candidato.nombre_completo,
      });
      setSelectedCandidatoId(json.sql_candidato.id);
      setHybridForm({
        nombre_completo: '',
        correo: '',
        telefono: '',
        colonia_zona: 'Las Torres',
        especialidad: '',
        nivel_ingles: 'Intermedio (B1)',
        anios_experiencia: '2',
        resumen_profesional: '',
        habilidades: '',
        disponibilidad_turnos: 'Matutino, Híbrido',
        enlace_portafolio: '',
      });
      onNotify(
        `Alta Híbrida completada: Supabase ID #${json.sql_candidato.id} + MongoDB _id ${json.nosql_perfil_extendido._id}`
      );
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error en alta híbrida', 'error');
    } finally {
      setSavingHybrid(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Banner editorial minimalista de invierno */}
      <div className="relative overflow-hidden rounded-lg border border-[#E6E1D8] bg-white p-6">
        <Snowflake
          className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 text-[#164232]/[0.05]"
          aria-hidden="true"
        />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-3xl">
            <SourceBadge source="hybrid" detail="Correlación Cloud en Tiempo Real" />
            <h2 className="font-editorial mt-2.5 text-2xl font-bold tracking-tight text-[#1A221E]">
              Expediente Integrado 360°
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#525D57]">
              Consulta y opera en una misma vista los registros relacionales de{' '}
              <strong className="text-[#164232]">Supabase (SQL)</strong> junto con los hilos del foro y portafolios flexibles de{' '}
              <strong className="text-[#8F1D21]">MongoDB Atlas (NoSQL)</strong> mediante llaves de enlace{' '}
              <code className="rounded bg-[#FAF4E6] px-1 py-0.5 text-xs text-[#7A5918]">
                empresa_id_sql
              </code>{' '}
              y{' '}
              <code className="rounded bg-[#FAF4E6] px-1 py-0.5 text-xs text-[#7A5918]">
                candidato_id_sql
              </code>
              .
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-md border border-[#E6E1D8] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#333D38]">
            <ArrowLeftRight className="h-4 w-4 text-[#8D6921]" />
            <span>
              {empresas.length} empresas SQL ↔ {foro.length} hilos NoSQL
            </span>
          </div>
        </div>
      </div>

      {/* SECCIÓN 1: EMPRESA 360° */}
      <section className="space-y-4 rounded-lg border border-[#E6E1D8] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE7DD] pb-3.5">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#164232]" />
            <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
              1. Vista Empresa 360°: Vacantes (SQL) + Foro Comunitario (NoSQL)
            </h3>
          </div>

          <select
            aria-label="Seleccionar empresa para vista híbrida"
            value={activeEmpresa?.id ?? ''}
            onChange={(e) => setSelectedEmpresaId(Number(e.target.value))}
            className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-1.5 text-sm font-medium text-[#1A221E] focus:border-[#164232] focus:outline-none"
          >
            {empresas.map((emp) => (
              <option key={emp.id} value={emp.id}>
                #{emp.id} {emp.nombre} — {emp.parque_industrial}
              </option>
            ))}
          </select>
        </div>

        {activeEmpresa ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Columna izquierda: Supabase */}
            <div className="space-y-3 rounded-lg border border-[#BDD3C7] bg-[#FAF8F5] p-4">
              <div className="flex items-center justify-between">
                <SourceBadge source="supabase" detail={`empresas.id = ${activeEmpresa.id}`} />
                <span className="text-xs text-[#5E6862]">
                  {postulacionesEmpresa.length} postulaciones totales
                </span>
              </div>

              <div>
                <h4 className="font-editorial text-lg font-bold text-[#1A221E]">
                  {activeEmpresa.nombre}
                </h4>
                <p className="text-xs font-medium text-[#164232]">
                  {activeEmpresa.sector} · {activeEmpresa.parque_industrial}
                </p>
                <p className="mt-1 text-xs text-[#5E6862]">
                  RFC: {activeEmpresa.rfc || 'N/A'} · Contacto: {activeEmpresa.correo_contacto}
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5E6862]">
                  Vacantes Activas en Supabase ({vacantesDeEmpresa.length})
                </div>
                {vacantesDeEmpresa.length === 0 ? (
                  <p className="text-xs text-[#646F69]">Esta empresa aún no tiene vacantes.</p>
                ) : (
                  vacantesDeEmpresa.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-md border border-[#E6E1D8] bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1A221E]">{v.titulo}</span>
                        <span className="font-mono text-xs font-bold text-[#164232]">
                          ${Number(v.salario_mensual).toLocaleString('es-MX')} MXN
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5E6862]">
                        {v.modalidad} · {v.tipo_contrato} · Estado: {v.estado}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Columna derecha: MongoDB */}
            <div className="space-y-3 rounded-lg border border-[#E6C2C4] bg-[#FAF8F5] p-4">
              <div className="flex items-center justify-between">
                <SourceBadge
                  source="mongodb"
                  detail={`empresa_id_sql = ${activeEmpresa.id}`}
                />
                <span className="text-xs text-[#5E6862]">
                  {hilosDeEmpresa.length} hilos vinculados
                </span>
              </div>

              <div className="space-y-2.5">
                {hilosDeEmpresa.length === 0 ? (
                  <p className="rounded-md border border-dashed border-[#D8D2C7] bg-white p-3 text-xs text-[#5E6862]">
                    Aún no hay publicaciones vinculadas a {activeEmpresa.nombre}. ¡Publica la primera abajo!
                  </p>
                ) : (
                  hilosDeEmpresa.map((h) => (
                    <div
                      key={h._id}
                      className="rounded-md border border-[#E6E1D8] bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-[#FBF0F0] px-2 py-0.5 text-[11px] font-medium text-[#8F1D21]">
                          {h.categoria}
                        </span>
                        <span className="text-[11px] text-[#5E6862]">
                          {h.comentarios?.length ?? 0} comentarios · {h.votos_utiles} útiles
                        </span>
                      </div>
                      <h5 className="mt-1.5 text-sm font-semibold text-[#1A221E]">{h.titulo}</h5>
                      <p className="mt-1 text-xs text-[#525D57]">{h.contenido}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Formulario rápido */}
              <form
                onSubmit={handleQuickForumPost}
                className="space-y-2 rounded-md border border-[#E6E1D8] bg-white p-3.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F1D21]">
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Publicar duda sobre {activeEmpresa.nombre} (MongoDB)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    value={quickThread.autor_nombre}
                    onChange={(e) =>
                      setQuickThread({ ...quickThread, autor_nombre: e.target.value })
                    }
                    placeholder="Tu nombre"
                    className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#1A221E] focus:border-[#9B2226] focus:outline-none"
                  />
                  <select
                    value={quickThread.categoria}
                    onChange={(e) =>
                      setQuickThread({
                        ...quickThread,
                        categoria: e.target.value as ForoPublicacion['categoria'],
                      })
                    }
                    className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-2 py-1.5 text-xs text-[#1A221E] focus:border-[#9B2226] focus:outline-none"
                  >
                    <option value="Entrevistas">Entrevistas</option>
                    <option value="Salarios y Prestaciones">Salarios y Prestaciones</option>
                    <option value="Transporte y Zonas">Transporte y Zonas</option>
                    <option value="Cultura Laboral">Cultura Laboral</option>
                  </select>
                </div>
                <input
                  required
                  value={quickThread.titulo}
                  onChange={(e) => setQuickThread({ ...quickThread, titulo: e.target.value })}
                  placeholder="Título de la publicación"
                  className="w-full rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#1A221E] focus:border-[#9B2226] focus:outline-none"
                />
                <textarea
                  required
                  rows={2}
                  value={quickThread.contenido}
                  onChange={(e) => setQuickThread({ ...quickThread, contenido: e.target.value })}
                  placeholder="Pregunta sobre horarios, ambiente, rutas o sueldos..."
                  className="w-full rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#1A221E] focus:border-[#9B2226] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingThread}
                  className="w-full rounded-md bg-[#9B2226] py-1.5 text-xs font-semibold text-white transition hover:bg-[#7D1B1E] disabled:opacity-50"
                >
                  {savingThread ? 'Guardando...' : 'Publicar en MongoDB vinculado a Empresa SQL'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#5E6862]">
            Conecta Supabase y registra una empresa para ver la vista 360°.
          </p>
        )}
      </section>

      {/* SECCIÓN 2: CANDIDATO 360° + ALTA HÍBRIDA */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-lg border border-[#E6E1D8] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE7DD] pb-3">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#8D6921]" />
              <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
                2. Expediente de Candidato 360°
              </h3>
            </div>
            <select
              aria-label="Seleccionar candidato para expediente híbrido"
              value={activeCandidato?.id ?? ''}
              onChange={(e) => setSelectedCandidatoId(Number(e.target.value))}
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#1A221E]"
            >
              {candidatos.map((c) => (
                <option key={c.id} value={c.id}>
                  #{c.id} {c.nombre_completo}
                </option>
              ))}
            </select>
          </div>

          {activeCandidato ? (
            <div className="space-y-4">
              <div className="rounded-md border border-[#BDD3C7] bg-[#FAF8F5] p-4">
                <SourceBadge source="supabase" detail={`candidatos.id = ${activeCandidato.id}`} />
                <h4 className="font-editorial mt-2 text-base font-bold text-[#1A221E]">
                  {activeCandidato.nombre_completo}
                </h4>
                <p className="text-xs font-medium text-[#164232]">
                  {activeCandidato.especialidad} · {activeCandidato.anios_experiencia} años de
                  experiencia
                </p>
                <p className="mt-1 text-xs text-[#5E6862]">
                  Zona: {activeCandidato.colonia_zona} · Inglés: {activeCandidato.nivel_ingles} ·{' '}
                  {activeCandidato.correo}
                </p>
                <div className="mt-2.5 text-xs text-[#333D38]">
                  <strong>Postulaciones SQL:</strong> {postulacionesCand.length}
                  {postulacionesCand.map((p) => (
                    <span
                      key={p.id}
                      className="ml-2 inline-block rounded border border-[#E6E1D8] bg-white px-2 py-0.5 text-[11px]"
                    >
                      {p.vacantes?.titulo}: <strong>{p.estado}</strong>
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-md border border-[#E6C2C4] bg-[#FAF8F5] p-4">
                <SourceBadge
                  source="mongodb"
                  detail={`perfiles_extendidos (candidato_id_sql = ${activeCandidato.id})`}
                />
                {perfilMongo ? (
                  <div className="mt-2 space-y-2.5">
                    <p className="text-xs leading-relaxed text-[#333D38]">
                      {perfilMongo.resumen_profesional || 'Sin resumen profesional.'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {perfilMongo.habilidades.map((h) => (
                        <span
                          key={h}
                          className="rounded border border-[#E6C2C4] bg-white px-2 py-0.5 text-xs text-[#8F1D21]"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E6862]">
                      <span>Turnos: {perfilMongo.disponibilidad_turnos.join(', ')}</span>
                      {perfilMongo.enlace_portafolio && (
                        <a
                          href={perfilMongo.enlace_portafolio}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#164232] hover:underline"
                        >
                          Portafolio <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#5E6862]">
                    Este candidato aún no tiene documento en <code>perfiles_extendidos</code>.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#5E6862]">No hay candidatos disponibles todavía.</p>
          )}
        </div>

        {/* Alta Híbrida Simultánea */}
        <form
          onSubmit={handleHybridCreate}
          className="space-y-3 rounded-lg border border-[#E6E1D8] bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE7DD] pb-3">
            <div className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-[#8D6921]" />
              <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
                3. Alta Híbrida Simultánea
              </h3>
            </div>
            <SourceBadge source="hybrid" />
          </div>
          <p className="text-xs text-[#525D57]">
            Inserta los datos normalizados en <strong className="text-[#164232]">Supabase</strong> y genera automáticamente su portafolio flexible en <strong className="text-[#8F1D21]">MongoDB Atlas</strong>.
          </p>

          <div className="grid grid-cols-2 gap-2">
            <input
              required
              value={hybridForm.nombre_completo}
              onChange={(e) =>
                setHybridForm({ ...hybridForm, nombre_completo: e.target.value })
              }
              placeholder="Nombre completo *"
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1A221E] focus:border-[#164232] focus:outline-none"
            />
            <input
              required
              type="email"
              value={hybridForm.correo}
              onChange={(e) => setHybridForm({ ...hybridForm, correo: e.target.value })}
              placeholder="Correo electrónico *"
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1A221E] focus:border-[#164232] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              required
              value={hybridForm.telefono}
              onChange={(e) => setHybridForm({ ...hybridForm, telefono: e.target.value })}
              placeholder="Teléfono *"
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1A221E] focus:border-[#164232] focus:outline-none"
            />
            <input
              required
              value={hybridForm.colonia_zona}
              onChange={(e) => setHybridForm({ ...hybridForm, colonia_zona: e.target.value })}
              placeholder="Zona Cd. Juárez *"
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1A221E] focus:border-[#164232] focus:outline-none"
            />
            <input
              required
              type="number"
              min={0}
              value={hybridForm.anios_experiencia}
              onChange={(e) =>
                setHybridForm({ ...hybridForm, anios_experiencia: e.target.value })
              }
              placeholder="Años exp."
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1A221E] focus:border-[#164232] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              required
              value={hybridForm.especialidad}
              onChange={(e) => setHybridForm({ ...hybridForm, especialidad: e.target.value })}
              placeholder="Especialidad (SQL) *"
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1A221E] focus:border-[#164232] focus:outline-none"
            />
            <select
              value={hybridForm.nivel_ingles}
              onChange={(e) => setHybridForm({ ...hybridForm, nivel_ingles: e.target.value })}
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1A221E] focus:border-[#164232] focus:outline-none"
            >
              <option>Básico (A2)</option>
              <option>Intermedio (B1)</option>
              <option>Avanzado (B2)</option>
              <option>Avanzado (C1)</option>
            </select>
          </div>

          <div className="border-t border-[#ECE7DD] pt-2 text-[11px] font-semibold uppercase tracking-wider text-[#8F1D21]">
            Campos NoSQL Dinámicos → MongoDB Atlas
          </div>

          <textarea
            rows={2}
            value={hybridForm.resumen_profesional}
            onChange={(e) =>
              setHybridForm({ ...hybridForm, resumen_profesional: e.target.value })
            }
            placeholder="Resumen profesional flexible (MongoDB)"
            className="w-full rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1A221E] focus:border-[#9B2226] focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              value={hybridForm.habilidades}
              onChange={(e) => setHybridForm({ ...hybridForm, habilidades: e.target.value })}
              placeholder="Habilidades: React, PLC, SAP"
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1A221E] focus:border-[#9B2226] focus:outline-none"
            />
            <input
              value={hybridForm.disponibilidad_turnos}
              onChange={(e) =>
                setHybridForm({ ...hybridForm, disponibilidad_turnos: e.target.value })
              }
              placeholder="Turnos: Matutino, Nocturno"
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1A221E] focus:border-[#9B2226] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingHybrid}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#164232] px-4 py-2.5 text-sm font-semibold text-[#FAF8F5] transition hover:bg-[#113326] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-[#D4AF5A]" />
            {savingHybrid
              ? 'Sincronizando en ambas nubes...'
              : 'Guardar en Supabase + MongoDB Atlas'}
          </button>

          {lastHybridResult && (
            <div className="rounded-md border border-[#DFCCA3] bg-[#FAF4E6] p-3 text-xs text-[#5C4312]">
              <strong>Última sincronización:</strong> {lastHybridResult.nombre} → Supabase{' '}
              <code>id={lastHybridResult.sqlId}</code> vinculado con MongoDB{' '}
              <code>_id={lastHybridResult.mongoId}</code>.
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
