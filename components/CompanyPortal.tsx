'use client';

import { useState } from 'react';
import {
  Briefcase,
  Building2,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  Settings,
  Trash2,
  Users,
  X,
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
import { ForumMongoPanel } from './ForumMongoPanel';
import { JUAREZ_ZONAS_PRESETS, JuarezMap } from './JuarezMap';
import { SourceBadge } from './SourceBadge';

interface CompanyPortalProps {
  empresa: Empresa;
  vacantes: Vacante[];
  postulaciones: Postulacion[];
  candidatos: Candidato[];
  perfiles: PerfilExtendido[];
  foro: ForoPublicacion[];
  mensajes: MensajeDirecto[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type CompanyTab = 'vacantes' | 'postulaciones' | 'mensajes' | 'foro' | 'perfil';

export function CompanyPortal({
  empresa,
  vacantes,
  postulaciones,
  candidatos,
  perfiles,
  foro,
  mensajes,
  onRefresh,
  onNotify,
}: CompanyPortalProps) {
  const [tab, setTab] = useState<CompanyTab>('vacantes');
  const [saving, setSaving] = useState(false);

  // Vacante form
  const [editingVacante, setEditingVacante] = useState<Vacante | null>(null);
  const [vacanteForm, setVacanteForm] = useState({
    titulo: '',
    descripcion: '',
    requisitos: '',
    modalidad: 'Presencial' as Vacante['modalidad'],
    tipo_contrato: 'Tiempo completo' as Vacante['tipo_contrato'],
    salario_mensual: '',
    estado: 'Abierta' as Vacante['estado'],
  });

  // Visor de CV de candidato + mensaje directo
  const [selectedCvCandidato, setSelectedCvCandidato] = useState<Candidato | null>(null);
  const [msgForm, setMsgForm] = useState({
    candidato_id_sql: '',
    vacante_id_sql: '',
    asunto: '',
    contenido: '',
  });

  // Configuración del perfil empresarial
  const [perfilForm, setPerfilForm] = useState({
    nombre: empresa.nombre,
    sector: empresa.sector,
    parque_industrial: empresa.parque_industrial,
    direccion: empresa.direccion || '',
    descripcion_empresa: empresa.descripcion_empresa || '',
    latitud: empresa.latitud ?? 31.6904,
    longitud: empresa.longitud ?? -106.4245,
    rfc: empresa.rfc || '',
    correo_contacto: empresa.correo_contacto,
    telefono: empresa.telefono,
  });

  const misVacantes = vacantes.filter((v) => v.empresa_id === empresa.id);
  const perfilesByCand = new Map(perfiles.map((p) => [Number(p.candidato_id_sql), p]));

  async function handleSaveVacante(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingVacante ? `/api/vacantes/${editingVacante.id}` : '/api/vacantes';
      const method = editingVacante ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...vacanteForm,
          empresa_id: empresa.id,
          salario_mensual: Number(vacanteForm.salario_mensual),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify(
        editingVacante
          ? 'Vacante actualizada en Supabase.'
          : 'Nueva vacante publicada con la ubicación de tu empresa.'
      );
      setEditingVacante(null);
      setVacanteForm({
        titulo: '',
        descripcion: '',
        requisitos: '',
        modalidad: 'Presencial',
        tipo_contrato: 'Tiempo completo',
        salario_mensual: '',
        estado: 'Abierta',
      });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteVacante(v: Vacante) {
    if (!window.confirm(`¿Eliminar la vacante "${v.titulo}"?`)) return;
    try {
      const res = await fetch(`/api/vacantes/${v.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify('Vacante eliminada.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  async function handleUpdatePostulacionEstado(id: number, estado: Postulacion['estado']) {
    try {
      const res = await fetch(`/api/postulaciones/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify(`Postulación actualizada a "${estado}".`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/mensajes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          empresa_id_sql: empresa.id,
          candidato_id_sql: Number(msgForm.candidato_id_sql || selectedCvCandidato?.id),
          vacante_id_sql: msgForm.vacante_id_sql ? Number(msgForm.vacante_id_sql) : null,
          asunto: msgForm.asunto,
          contenido: msgForm.contenido,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify('Mensaje enviado al candidato (guardado en MongoDB Atlas).');
      setMsgForm({ candidato_id_sql: '', vacante_id_sql: '', asunto: '', contenido: '' });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePerfilEmpresa(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/empresas/${empresa.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(perfilForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify('Perfil y ubicación de empresa actualizados en Supabase.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    'mt-1 w-full rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1A221E] focus:border-[#164232] focus:outline-none';

  const navItems: { id: CompanyTab; label: string; count?: number; icon: React.ReactNode }[] = [
    { id: 'vacantes', label: 'Mis Vacantes', count: misVacantes.length, icon: <Briefcase className="h-4 w-4" /> },
    { id: 'postulaciones', label: 'Postulaciones y CVs', count: postulaciones.length, icon: <ClipboardCheck className="h-4 w-4" /> },
    { id: 'mensajes', label: 'Mensajes', count: mensajes.length, icon: <Mail className="h-4 w-4" /> },
    { id: 'foro', label: 'Foro JRZ', count: foro.length, icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'perfil', label: 'Mi Perfil y Mapa', icon: <Settings className="h-4 w-4" /> },
  ];

  const activeCvPerfil = selectedCvCandidato
    ? perfilesByCand.get(selectedCvCandidato.id)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Encabezado de Empresa */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#E6E1D8] bg-white p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SourceBadge source="supabase" detail={`empresa_id=${empresa.id}`} />
            <span className="rounded bg-[#ECF3EF] px-2 py-0.5 text-xs font-medium text-[#164232]">
              Cuenta Empresarial
            </span>
          </div>
          <h2 className="font-editorial mt-2 text-xl font-bold text-[#1A221E]">{empresa.nombre}</h2>
          <p className="text-xs text-[#5E6862]">
            {empresa.sector} · {empresa.parque_industrial} · {empresa.direccion}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {navItems.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setTab(n.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                tab === n.id
                  ? 'bg-[#164232] text-white'
                  : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57] hover:text-[#1A221E]'
              }`}
            >
              {n.icon}
              {n.label}
              {n.count !== undefined && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] ${
                    tab === n.id ? 'bg-white/20 text-white' : 'bg-[#ECE7DD] text-[#333D38]'
                  }`}
                >
                  {n.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: MIS VACANTES */}
      {tab === 'vacantes' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSaveVacante}
            className="space-y-3 self-start rounded-lg border border-[#E6E1D8] bg-white p-5"
          >
            <div className="flex items-center justify-between border-b border-[#ECE7DD] pb-2.5">
              <h3 className="font-editorial font-bold text-[#1A221E]">
                {editingVacante ? `Editar Vacante #${editingVacante.id}` : 'Publicar Vacante'}
              </h3>
              {editingVacante && (
                <button
                  type="button"
                  onClick={() => setEditingVacante(null)}
                  className="text-[#646F69]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="rounded-md border border-[#ECE7DD] bg-[#FAF8F5] p-2.5 text-[11px] text-[#525D57]">
              <MapPin className="mr-1 inline h-3 w-3 text-[#9B2226]" />
              Se mostrará tu ubicación en el mapa: <strong>{empresa.direccion}</strong>
            </div>

            <label className="block text-xs font-medium text-[#525D57]">
              Título del Puesto *
              <input
                required
                value={vacanteForm.titulo}
                onChange={(e) => setVacanteForm({ ...vacanteForm, titulo: e.target.value })}
                placeholder="Ej. Ingeniero de Procesos SMT"
                className={inputCls}
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                Modalidad
                <select
                  value={vacanteForm.modalidad}
                  onChange={(e) =>
                    setVacanteForm({
                      ...vacanteForm,
                      modalidad: e.target.value as Vacante['modalidad'],
                    })
                  }
                  className={inputCls}
                >
                  <option value="Presencial">Presencial</option>
                  <option value="Híbrido">Híbrido</option>
                  <option value="Remoto">Remoto</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-[#525D57]">
                Salario Mensual (MXN) *
                <input
                  required
                  type="number"
                  min={1000}
                  step="100"
                  value={vacanteForm.salario_mensual}
                  onChange={(e) =>
                    setVacanteForm({ ...vacanteForm, salario_mensual: e.target.value })
                  }
                  placeholder="28000"
                  className={inputCls}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                Contrato
                <select
                  value={vacanteForm.tipo_contrato}
                  onChange={(e) =>
                    setVacanteForm({
                      ...vacanteForm,
                      tipo_contrato: e.target.value as Vacante['tipo_contrato'],
                    })
                  }
                  className={inputCls}
                >
                  <option value="Tiempo completo">Tiempo completo</option>
                  <option value="Medio tiempo">Medio tiempo</option>
                  <option value="Prácticas profesionales">Prácticas profesionales</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-[#525D57]">
                Estado
                <select
                  value={vacanteForm.estado}
                  onChange={(e) =>
                    setVacanteForm({ ...vacanteForm, estado: e.target.value as Vacante['estado'] })
                  }
                  className={inputCls}
                >
                  <option value="Abierta">Abierta</option>
                  <option value="En proceso">En proceso</option>
                  <option value="Cerrada">Cerrada</option>
                </select>
              </label>
            </div>

            <label className="block text-xs font-medium text-[#525D57]">
              Descripción del Puesto *
              <textarea
                required
                rows={2}
                value={vacanteForm.descripcion}
                onChange={(e) => setVacanteForm({ ...vacanteForm, descripcion: e.target.value })}
                placeholder="Actividades principales, horario, prestaciones..."
                className={inputCls}
              />
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Requisitos que pide la empresa *
              <textarea
                required
                rows={3}
                value={vacanteForm.requisitos}
                onChange={(e) => setVacanteForm({ ...vacanteForm, requisitos: e.target.value })}
                placeholder="• Ingeniería terminada o afín&#10;• Experiencia mínima 2 años&#10;• Inglés intermedio"
                className={inputCls}
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#164232] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#113326] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Guardando...' : editingVacante ? 'Actualizar Vacante' : 'Publicar Vacante'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {misVacantes.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#D8D2C7] bg-white p-6 text-center text-sm text-[#5E6862]">
                Aún no has publicado vacantes. Usa el formulario de la izquierda para publicar tu primera oferta.
              </div>
            ) : (
              misVacantes.map((v) => (
                <article key={v.id} className="rounded-lg border border-[#E6E1D8] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#ECF3EF] px-2 py-0.5 text-xs font-medium text-[#164232]">
                          {v.estado}
                        </span>
                        <span className="rounded bg-[#FAF8F5] px-2 py-0.5 text-xs text-[#525D57] ring-1 ring-[#E6E1D8]">
                          {v.modalidad} · {v.tipo_contrato}
                        </span>
                      </div>
                      <h4 className="font-editorial mt-1.5 text-base font-bold text-[#1A221E]">
                        {v.titulo}
                      </h4>
                    </div>
                    <div className="font-mono text-base font-bold text-[#164232]">
                      ${Number(v.salario_mensual).toLocaleString('es-MX')} MXN
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-[#333D38]">{v.descripcion}</p>
                  {v.requisitos && (
                    <div className="mt-2.5 rounded-md border border-[#ECE7DD] bg-[#FAF8F5] p-2.5 text-xs text-[#525D57]">
                      <strong className="text-[#1A221E]">Requisitos:</strong>
                      <pre className="mt-1 whitespace-pre-wrap font-sans">{v.requisitos}</pre>
                    </div>
                  )}
                  <div className="mt-3 flex justify-end gap-2 border-t border-[#ECE7DD] pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVacante(v);
                        setVacanteForm({
                          titulo: v.titulo,
                          descripcion: v.descripcion,
                          requisitos: v.requisitos || '',
                          modalidad: v.modalidad,
                          tipo_contrato: v.tipo_contrato,
                          salario_mensual: String(v.salario_mensual),
                          estado: v.estado,
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[#D8D2C7] px-2.5 py-1 text-xs text-[#333D38]"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteVacante(v)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E6C2C4] px-2.5 py-1 text-xs text-[#8F1D21]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Eliminar
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: POSTULACIONES Y CURRÍCULUMS */}
      {tab === 'postulaciones' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
              Postulaciones Recibidas ({postulaciones.length})
            </h3>
            {postulaciones.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#D8D2C7] bg-white p-5 text-sm text-[#5E6862]">
                Aún no tienes postulaciones recibidas en tus vacantes.
              </p>
            ) : (
              postulaciones.map((p) => (
                <div key={p.id} className="rounded-lg border border-[#E6E1D8] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="font-editorial text-base font-bold text-[#1A221E]">
                        {p.candidatos?.nombre_completo}
                      </h4>
                      <p className="text-xs font-medium text-[#164232]">
                        Vacante: {p.vacantes?.titulo} · {p.candidatos?.especialidad}
                      </p>
                      <p className="text-xs text-[#5E6862]">
                        Zona: {p.candidatos?.colonia_zona} · Inglés: {p.candidatos?.nivel_ingles}
                      </p>
                    </div>
                    <select
                      aria-label={`Cambiar estatus postulación ${p.id}`}
                      value={p.estado}
                      onChange={(e) =>
                        handleUpdatePostulacionEstado(p.id, e.target.value as Postulacion['estado'])
                      }
                      className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium"
                    >
                      <option value="Recibida">Recibida</option>
                      <option value="En revisión">En revisión</option>
                      <option value="Entrevista">Entrevista</option>
                      <option value="Contratado">Contratado</option>
                      <option value="Rechazada">Rechazada</option>
                    </select>
                  </div>
                  {p.mensaje_presentacion && (
                    <p className="mt-2 rounded bg-[#FAF8F5] p-2 text-xs text-[#525D57]">
                      &ldquo;{p.mensaje_presentacion}&rdquo;
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const cand = candidatos.find((c) => c.id === p.candidato_id) ?? null;
                        setSelectedCvCandidato(cand);
                        if (cand) {
                          setMsgForm({
                            candidato_id_sql: String(cand.id),
                            vacante_id_sql: String(p.vacante_id),
                            asunto: `Seguimiento: ${p.vacantes?.titulo}`,
                            contenido: '',
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-[#164232] px-3 py-1 text-xs font-medium text-white"
                    >
                      <FileText className="h-3.5 w-3.5" /> Ver Currículum y Enviar Mensaje
                    </button>
                  </div>
                </div>
              ))
            )}

            {/* Directorio de Candidatos */}
            <div className="pt-4">
              <h3 className="font-editorial mb-3 flex items-center gap-2 text-base font-bold text-[#1A221E]">
                <Users className="h-4 w-4 text-[#9B2226]" /> Explorar Currículums de Candidatos
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {candidatos.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCvCandidato(c);
                      setMsgForm({
                        candidato_id_sql: String(c.id),
                        vacante_id_sql: '',
                        asunto: `Oportunidad en ${empresa.nombre}`,
                        contenido: '',
                      });
                    }}
                    className={`rounded-lg border p-3 text-left transition ${
                      selectedCvCandidato?.id === c.id
                        ? 'border-[#164232] bg-[#ECF3EF]'
                        : 'border-[#E6E1D8] bg-white hover:border-[#164232]/50'
                    }`}
                  >
                    <div className="text-sm font-bold text-[#1A221E]">{c.nombre_completo}</div>
                    <div className="text-xs text-[#164232]">{c.especialidad}</div>
                    <div className="text-[11px] text-[#5E6862]">
                      {c.anios_experiencia} años exp. · {c.nivel_ingles}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Panel lateral: Solo Currículum + Enviar Mensaje */}
          <aside className="self-start rounded-lg border border-[#E6E1D8] bg-white p-5 lg:col-span-5">
            {selectedCvCandidato ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between border-b border-[#ECE7DD] pb-3">
                  <div>
                    <SourceBadge source="hybrid" detail="Currículum del Candidato" />
                    <h4 className="font-editorial mt-2 text-lg font-bold text-[#1A221E]">
                      {selectedCvCandidato.nombre_completo}
                    </h4>
                    <p className="text-xs font-medium text-[#164232]">
                      {selectedCvCandidato.especialidad} · {selectedCvCandidato.anios_experiencia}{' '}
                      años de experiencia
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-[#525D57]">
                  <div>
                    <strong>Zona en Cd. Juárez:</strong> {selectedCvCandidato.colonia_zona}
                  </div>
                  <div>
                    <strong>Inglés:</strong> {selectedCvCandidato.nivel_ingles}
                  </div>
                  <div>
                    <strong>Contacto:</strong> {selectedCvCandidato.correo} ·{' '}
                    {selectedCvCandidato.telefono}
                  </div>
                </div>

                {activeCvPerfil ? (
                  <div className="space-y-2.5 rounded-md border border-[#E6C2C4] bg-[#FAF8F5] p-3.5">
                    <SourceBadge source="mongodb" detail="Currículum Extendido" />
                    <p className="text-xs leading-relaxed text-[#333D38]">
                      {activeCvPerfil.resumen_profesional || 'Sin resumen registrado.'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeCvPerfil.habilidades.map((h) => (
                        <span
                          key={h}
                          className="rounded border border-[#E6C2C4] bg-white px-2 py-0.5 text-[11px] text-[#8F1D21]"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                    <div className="text-[11px] text-[#5E6862]">
                      Turnos disponibles: {activeCvPerfil.disponibilidad_turnos.join(', ')}
                    </div>
                    {activeCvPerfil.enlace_portafolio && (
                      <a
                        href={activeCvPerfil.enlace_portafolio}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#164232] hover:underline"
                      >
                        Ver Portafolio <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#5E6862]">
                    Este candidato aún no ha completado su resumen extendido en MongoDB.
                  </p>
                )}

                {/* Enviar mensaje al candidato */}
                <form
                  onSubmit={handleSendMessage}
                  className="space-y-2.5 border-t border-[#ECE7DD] pt-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#9B2226]">
                      Enviar Mensaje Directo
                    </span>
                    <SourceBadge source="mongodb" detail="mensajes_directos" />
                  </div>
                  <input
                    required
                    value={msgForm.asunto}
                    onChange={(e) => setMsgForm({ ...msgForm, asunto: e.target.value })}
                    placeholder="Asunto (ej. Invitación a entrevista)"
                    className={inputCls}
                  />
                  <textarea
                    required
                    rows={3}
                    value={msgForm.contenido}
                    onChange={(e) => setMsgForm({ ...msgForm, contenido: e.target.value })}
                    placeholder="Escribe fecha, horario o detalles de la entrevista..."
                    className={inputCls}
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#9B2226] py-2 text-xs font-semibold text-white hover:bg-[#7D1B1E] disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" /> Enviar Mensaje al Candidato
                  </button>
                </form>
              </div>
            ) : (
              <p className="text-sm text-[#5E6862]">
                Selecciona un postulante o candidato para ver su currículum y enviarle un mensaje.
              </p>
            )}
          </aside>
        </div>
      )}

      {/* TAB 3: MENSAJES */}
      {tab === 'mensajes' && (
        <div className="space-y-3 rounded-lg border border-[#E6E1D8] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#ECE7DD] pb-3">
            <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
              Mensajes con Candidatos
            </h3>
            <SourceBadge source="mongodb" detail="mensajes_directos" />
          </div>
          {mensajes.length === 0 ? (
            <p className="text-sm text-[#5E6862]">
              No hay mensajes enviados aún. Abre un currículum en &ldquo;Postulaciones y CVs&rdquo; para contactar a un candidato.
            </p>
          ) : (
            mensajes.map((m) => (
              <div key={m._id} className="rounded-md border border-[#ECE7DD] bg-[#FAF8F5] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#164232]">
                    {m.remitente_rol === 'empresa' ? 'Enviado a' : 'Respuesta de'}:{' '}
                    {m.candidato_nombre}
                  </span>
                  <span className="text-[#7A847E]">
                    {new Date(m.created_at).toLocaleString('es-MX')}
                  </span>
                </div>
                <div className="mt-1 text-sm font-bold text-[#1A221E]">{m.asunto}</div>
                <p className="mt-1 text-xs text-[#333D38]">{m.contenido}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: FORO */}
      {tab === 'foro' && (
        <ForumMongoPanel
          foro={foro}
          perfiles={perfiles}
          empresas={[empresa]}
          vacantes={misVacantes}
          candidatos={candidatos}
          onRefresh={onRefresh}
          onNotify={onNotify}
        />
      )}

      {/* TAB 5: MI PERFIL Y MAPA */}
      {tab === 'perfil' && (
        <form
          onSubmit={handleSavePerfilEmpresa}
          className="grid gap-6 rounded-lg border border-[#E6E1D8] bg-white p-5 lg:grid-cols-2"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b border-[#ECE7DD] pb-2.5">
              <Building2 className="h-5 w-5 text-[#164232]" />
              <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
                Configuración de Perfil Empresarial
              </h3>
            </div>

            <label className="block text-xs font-medium text-[#525D57]">
              Nombre de la Empresa
              <input
                required
                value={perfilForm.nombre}
                onChange={(e) => setPerfilForm({ ...perfilForm, nombre: e.target.value })}
                className={inputCls}
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                Sector
                <input
                  required
                  value={perfilForm.sector}
                  onChange={(e) => setPerfilForm({ ...perfilForm, sector: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className="block text-xs font-medium text-[#525D57]">
                Parque Industrial / Zona
                <select
                  value={perfilForm.parque_industrial}
                  onChange={(e) => {
                    const preset = JUAREZ_ZONAS_PRESETS.find((z) => z.label === e.target.value);
                    setPerfilForm({
                      ...perfilForm,
                      parque_industrial: e.target.value,
                      latitud: preset?.lat ?? perfilForm.latitud,
                      longitud: preset?.lng ?? perfilForm.longitud,
                    });
                  }}
                  className={inputCls}
                >
                  {JUAREZ_ZONAS_PRESETS.map((z) => (
                    <option key={z.label} value={z.label}>
                      {z.label}
                    </option>
                  ))}
                  {!JUAREZ_ZONAS_PRESETS.some((z) => z.label === perfilForm.parque_industrial) && (
                    <option value={perfilForm.parque_industrial}>
                      {perfilForm.parque_industrial}
                    </option>
                  )}
                </select>
              </label>
            </div>

            <label className="block text-xs font-medium text-[#525D57]">
              Dirección Física (visible en mapa y perfil)
              <input
                required
                value={perfilForm.direccion}
                onChange={(e) => setPerfilForm({ ...perfilForm, direccion: e.target.value })}
                className={inputCls}
              />
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Descripción de la Empresa
              <textarea
                rows={3}
                value={perfilForm.descripcion_empresa}
                onChange={(e) =>
                  setPerfilForm({ ...perfilForm, descripcion_empresa: e.target.value })
                }
                className={inputCls}
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                Teléfono
                <input
                  required
                  value={perfilForm.telefono}
                  onChange={(e) => setPerfilForm({ ...perfilForm, telefono: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className="block text-xs font-medium text-[#525D57]">
                Correo de Contacto
                <input
                  required
                  type="email"
                  value={perfilForm.correo_contacto}
                  onChange={(e) =>
                    setPerfilForm({ ...perfilForm, correo_contacto: e.target.value })
                  }
                  className={inputCls}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-md bg-[#164232] py-2.5 text-sm font-semibold text-white hover:bg-[#113326] disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Perfil y Ubicación'}
            </button>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-[#525D57]">
              <span>Haz clic en el mapa para actualizar las coordenadas exactas</span>
              <span className="font-mono">
                {perfilForm.latitud}, {perfilForm.longitud}
              </span>
            </div>
            <JuarezMap
              mode="picker"
              heightClass="h-80"
              pickerCoords={{ lat: perfilForm.latitud, lng: perfilForm.longitud }}
              onPickCoords={(lat, lng) =>
                setPerfilForm({ ...perfilForm, latitud: lat, longitud: lng })
              }
            />
          </div>
        </form>
      )}
    </div>
  );
}
