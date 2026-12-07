'use client';

import { useState } from 'react';
import {
  Briefcase,
  Building2,
  ClipboardCheck,
  Edit3,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Candidato, Empresa, Postulacion, Vacante } from '@/lib/types';
import { SourceBadge } from './SourceBadge';

interface HiringSqlPanelProps {
  empresas: Empresa[];
  vacantes: Vacante[];
  candidatos: Candidato[];
  postulaciones: Postulacion[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type SqlSubTab = 'vacantes' | 'empresas' | 'candidatos' | 'postulaciones';

export function HiringSqlPanel({
  empresas,
  vacantes,
  candidatos,
  postulaciones,
  onRefresh,
  onNotify,
}: HiringSqlPanelProps) {
  const [subTab, setSubTab] = useState<SqlSubTab>('vacantes');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingEmpresa, setEditingEmpresa] = useState<Empresa | null>(null);
  const [empresaForm, setEmpresaForm] = useState({
    nombre: '',
    sector: 'Manufactura / Maquiladora',
    parque_industrial: 'Parque Industrial Antonio J. Bermúdez',
    rfc: '',
    correo_contacto: '',
    telefono: '',
    verificada: true,
  });

  const [editingVacante, setEditingVacante] = useState<Vacante | null>(null);
  const [vacanteForm, setVacanteForm] = useState({
    empresa_id: '',
    titulo: '',
    descripcion: '',
    modalidad: 'Presencial' as Vacante['modalidad'],
    tipo_contrato: 'Tiempo completo' as Vacante['tipo_contrato'],
    salario_mensual: '',
    estado: 'Abierta' as Vacante['estado'],
  });

  const [editingCandidato, setEditingCandidato] = useState<Candidato | null>(null);
  const [candidatoForm, setCandidatoForm] = useState({
    nombre_completo: '',
    correo: '',
    telefono: '',
    colonia_zona: 'Pronaf',
    especialidad: '',
    nivel_ingles: 'Intermedio (B1)',
    anios_experiencia: '1',
  });

  const [postulacionForm, setPostulacionForm] = useState({
    vacante_id: '',
    candidato_id: '',
    estado: 'Recibida' as Postulacion['estado'],
    mensaje_presentacion: '',
  });

  const query = search.trim().toLowerCase();

  async function handleSaveEmpresa(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingEmpresa ? `/api/empresas/${editingEmpresa.id}` : '/api/empresas';
      const method = editingEmpresa ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(empresaForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error al guardar empresa');
      onNotify(
        editingEmpresa
          ? 'Empresa actualizada en Supabase SQL.'
          : 'Empresa registrada en Supabase SQL.'
      );
      setEditingEmpresa(null);
      setEmpresaForm({
        nombre: '',
        sector: 'Manufactura / Maquiladora',
        parque_industrial: 'Parque Industrial Antonio J. Bermúdez',
        rfc: '',
        correo_contacto: '',
        telefono: '',
        verificada: true,
      });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEmpresa(emp: Empresa) {
    if (!window.confirm(`¿Eliminar la empresa "${emp.nombre}" de Supabase?`)) return;
    try {
      const res = await fetch(`/api/empresas/${emp.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify('Empresa eliminada de Supabase SQL.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al eliminar', 'error');
    }
  }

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
          empresa_id: Number(vacanteForm.empresa_id || empresas[0]?.id),
          salario_mensual: Number(vacanteForm.salario_mensual),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error al guardar vacante');
      onNotify(editingVacante ? 'Vacante actualizada en Supabase.' : 'Vacante publicada en Supabase.');
      setEditingVacante(null);
      setVacanteForm({
        empresa_id: '',
        titulo: '',
        descripcion: '',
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

  async function handleDeleteVacante(vac: Vacante) {
    if (!window.confirm(`¿Eliminar la vacante "${vac.titulo}"?`)) return;
    try {
      const res = await fetch(`/api/vacantes/${vac.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify('Vacante eliminada de Supabase SQL.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  async function handleSaveCandidato(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingCandidato ? `/api/candidatos/${editingCandidato.id}` : '/api/candidatos';
      const method = editingCandidato ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...candidatoForm,
          anios_experiencia: Number(candidatoForm.anios_experiencia),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error al guardar candidato');
      onNotify(editingCandidato ? 'Candidato actualizado en Supabase.' : 'Candidato registrado en Supabase.');
      setEditingCandidato(null);
      setCandidatoForm({
        nombre_completo: '',
        correo: '',
        telefono: '',
        colonia_zona: 'Pronaf',
        especialidad: '',
        nivel_ingles: 'Intermedio (B1)',
        anios_experiencia: '1',
      });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCandidato(cand: Candidato) {
    if (!window.confirm(`¿Eliminar a "${cand.nombre_completo}" de Supabase?`)) return;
    try {
      const res = await fetch(`/api/candidatos/${cand.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify('Candidato eliminado.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  async function handleCreatePostulacion(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/postulaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vacante_id: Number(postulacionForm.vacante_id || vacantes[0]?.id),
          candidato_id: Number(postulacionForm.candidato_id || candidatos[0]?.id),
          estado: postulacionForm.estado,
          mensaje_presentacion: postulacionForm.mensaje_presentacion,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error al registrar postulación');
      onNotify('Postulación registrada en Supabase SQL.');
      setPostulacionForm({ vacante_id: '', candidato_id: '', estado: 'Recibida', mensaje_presentacion: '' });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdatePostulacionEstado(id: number, nuevoEstado: Postulacion['estado']) {
    try {
      const res = await fetch(`/api/postulaciones/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify(`Estatus actualizado a "${nuevoEstado}" en Supabase.`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al actualizar estatus', 'error');
    }
  }

  async function handleDeletePostulacion(id: number) {
    if (!window.confirm('¿Eliminar esta postulación de Supabase?')) return;
    try {
      const res = await fetch(`/api/postulaciones/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify('Postulación eliminada.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  const tabs: { id: SqlSubTab; label: string; count: number; icon: React.ReactNode }[] = [
    { id: 'vacantes', label: 'Vacantes', count: vacantes.length, icon: <Briefcase className="h-4 w-4" /> },
    { id: 'empresas', label: 'Empresas JRZ', count: empresas.length, icon: <Building2 className="h-4 w-4" /> },
    { id: 'candidatos', label: 'Candidatos', count: candidatos.length, icon: <Users className="h-4 w-4" /> },
    { id: 'postulaciones', label: 'Postulaciones', count: postulaciones.length, icon: <ClipboardCheck className="h-4 w-4" /> },
  ];

  const inputCls =
    'mt-1 w-full rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1A221E] focus:border-[#164232] focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6E1D8] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                subTab === t.id
                  ? 'bg-[#164232] text-[#FAF8F5]'
                  : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57] hover:text-[#1A221E]'
              }`}
            >
              {t.icon}
              {t.label}
              <span
                className={`rounded px-1.5 py-0.5 text-xs ${
                  subTab === t.id ? 'bg-white/15 text-white' : 'bg-[#ECE7DD] text-[#333D38]'
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge source="supabase" detail="Tablas Relacionales" />
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#7A847E]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar registros..."
              className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] py-1.5 pl-8 pr-3 text-sm text-[#1A221E] placeholder:text-[#8B948E] focus:border-[#164232] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* SUBTAB: VACANTES */}
      {subTab === 'vacantes' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSaveVacante}
            className="space-y-3 self-start rounded-lg border border-[#E6E1D8] bg-white p-5 lg:col-span-1"
          >
            <div className="flex items-center justify-between border-b border-[#ECE7DD] pb-2.5">
              <h3 className="font-editorial font-bold text-[#1A221E]">
                {editingVacante ? `Editar Vacante #${editingVacante.id}` : 'Publicar Vacante'}
              </h3>
              {editingVacante && (
                <button
                  type="button"
                  onClick={() => setEditingVacante(null)}
                  className="text-[#646F69] hover:text-[#1A221E]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <label className="block text-xs font-medium text-[#525D57]">
              Empresa (FK Supabase)
              <select
                required
                value={vacanteForm.empresa_id || empresas[0]?.id || ''}
                onChange={(e) => setVacanteForm({ ...vacanteForm, empresa_id: e.target.value })}
                className={inputCls}
              >
                {empresas.length === 0 && <option value="">Registra primero una empresa</option>}
                {empresas.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nombre} ({emp.parque_industrial})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Título del Puesto
              <input
                required
                value={vacanteForm.titulo}
                onChange={(e) => setVacanteForm({ ...vacanteForm, titulo: e.target.value })}
                placeholder="Ej. Ingeniero de Calidad SMT"
                className={inputCls}
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                Modalidad
                <select
                  value={vacanteForm.modalidad}
                  onChange={(e) =>
                    setVacanteForm({ ...vacanteForm, modalidad: e.target.value as Vacante['modalidad'] })
                  }
                  className={inputCls}
                >
                  <option value="Presencial">Presencial</option>
                  <option value="Híbrido">Híbrido</option>
                  <option value="Remoto">Remoto</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-[#525D57]">
                Salario Mensual (MXN)
                <input
                  required
                  type="number"
                  min={1000}
                  step="100"
                  value={vacanteForm.salario_mensual}
                  onChange={(e) => setVacanteForm({ ...vacanteForm, salario_mensual: e.target.value })}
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
              Descripción y Requisitos
              <textarea
                required
                rows={3}
                value={vacanteForm.descripcion}
                onChange={(e) => setVacanteForm({ ...vacanteForm, descripcion: e.target.value })}
                placeholder="Responsabilidades, prestaciones, turnos..."
                className={inputCls}
              />
            </label>

            <button
              type="submit"
              disabled={saving || empresas.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#164232] px-4 py-2.5 text-sm font-semibold text-[#FAF8F5] transition hover:bg-[#113326] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Guardando...' : editingVacante ? 'Actualizar Vacante' : 'Guardar en Supabase'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {vacantes
              .filter(
                (v) =>
                  !query ||
                  v.titulo.toLowerCase().includes(query) ||
                  v.empresas?.nombre.toLowerCase().includes(query) ||
                  v.descripcion.toLowerCase().includes(query)
              )
              .map((v) => (
                <article
                  key={v.id}
                  className="rounded-lg border border-[#E6E1D8] bg-white p-4 transition hover:border-[#164232]/50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-[#7A847E]">SQL #{v.id}</span>
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-medium ${
                            v.estado === 'Abierta'
                              ? 'bg-[#ECF3EF] text-[#164232]'
                              : v.estado === 'En proceso'
                                ? 'bg-[#FAF4E6] text-[#7A5918]'
                                : 'bg-[#ECE7DD] text-[#525D57]'
                          }`}
                        >
                          {v.estado}
                        </span>
                        <span className="rounded bg-[#FAF8F5] px-2 py-0.5 text-xs text-[#525D57] ring-1 ring-[#E6E1D8]">
                          {v.modalidad}
                        </span>
                      </div>
                      <h4 className="font-editorial mt-1.5 text-base font-bold text-[#1A221E]">
                        {v.titulo}
                      </h4>
                      <p className="text-xs font-medium text-[#164232]">
                        {v.empresas?.nombre ?? `Empresa #${v.empresa_id}`} ·{' '}
                        {v.empresas?.parque_industrial ?? ''}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="font-mono text-base font-bold text-[#1A221E]">
                        ${Number(v.salario_mensual).toLocaleString('es-MX')} MXN
                      </div>
                      <div className="text-xs text-[#5E6862]">{v.tipo_contrato}</div>
                    </div>
                  </div>

                  <p className="mt-2.5 text-sm text-[#333D38]">{v.descripcion}</p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE7DD] pt-3">
                    <SourceBadge source="supabase" detail="tabla: vacantes" />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVacante(v);
                          setVacanteForm({
                            empresa_id: String(v.empresa_id),
                            titulo: v.titulo,
                            descripcion: v.descripcion,
                            modalidad: v.modalidad,
                            tipo_contrato: v.tipo_contrato,
                            salario_mensual: String(v.salario_mensual),
                            estado: v.estado,
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#D8D2C7] px-2.5 py-1 text-xs text-[#333D38] hover:border-[#164232] hover:text-[#164232]"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVacante(v)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E6C2C4] px-2.5 py-1 text-xs text-[#8F1D21] hover:bg-[#FBF0F0]"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Eliminar
                      </button>
                    </div>
                  </div>
                </article>
              ))}
          </div>
        </div>
      )}

      {/* SUBTAB: EMPRESAS */}
      {subTab === 'empresas' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSaveEmpresa}
            className="space-y-3 self-start rounded-lg border border-[#E6E1D8] bg-white p-5"
          >
            <div className="flex items-center justify-between border-b border-[#ECE7DD] pb-2.5">
              <h3 className="font-editorial font-bold text-[#1A221E]">
                {editingEmpresa ? `Editar Empresa #${editingEmpresa.id}` : 'Registrar Empresa JRZ'}
              </h3>
              {editingEmpresa && (
                <button
                  type="button"
                  onClick={() => setEditingEmpresa(null)}
                  className="text-[#646F69] hover:text-[#1A221E]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <label className="block text-xs font-medium text-[#525D57]">
              Nombre / Razón Social
              <input
                required
                value={empresaForm.nombre}
                onChange={(e) => setEmpresaForm({ ...empresaForm, nombre: e.target.value })}
                placeholder="Ej. Juárez Tech & Robotics"
                className={inputCls}
              />
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Sector
              <select
                value={empresaForm.sector}
                onChange={(e) => setEmpresaForm({ ...empresaForm, sector: e.target.value })}
                className={inputCls}
              >
                <option>Manufactura / Maquiladora</option>
                <option>Software y TI</option>
                <option>Logística y Aduanas</option>
                <option>Salud y Biotecnología</option>
                <option>Comercio y Servicios</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Parque Industrial o Zona (Cd. Juárez)
              <input
                required
                value={empresaForm.parque_industrial}
                onChange={(e) =>
                  setEmpresaForm({ ...empresaForm, parque_industrial: e.target.value })
                }
                placeholder="Ej. Parque Industrial Intermex"
                className={inputCls}
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                RFC
                <input
                  value={empresaForm.rfc}
                  onChange={(e) => setEmpresaForm({ ...empresaForm, rfc: e.target.value })}
                  placeholder="JTR260101AB1"
                  maxLength={13}
                  className={inputCls}
                />
              </label>
              <label className="block text-xs font-medium text-[#525D57]">
                Teléfono
                <input
                  required
                  value={empresaForm.telefono}
                  onChange={(e) => setEmpresaForm({ ...empresaForm, telefono: e.target.value })}
                  placeholder="656-123-4567"
                  className={inputCls}
                />
              </label>
            </div>

            <label className="block text-xs font-medium text-[#525D57]">
              Correo de Reclutamiento
              <input
                required
                type="email"
                value={empresaForm.correo_contacto}
                onChange={(e) =>
                  setEmpresaForm({ ...empresaForm, correo_contacto: e.target.value })
                }
                placeholder="rh@empresa.mx"
                className={inputCls}
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#164232] px-4 py-2.5 text-sm font-semibold text-[#FAF8F5] transition hover:bg-[#113326] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Guardando...' : editingEmpresa ? 'Actualizar Empresa' : 'Guardar en Supabase'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {empresas
              .filter(
                (emp) =>
                  !query ||
                  emp.nombre.toLowerCase().includes(query) ||
                  emp.parque_industrial.toLowerCase().includes(query) ||
                  emp.sector.toLowerCase().includes(query)
              )
              .map((emp) => (
                <div
                  key={emp.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6E1D8] bg-white p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#7A847E]">SQL #{emp.id}</span>
                      <span className="rounded bg-[#ECF3EF] px-2 py-0.5 text-xs font-medium text-[#164232]">
                        {emp.sector}
                      </span>
                    </div>
                    <h4 className="font-editorial mt-1 text-base font-bold text-[#1A221E]">
                      {emp.nombre}
                    </h4>
                    <p className="text-xs text-[#5E6862]">
                      {emp.parque_industrial} · {emp.correo_contacto} · {emp.telefono}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEmpresa(emp);
                        setEmpresaForm({
                          nombre: emp.nombre,
                          sector: emp.sector,
                          parque_industrial: emp.parque_industrial,
                          rfc: emp.rfc || '',
                          correo_contacto: emp.correo_contacto,
                          telefono: emp.telefono,
                          verificada: emp.verificada,
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[#D8D2C7] px-2.5 py-1 text-xs text-[#333D38] hover:border-[#164232]"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEmpresa(emp)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E6C2C4] px-2.5 py-1 text-xs text-[#8F1D21] hover:bg-[#FBF0F0]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Eliminar
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* SUBTAB: CANDIDATOS */}
      {subTab === 'candidatos' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSaveCandidato}
            className="space-y-3 self-start rounded-lg border border-[#E6E1D8] bg-white p-5"
          >
            <div className="flex items-center justify-between border-b border-[#ECE7DD] pb-2.5">
              <h3 className="font-editorial font-bold text-[#1A221E]">
                {editingCandidato ? `Editar Candidato #${editingCandidato.id}` : 'Registrar Candidato'}
              </h3>
              {editingCandidato && (
                <button
                  type="button"
                  onClick={() => setEditingCandidato(null)}
                  className="text-[#646F69] hover:text-[#1A221E]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <label className="block text-xs font-medium text-[#525D57]">
              Nombre Completo
              <input
                required
                value={candidatoForm.nombre_completo}
                onChange={(e) =>
                  setCandidatoForm({ ...candidatoForm, nombre_completo: e.target.value })
                }
                placeholder="Ej. Andrea López García"
                className={inputCls}
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                Correo
                <input
                  required
                  type="email"
                  value={candidatoForm.correo}
                  onChange={(e) => setCandidatoForm({ ...candidatoForm, correo: e.target.value })}
                  placeholder="andrea@correo.com"
                  className={inputCls}
                />
              </label>
              <label className="block text-xs font-medium text-[#525D57]">
                Teléfono
                <input
                  required
                  value={candidatoForm.telefono}
                  onChange={(e) => setCandidatoForm({ ...candidatoForm, telefono: e.target.value })}
                  placeholder="656-000-1122"
                  className={inputCls}
                />
              </label>
            </div>

            <label className="block text-xs font-medium text-[#525D57]">
              Colonia / Zona en Cd. Juárez
              <input
                required
                value={candidatoForm.colonia_zona}
                onChange={(e) =>
                  setCandidatoForm({ ...candidatoForm, colonia_zona: e.target.value })
                }
                placeholder="Ej. Las Torres, Pronaf, Zaragoza"
                className={inputCls}
              />
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Especialidad / Área
              <input
                required
                value={candidatoForm.especialidad}
                onChange={(e) =>
                  setCandidatoForm({ ...candidatoForm, especialidad: e.target.value })
                }
                placeholder="Ej. Ingeniero de Manufactura"
                className={inputCls}
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-[#525D57]">
                Nivel de Inglés
                <select
                  value={candidatoForm.nivel_ingles}
                  onChange={(e) =>
                    setCandidatoForm({ ...candidatoForm, nivel_ingles: e.target.value })
                  }
                  className={inputCls}
                >
                  <option>Básico (A2)</option>
                  <option>Intermedio (B1)</option>
                  <option>Avanzado (B2)</option>
                  <option>Avanzado (C1)</option>
                </select>
              </label>
              <label className="block text-xs font-medium text-[#525D57]">
                Años Exp.
                <input
                  required
                  type="number"
                  min={0}
                  value={candidatoForm.anios_experiencia}
                  onChange={(e) =>
                    setCandidatoForm({ ...candidatoForm, anios_experiencia: e.target.value })
                  }
                  className={inputCls}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#164232] px-4 py-2.5 text-sm font-semibold text-[#FAF8F5] transition hover:bg-[#113326] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Guardando...' : editingCandidato ? 'Actualizar Candidato' : 'Guardar en Supabase'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {candidatos
              .filter(
                (c) =>
                  !query ||
                  c.nombre_completo.toLowerCase().includes(query) ||
                  c.especialidad.toLowerCase().includes(query) ||
                  c.colonia_zona.toLowerCase().includes(query)
              )
              .map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6E1D8] bg-white p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#7A847E]">SQL #{c.id}</span>
                      <span className="rounded bg-[#FAF8F5] px-2 py-0.5 text-xs text-[#525D57] ring-1 ring-[#E6E1D8]">
                        Zona: {c.colonia_zona}
                      </span>
                      <span className="rounded bg-[#ECF3EF] px-2 py-0.5 text-xs font-medium text-[#164232]">
                        Inglés {c.nivel_ingles}
                      </span>
                    </div>
                    <h4 className="font-editorial mt-1 text-base font-bold text-[#1A221E]">
                      {c.nombre_completo}
                    </h4>
                    <p className="text-xs text-[#5E6862]">
                      {c.especialidad} · {c.anios_experiencia} años exp. · {c.correo} · {c.telefono}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCandidato(c);
                        setCandidatoForm({
                          nombre_completo: c.nombre_completo,
                          correo: c.correo,
                          telefono: c.telefono,
                          colonia_zona: c.colonia_zona,
                          especialidad: c.especialidad,
                          nivel_ingles: c.nivel_ingles,
                          anios_experiencia: String(c.anios_experiencia),
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[#D8D2C7] px-2.5 py-1 text-xs text-[#333D38] hover:border-[#164232]"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCandidato(c)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E6C2C4] px-2.5 py-1 text-xs text-[#8F1D21] hover:bg-[#FBF0F0]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Eliminar
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* SUBTAB: POSTULACIONES */}
      {subTab === 'postulaciones' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreatePostulacion}
            className="space-y-3 self-start rounded-lg border border-[#E6E1D8] bg-white p-5"
          >
            <h3 className="font-editorial border-b border-[#ECE7DD] pb-2.5 font-bold text-[#1A221E]">
              Nueva Postulación (Relación N:M)
            </h3>

            <label className="block text-xs font-medium text-[#525D57]">
              Vacante (FK vacante_id)
              <select
                required
                value={postulacionForm.vacante_id || vacantes[0]?.id || ''}
                onChange={(e) =>
                  setPostulacionForm({ ...postulacionForm, vacante_id: e.target.value })
                }
                className={inputCls}
              >
                {vacantes.map((v) => (
                  <option key={v.id} value={v.id}>
                    #{v.id} {v.titulo} — {v.empresas?.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Candidato (FK candidato_id)
              <select
                required
                value={postulacionForm.candidato_id || candidatos[0]?.id || ''}
                onChange={(e) =>
                  setPostulacionForm({ ...postulacionForm, candidato_id: e.target.value })
                }
                className={inputCls}
              >
                {candidatos.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} {c.nombre_completo} ({c.especialidad})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Mensaje de Presentación
              <textarea
                rows={3}
                value={postulacionForm.mensaje_presentacion}
                onChange={(e) =>
                  setPostulacionForm({ ...postulacionForm, mensaje_presentacion: e.target.value })
                }
                placeholder="Experiencia relevante para el puesto..."
                className={inputCls}
              />
            </label>

            <button
              type="submit"
              disabled={saving || vacantes.length === 0 || candidatos.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#164232] px-4 py-2.5 text-sm font-semibold text-[#FAF8F5] transition hover:bg-[#113326] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Registrar Postulación en SQL
            </button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {postulaciones
              .filter(
                (p) =>
                  !query ||
                  p.candidatos?.nombre_completo.toLowerCase().includes(query) ||
                  p.vacantes?.titulo.toLowerCase().includes(query) ||
                  p.estado.toLowerCase().includes(query)
              )
              .map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-[#E6E1D8] bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs text-[#7A847E]">
                        Postulación SQL #{p.id}
                      </span>
                      <h4 className="font-editorial text-base font-bold text-[#1A221E]">
                        {p.candidatos?.nombre_completo ?? `Candidato #${p.candidato_id}`}
                      </h4>
                      <p className="text-xs font-medium text-[#164232]">
                        Aplica a: {p.vacantes?.titulo ?? `Vacante #${p.vacante_id}`} (
                        {p.vacantes?.empresas?.nombre})
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Estado de postulación ${p.id}`}
                        value={p.estado}
                        onChange={(e) =>
                          handleUpdatePostulacionEstado(
                            p.id,
                            e.target.value as Postulacion['estado']
                          )
                        }
                        className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#1A221E]"
                      >
                        <option value="Recibida">Recibida</option>
                        <option value="En revisión">En revisión</option>
                        <option value="Entrevista">Entrevista</option>
                        <option value="Contratado">Contratado</option>
                        <option value="Rechazada">Rechazada</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDeletePostulacion(p.id)}
                        className="rounded-md border border-[#E6C2C4] p-1.5 text-[#8F1D21] hover:bg-[#FBF0F0]"
                        title="Eliminar postulación"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {p.mensaje_presentacion && (
                    <p className="mt-2 text-xs text-[#525D57]">{p.mensaje_presentacion}</p>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
