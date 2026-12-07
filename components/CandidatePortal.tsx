'use client';

import { useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  MessageSquare,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  UserCog,
} from 'lucide-react';
import type {
  Candidato,
  Empresa,
  ForoPublicacion,
  MensajeDirecto,
  PerfilExtendido,
  Postulacion,
  Vacante,
} from '@/lib/types';
import { JuarezMap } from './JuarezMap';
import { SourceBadge } from './SourceBadge';

interface CandidatePortalProps {
  candidato: Candidato;
  perfilExtendido: PerfilExtendido | null;
  vacantes: Vacante[];
  empresas: Empresa[];
  postulaciones: Postulacion[];
  foro: ForoPublicacion[];
  mensajes: MensajeDirecto[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type CandTab = 'vacantes' | 'postulaciones' | 'foro' | 'perfil';

export function CandidatePortal({
  candidato,
  perfilExtendido,
  vacantes,
  empresas,
  postulaciones,
  foro,
  mensajes,
  onRefresh,
  onNotify,
}: CandidatePortalProps) {
  const [tab, setTab] = useState<CandTab>('vacantes');
  const [search, setSearch] = useState('');
  const [modalidadFilter, setModalidadFilter] = useState('Todas');
  const [selectedVacante, setSelectedVacante] = useState<Vacante | null>(vacantes[0] ?? null);
  const [companyModalEmpresa, setCompanyModalEmpresa] = useState<Empresa | null>(null);
  const [applyMessage, setApplyMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Foro & Estados
  const [foroForm, setForoForm] = useState({
    titulo: '',
    contenido: '',
    categoria: 'Estado / Actualización' as ForoPublicacion['categoria'],
    etiquetas: '',
    empresa_id_sql: '',
  });
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Configuración CV (SQL + MongoDB)
  const [cvSqlForm, setCvSqlForm] = useState({
    nombre_completo: candidato.nombre_completo,
    correo: candidato.correo,
    telefono: candidato.telefono,
    colonia_zona: candidato.colonia_zona,
    especialidad: candidato.especialidad,
    nivel_ingles: candidato.nivel_ingles,
    anios_experiencia: String(candidato.anios_experiencia),
  });
  const [cvMongoForm, setCvMongoForm] = useState({
    resumen_profesional: perfilExtendido?.resumen_profesional || '',
    habilidades: (perfilExtendido?.habilidades || []).join(', '),
    disponibilidad_turnos: (perfilExtendido?.disponibilidad_turnos || ['Matutino']).join(', '),
    enlace_portafolio: perfilExtendido?.enlace_portafolio || '',
  });

  // Respuesta a mensaje de empresa
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const appliedVacanteIds = new Set(postulaciones.map((p) => p.vacante_id));

  const filteredVacantes = vacantes.filter((v) => {
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      v.titulo.toLowerCase().includes(q) ||
      v.empresas?.nombre.toLowerCase().includes(q) ||
      v.empresas?.parque_industrial.toLowerCase().includes(q) ||
      (v.requisitos || '').toLowerCase().includes(q);
    const matchMod = modalidadFilter === 'Todas' || v.modalidad === modalidadFilter;
    return v.estado !== 'Cerrada' && matchText && matchMod;
  });

  const mapMarkers = empresas.map((emp) => ({
    id: emp.id,
    nombre: emp.nombre,
    parque_industrial: emp.parque_industrial,
    direccion: emp.direccion,
    latitud: emp.latitud ?? 31.6904,
    longitud: emp.longitud ?? -106.4245,
    vacantesCount: vacantes.filter((v) => v.empresa_id === emp.id && v.estado !== 'Cerrada')
      .length,
  }));

  async function handleApply(vacanteId: number) {
    setBusy(true);
    try {
      const res = await fetch('/api/postulaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vacante_id: vacanteId,
          candidato_id: candidato.id,
          mensaje_presentacion: applyMessage,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify('¡Postulación enviada correctamente! Puedes seguir su estado en Mis Postulaciones.');
      setApplyMessage('');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleWithdrawPostulacion(id: number) {
    if (!window.confirm('¿Retirar tu postulación?')) return;
    try {
      const res = await fetch(`/api/postulaciones/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al retirar postulación');
      onNotify('Postulación retirada.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  async function handlePublishForo(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/foro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...foroForm,
          autor_nombre: candidato.nombre_completo,
          autor_rol: 'Candidato',
          empresa_id_sql: foroForm.empresa_id_sql ? Number(foroForm.empresa_id_sql) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify('Publicación compartida en el foro (MongoDB Atlas).');
      setForoForm({
        titulo: '',
        contenido: '',
        categoria: 'Estado / Actualización',
        etiquetas: '',
        empresa_id_sql: '',
      });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleCommentForo(postId: string, e: React.FormEvent) {
    e.preventDefault();
    const texto = commentDrafts[postId]?.trim();
    if (!texto) return;
    try {
      const res = await fetch(`/api/foro/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_comment',
          autor: candidato.nombre_completo,
          texto,
        }),
      });
      if (!res.ok) throw new Error('No se pudo comentar');
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  async function handleUpvoteForo(postId: string) {
    await fetch(`/api/foro/${postId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'upvote' }),
    });
    await onRefresh();
  }

  async function handleSaveCv(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const [sqlRes, mongoRes] = await Promise.all([
        fetch(`/api/candidatos/${candidato.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...cvSqlForm,
            anios_experiencia: Number(cvSqlForm.anios_experiencia),
          }),
        }),
        fetch('/api/perfiles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            candidato_id_sql: candidato.id,
            ...cvMongoForm,
          }),
        }),
      ]);
      if (!sqlRes.ok || !mongoRes.ok) throw new Error('Error al guardar currículum');
      onNotify('Currículum actualizado en Supabase SQL y MongoDB Atlas.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleReplyMessage(m: MensajeDirecto, e: React.FormEvent) {
    e.preventDefault();
    const texto = replyDrafts[m._id]?.trim();
    if (!texto) return;
    try {
      const res = await fetch('/api/mensajes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          empresa_id_sql: m.empresa_id_sql,
          candidato_id_sql: candidato.id,
          vacante_id_sql: m.vacante_id_sql,
          asunto: `Re: ${m.asunto}`,
          contenido: texto,
        }),
      });
      if (!res.ok) throw new Error('Error al responder');
      setReplyDrafts((prev) => ({ ...prev, [m._id]: '' }));
      onNotify(`Respuesta enviada a ${m.empresa_nombre}.`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  const unreadMessagesCount = mensajes.filter(
    (m) => m.remitente_rol === 'empresa' && !m.leido
  ).length;

  const inputCls =
    'mt-1 w-full rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1A221E] focus:border-[#164232] focus:outline-none';

  return (
    <div className="space-y-6">
      {/* Header del Candidato */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#E6E1D8] bg-white p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SourceBadge source="hybrid" detail={`candidato_id=${candidato.id}`} />
            <span className="rounded bg-[#FBF0F0] px-2 py-0.5 text-xs font-medium text-[#8F1D21]">
              Candidato
            </span>
          </div>
          <h2 className="font-editorial mt-2 text-xl font-bold text-[#1A221E]">
            {candidato.nombre_completo}
          </h2>
          <p className="text-xs text-[#5E6862]">
            {candidato.especialidad} · Zona {candidato.colonia_zona} · Inglés{' '}
            {candidato.nivel_ingles}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('vacantes')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'vacantes'
                ? 'bg-[#164232] text-white'
                : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57]'
            }`}
          >
            <Briefcase className="h-4 w-4" /> Vacantes &amp; Mapa ({filteredVacantes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('postulaciones')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'postulaciones'
                ? 'bg-[#164232] text-white'
                : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57]'
            }`}
          >
            <ClipboardList className="h-4 w-4" /> Mis Postulaciones ({postulaciones.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('foro')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'foro'
                ? 'bg-[#9B2226] text-white'
                : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57]'
            }`}
          >
            <MessageSquare className="h-4 w-4" /> Foro &amp; Estados ({foro.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('perfil')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'perfil'
                ? 'bg-[#164232] text-white'
                : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57]'
            }`}
          >
            <UserCog className="h-4 w-4" /> Mi CV &amp; Mensajes
            {unreadMessagesCount > 0 && (
              <span className="rounded-full bg-[#9B2226] px-1.5 py-0.5 text-[10px] text-white">
                {unreadMessagesCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: VACANTES + MAPA INTERACTIVO */}
      {tab === 'vacantes' && (
        <div className="space-y-5">
          {/* Filtros */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6E1D8] bg-white p-3.5">
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#7A847E]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar puesto, empresa, parque industrial o requisito..."
                className="w-full rounded-md border border-[#D8D2C7] bg-[#FAF8F5] py-1.5 pl-8 pr-3 text-sm"
              />
            </div>
            <div className="flex gap-1.5">
              {['Todas', 'Presencial', 'Híbrido', 'Remoto'].map((mod) => (
                <button
                  key={mod}
                  type="button"
                  onClick={() => setModalidadFilter(mod)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
                    modalidadFilter === mod
                      ? 'bg-[#164232] text-white'
                      : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57]'
                  }`}
                >
                  {mod}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Lista de vacantes */}
            <div className="space-y-3 lg:col-span-5">
              {filteredVacantes.map((v) => {
                const isSelected = selectedVacante?.id === v.id;
                const applied = appliedVacanteIds.has(v.id);
                return (
                  <div
                    key={v.id}
                    onClick={() => setSelectedVacante(v)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedVacante(v);
                    }}
                    className={`cursor-pointer rounded-lg border p-4 transition ${
                      isSelected
                        ? 'border-[#164232] bg-[#ECF3EF]/60'
                        : 'border-[#E6E1D8] bg-white hover:border-[#164232]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-[#164232]">
                          {v.empresas?.nombre}
                        </span>
                        <h4 className="font-editorial text-base font-bold text-[#1A221E]">
                          {v.titulo}
                        </h4>
                        <p className="text-xs text-[#5E6862]">
                          <MapPin className="mr-1 inline h-3 w-3 text-[#9B2226]" />
                          {v.empresas?.parque_industrial}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-sm font-bold text-[#1A221E]">
                          ${Number(v.salario_mensual).toLocaleString('es-MX')}
                        </div>
                        <div className="text-[11px] text-[#5E6862]">{v.modalidad}</div>
                      </div>
                    </div>
                    {applied && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded bg-[#ECF3EF] px-2 py-0.5 text-[11px] font-medium text-[#164232]">
                        <CheckCircle2 className="h-3 w-3" /> Ya te postulaste
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Detalle de vacante + Mapa interactivo de Cd. Juárez */}
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-lg border border-[#E6E1D8] bg-white p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#164232]">
                    <MapPin className="h-4 w-4 text-[#9B2226]" />
                    Mapa Interactivo de Empresas en Ciudad Juárez
                  </span>
                  <SourceBadge source="supabase" detail="Geolocalización SQL" />
                </div>
                <JuarezMap
                  mode="view"
                  heightClass="h-64"
                  markers={mapMarkers}
                  selectedId={selectedVacante?.empresa_id ?? null}
                  onSelectMarker={(empId) => {
                    const firstVac = filteredVacantes.find((v) => v.empresa_id === empId);
                    if (firstVac) setSelectedVacante(firstVac);
                  }}
                />
              </div>

              {selectedVacante && (
                <div className="space-y-3 rounded-lg border border-[#E6E1D8] bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#ECE7DD] pb-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          const emp = empresas.find((e) => e.id === selectedVacante.empresa_id);
                          if (emp) setCompanyModalEmpresa(emp);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#9B2226] hover:underline"
                      >
                        <Building2 className="h-3.5 w-3.5" />
                        {selectedVacante.empresas?.nombre} (Ver perfil de empresa y ubicación)
                      </button>
                      <h3 className="font-editorial mt-1 text-xl font-bold text-[#1A221E]">
                        {selectedVacante.titulo}
                      </h3>
                      <p className="text-xs text-[#5E6862]">
                        {selectedVacante.empresas?.direccion ||
                          selectedVacante.empresas?.parque_industrial}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-lg font-bold text-[#164232]">
                        ${Number(selectedVacante.salario_mensual).toLocaleString('es-MX')} MXN/mes
                      </div>
                      <span className="text-xs text-[#5E6862]">
                        {selectedVacante.modalidad} · {selectedVacante.tipo_contrato}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#525D57]">
                      Descripción
                    </h4>
                    <p className="mt-1 text-sm text-[#333D38]">{selectedVacante.descripcion}</p>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#525D57]">
                      Requisitos solicitados
                    </h4>
                    <div className="mt-1 rounded-md border border-[#ECE7DD] bg-[#FAF8F5] p-3 text-xs text-[#333D38]">
                      <pre className="whitespace-pre-wrap font-sans">
                        {selectedVacante.requisitos ||
                          'Consulta los detalles directamente al postularte.'}
                      </pre>
                    </div>
                  </div>

                  {appliedVacanteIds.has(selectedVacante.id) ? (
                    <div className="rounded-md border border-[#BDD3C7] bg-[#ECF3EF] p-3 text-xs font-medium text-[#164232]">
                      Ya enviaste tu postulación a esta vacante. Revisa tu estatus en &ldquo;Mis Postulaciones&rdquo;.
                    </div>
                  ) : (
                    <div className="space-y-2 border-t border-[#ECE7DD] pt-3">
                      <textarea
                        rows={2}
                        value={applyMessage}
                        onChange={(e) => setApplyMessage(e.target.value)}
                        placeholder="Mensaje breve para la empresa (opcional)..."
                        className={inputCls}
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApply(selectedVacante.id)}
                        className="w-full rounded-md bg-[#164232] py-2.5 text-sm font-semibold text-white hover:bg-[#113326] disabled:opacity-50"
                      >
                        {busy ? 'Enviando...' : 'Postularme a esta Vacante'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL / PANEL PERFIL PÚBLICO DE EMPRESA */}
      {companyModalEmpresa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#E6E1D8] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#ECE7DD] pb-3">
              <div>
                <SourceBadge source="supabase" detail="Perfil Público de Empresa" />
                <h3 className="font-editorial mt-2 text-xl font-bold text-[#1A221E]">
                  {companyModalEmpresa.nombre}
                </h3>
                <p className="text-xs text-[#164232]">
                  {companyModalEmpresa.sector} · {companyModalEmpresa.parque_industrial}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompanyModalEmpresa(null)}
                className="rounded-md border border-[#D8D2C7] px-2.5 py-1 text-xs"
              >
                Cerrar
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <p className="text-sm text-[#333D38]">
                {companyModalEmpresa.descripcion_empresa || 'Empresa verificada en Ciudad Juárez.'}
              </p>
              <div className="text-xs text-[#525D57]">
                <strong>Dirección:</strong> {companyModalEmpresa.direccion} ·{' '}
                <strong>Tel:</strong> {companyModalEmpresa.telefono}
              </div>

              <JuarezMap
                mode="view"
                heightClass="h-52"
                markers={[
                  {
                    id: companyModalEmpresa.id,
                    nombre: companyModalEmpresa.nombre,
                    parque_industrial: companyModalEmpresa.parque_industrial,
                    direccion: companyModalEmpresa.direccion,
                    latitud: companyModalEmpresa.latitud ?? 31.6904,
                    longitud: companyModalEmpresa.longitud ?? -106.4245,
                  },
                ]}
                selectedId={companyModalEmpresa.id}
              />

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#525D57]">
                  Vacantes publicadas por {companyModalEmpresa.nombre}
                </h4>
                {vacantes
                  .filter((v) => v.empresa_id === companyModalEmpresa.id && v.estado !== 'Cerrada')
                  .map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#ECE7DD] bg-[#FAF8F5] p-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-[#1A221E]">{v.titulo}</div>
                        <div className="text-xs text-[#5E6862]">
                          {v.modalidad} · ${Number(v.salario_mensual).toLocaleString('es-MX')} MXN
                        </div>
                      </div>
                      {appliedVacanteIds.has(v.id) ? (
                        <span className="text-xs font-semibold text-[#164232]">Postulado</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            handleApply(v.id);
                            setCompanyModalEmpresa(null);
                          }}
                          className="rounded-md bg-[#164232] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Postularme
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MIS POSTULACIONES */}
      {tab === 'postulaciones' && (
        <div className="space-y-3 rounded-lg border border-[#E6E1D8] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#ECE7DD] pb-3">
            <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
              Seguimiento de Mis Postulaciones
            </h3>
            <SourceBadge source="supabase" detail="tabla: postulaciones" />
          </div>
          {postulaciones.length === 0 ? (
            <p className="text-sm text-[#5E6862]">
              Aún no te has postulado a ninguna vacante. Explora el mapa en la pestaña anterior.
            </p>
          ) : (
            postulaciones.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#ECE7DD] bg-[#FAF8F5] p-4"
              >
                <div>
                  <h4 className="font-editorial text-base font-bold text-[#1A221E]">
                    {p.vacantes?.titulo}
                  </h4>
                  <p className="text-xs text-[#164232]">
                    {p.vacantes?.empresas?.nombre} · {p.vacantes?.empresas?.parque_industrial}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#ECF3EF] px-2.5 py-1 text-xs font-semibold text-[#164232]">
                    {p.estado}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleWithdrawPostulacion(p.id)}
                    className="rounded-md border border-[#E6C2C4] p-1.5 text-[#8F1D21] hover:bg-[#FBF0F0]"
                    title="Retirar postulación"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: FORO & ESTADOS */}
      {tab === 'foro' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handlePublishForo}
            className="space-y-3 self-start rounded-lg border border-[#E6E1D8] bg-white p-5"
          >
            <div className="flex items-center justify-between border-b border-[#ECE7DD] pb-2.5">
              <h3 className="font-editorial font-bold text-[#1A221E]">
                Publicar Estado o Pregunta
              </h3>
              <SourceBadge source="mongodb" />
            </div>
            <label className="block text-xs font-medium text-[#525D57]">
              Tipo / Categoría
              <select
                value={foroForm.categoria}
                onChange={(e) =>
                  setForoForm({
                    ...foroForm,
                    categoria: e.target.value as ForoPublicacion['categoria'],
                  })
                }
                className={inputCls}
              >
                <option value="Estado / Actualización">Estado / Actualización</option>
                <option value="Entrevistas">Entrevistas</option>
                <option value="Salarios y Prestaciones">Salarios y Prestaciones</option>
                <option value="Transporte y Zonas">Transporte y Zonas</option>
                <option value="Cultura Laboral">Cultura Laboral</option>
                <option value="Tecnología e Ingeniería">Tecnología e Ingeniería</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-[#525D57]">
              Título *
              <input
                required
                value={foroForm.titulo}
                onChange={(e) => setForoForm({ ...foroForm, titulo: e.target.value })}
                placeholder="Ej. Busco vacante de PLC en turno matutino"
                className={inputCls}
              />
            </label>
            <label className="block text-xs font-medium text-[#525D57]">
              Mencionar Empresa (Opcional)
              <select
                value={foroForm.empresa_id_sql}
                onChange={(e) => setForoForm({ ...foroForm, empresa_id_sql: e.target.value })}
                className={inputCls}
              >
                <option value="">General de Cd. Juárez</option>
                {empresas.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-[#525D57]">
              Etiquetas (coma)
              <input
                value={foroForm.etiquetas}
                onChange={(e) => setForoForm({ ...foroForm, etiquetas: e.target.value })}
                placeholder="Bermúdez, Disponible, Ingeniería"
                className={inputCls}
              />
            </label>
            <label className="block text-xs font-medium text-[#525D57]">
              Mensaje / Estado *
              <textarea
                required
                rows={3}
                value={foroForm.contenido}
                onChange={(e) => setForoForm({ ...foroForm, contenido: e.target.value })}
                placeholder="Comparte tu estado profesional o pregunta..."
                className={inputCls}
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-md bg-[#9B2226] py-2.5 text-sm font-semibold text-white hover:bg-[#7D1B1E] disabled:opacity-50"
            >
              Publicar en el Foro
            </button>
          </form>

          <div className="space-y-4 lg:col-span-2">
            {foro.map((post) => (
              <article key={post._id} className="rounded-lg border border-[#E6E1D8] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#FBF0F0] px-2 py-0.5 text-xs font-medium text-[#8F1D21]">
                      {post.categoria}
                    </span>
                    {post.empresa_sql && (
                      <span className="rounded bg-[#FAF4E6] px-2 py-0.5 text-xs text-[#7A5918]">
                        {post.empresa_sql.nombre}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpvoteForo(post._id)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E6C2C4] bg-[#FBF0F0] px-2.5 py-1 text-xs font-medium text-[#8F1D21]"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" /> {post.votos_utiles}
                  </button>
                </div>
                <h4 className="font-editorial mt-2 text-base font-bold text-[#1A221E]">
                  {post.titulo}
                </h4>
                <p className="text-xs text-[#5E6862]">
                  {post.autor_nombre} ({post.autor_rol}) ·{' '}
                  {new Date(post.created_at).toLocaleDateString('es-MX')}
                </p>
                <p className="mt-2 text-sm text-[#333D38]">{post.contenido}</p>

                <div className="mt-3 space-y-2 border-t border-[#ECE7DD] pt-3">
                  {post.comentarios?.map((c) => (
                    <div
                      key={c.id}
                      className="rounded border border-[#ECE7DD] bg-[#FAF8F5] px-3 py-1.5 text-xs"
                    >
                      <strong className="text-[#8F1D21]">{c.autor}: </strong>
                      {c.texto}
                    </div>
                  ))}
                  <form onSubmit={(e) => handleCommentForo(post._id, e)} className="flex gap-2">
                    <input
                      value={commentDrafts[post._id] || ''}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [post._id]: e.target.value }))
                      }
                      placeholder="Comentar en este hilo..."
                      className="flex-1 rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-md bg-[#164232] px-3 py-1.5 text-xs font-medium text-white"
                    >
                      <Send className="h-3 w-3" /> Enviar
                    </button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: MI CURRÍCULUM Y MENSAJES */}
      {tab === 'perfil' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveCv}
            className="space-y-3 rounded-lg border border-[#E6E1D8] bg-white p-5 lg:col-span-6"
          >
            <div className="flex items-center justify-between border-b border-[#ECE7DD] pb-2.5">
              <h3 className="font-editorial flex items-center gap-2 text-lg font-bold text-[#1A221E]">
                <FileText className="h-5 w-5 text-[#164232]" /> Editar Mi Currículum
              </h3>
              <SourceBadge source="hybrid" detail="SQL + NoSQL" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                Nombre completo
                <input
                  required
                  value={cvSqlForm.nombre_completo}
                  onChange={(e) => setCvSqlForm({ ...cvSqlForm, nombre_completo: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className="block text-xs font-medium text-[#525D57]">
                Especialidad
                <input
                  required
                  value={cvSqlForm.especialidad}
                  onChange={(e) => setCvSqlForm({ ...cvSqlForm, especialidad: e.target.value })}
                  className={inputCls}
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                Teléfono
                <input
                  required
                  value={cvSqlForm.telefono}
                  onChange={(e) => setCvSqlForm({ ...cvSqlForm, telefono: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className="block text-xs font-medium text-[#525D57]">
                Zona Cd. Juárez
                <input
                  required
                  value={cvSqlForm.colonia_zona}
                  onChange={(e) => setCvSqlForm({ ...cvSqlForm, colonia_zona: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className="block text-xs font-medium text-[#525D57]">
                Años exp.
                <input
                  type="number"
                  min={0}
                  value={cvSqlForm.anios_experiencia}
                  onChange={(e) =>
                    setCvSqlForm({ ...cvSqlForm, anios_experiencia: e.target.value })
                  }
                  className={inputCls}
                />
              </label>
            </div>

            <label className="block text-xs font-medium text-[#525D57]">
              Nivel de Inglés
              <select
                value={cvSqlForm.nivel_ingles}
                onChange={(e) => setCvSqlForm({ ...cvSqlForm, nivel_ingles: e.target.value })}
                className={inputCls}
              >
                <option>Básico (A2)</option>
                <option>Intermedio (B1)</option>
                <option>Avanzado (B2)</option>
                <option>Avanzado (C1)</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Resumen Profesional (MongoDB)
              <textarea
                rows={3}
                value={cvMongoForm.resumen_profesional}
                onChange={(e) =>
                  setCvMongoForm({ ...cvMongoForm, resumen_profesional: e.target.value })
                }
                className={inputCls}
              />
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Habilidades (separadas por coma)
              <input
                value={cvMongoForm.habilidades}
                onChange={(e) => setCvMongoForm({ ...cvMongoForm, habilidades: e.target.value })}
                className={inputCls}
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                Turnos disponibles
                <input
                  value={cvMongoForm.disponibilidad_turnos}
                  onChange={(e) =>
                    setCvMongoForm({ ...cvMongoForm, disponibilidad_turnos: e.target.value })
                  }
                  className={inputCls}
                />
              </label>
              <label className="block text-xs font-medium text-[#525D57]">
                Enlace a Portafolio
                <input
                  value={cvMongoForm.enlace_portafolio}
                  onChange={(e) =>
                    setCvMongoForm({ ...cvMongoForm, enlace_portafolio: e.target.value })
                  }
                  className={inputCls}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-md bg-[#164232] py-2.5 text-sm font-semibold text-white hover:bg-[#113326] disabled:opacity-50"
            >
              {busy ? 'Guardando...' : 'Guardar Currículum'}
            </button>
          </form>

          {/* Vista previa CV + Bandeja de Mensajes de Empresas */}
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-lg border border-[#E6E1D8] bg-white p-5">
              <h4 className="font-editorial border-b border-[#ECE7DD] pb-2 text-base font-bold text-[#1A221E]">
                Así ven tu Currículum las Empresas
              </h4>
              <div className="mt-3 space-y-2 text-xs text-[#333D38]">
                <div className="text-base font-bold text-[#164232]">{cvSqlForm.nombre_completo}</div>
                <div>
                  {cvSqlForm.especialidad} · {cvSqlForm.anios_experiencia} años exp. · Inglés{' '}
                  {cvSqlForm.nivel_ingles}
                </div>
                <p className="text-[#525D57]">
                  {cvMongoForm.resumen_profesional || 'Completa tu resumen profesional.'}
                </p>
                {cvMongoForm.enlace_portafolio && (
                  <a
                    href={cvMongoForm.enlace_portafolio}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#164232] underline"
                  >
                    Portafolio <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-[#E6E1D8] bg-white p-5">
              <div className="flex items-center justify-between border-b border-[#ECE7DD] pb-2">
                <h4 className="font-editorial flex items-center gap-2 text-base font-bold text-[#1A221E]">
                  <Mail className="h-4 w-4 text-[#9B2226]" /> Mensajes de Empresas ({mensajes.length})
                </h4>
                <SourceBadge source="mongodb" detail="mensajes_directos" />
              </div>
              {mensajes.length === 0 ? (
                <p className="text-xs text-[#5E6862]">
                  Cuando una empresa te envíe un mensaje directo, aparecerá aquí.
                </p>
              ) : (
                mensajes.map((m) => (
                  <div
                    key={m._id}
                    className="space-y-2 rounded-md border border-[#ECE7DD] bg-[#FAF8F5] p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <strong className="text-[#164232]">
                        {m.remitente_rol === 'empresa' ? `De: ${m.empresa_nombre}` : `Enviado a: ${m.empresa_nombre}`}
                      </strong>
                      <span className="text-[#7A847E]">
                        {new Date(m.created_at).toLocaleString('es-MX')}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#1A221E]">{m.asunto}</div>
                    <p className="text-xs text-[#333D38]">{m.contenido}</p>
                    {m.remitente_rol === 'empresa' && (
                      <form onSubmit={(e) => handleReplyMessage(m, e)} className="flex gap-2 pt-1">
                        <input
                          value={replyDrafts[m._id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [m._id]: e.target.value }))
                          }
                          placeholder="Responder a la empresa..."
                          className="flex-1 rounded border border-[#D8D2C7] bg-white px-2.5 py-1 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded bg-[#9B2226] px-2.5 py-1 text-xs font-medium text-white"
                        >
                          Responder
                        </button>
                      </form>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
