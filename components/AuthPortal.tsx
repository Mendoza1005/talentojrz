'use client';

import { useState } from 'react';
import { Building2, KeyRound, MapPin, Snowflake, UserPlus } from 'lucide-react';
import type { SessionUser } from '@/lib/types';
import { JUAREZ_ZONAS_PRESETS, JuarezMap } from './JuarezMap';
import { SourceBadge } from './SourceBadge';
import { TalentoJrzLogo } from './TalentoJrzLogo';

interface AuthPortalProps {
  onSuccess: (user: SessionUser) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type AuthMode = 'login' | 'register_empresa' | 'register_candidato';

export function AuthPortal({ onSuccess, onNotify }: AuthPortalProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [submitting, setSubmitting] = useState(false);

  const [loginForm, setLoginForm] = useState({ correo: '', password: '' });

  const [empresaForm, setEmpresaForm] = useState({
    nombre: '',
    sector: 'Manufactura / Maquiladora',
    parque_industrial: 'Parque Ind. Antonio J. Bermúdez',
    direccion: '',
    descripcion_empresa: '',
    latitud: 31.7165,
    longitud: -106.3914,
    rfc: '',
    telefono: '',
    correo: '',
    password: '',
  });

  const [candidatoForm, setCandidatoForm] = useState({
    nombre_completo: '',
    correo: '',
    password: '',
    telefono: '',
    colonia_zona: 'Las Torres',
    especialidad: '',
    nivel_ingles: 'Intermedio (B1)',
    anios_experiencia: '1',
    resumen_profesional: '',
    habilidades: '',
    disponibilidad_turnos: 'Matutino, Híbrido',
  });

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'No se pudo iniciar sesión');
      onNotify(`Bienvenido, ${json.user.nombre_mostrar}.`);
      await onSuccess(json.user);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error de autenticación', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterEmpresa(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tipo: 'empresa', ...empresaForm }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error al registrar empresa');
      onNotify(`Cuenta empresarial "${json.user.nombre_mostrar}" creada.`);
      await onSuccess(json.user);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterCandidato(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: 'candidato',
          ...candidatoForm,
          anios_experiencia: Number(candidatoForm.anios_experiencia),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error al registrar candidato');
      onNotify(`Cuenta de candidato creada para ${json.user.nombre_mostrar}.`);
      await onSuccess(json.user);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    'mt-1 w-full rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1A221E] focus:border-[#164232] focus:outline-none';

  return (
    <div className="mx-auto max-w-5xl py-4">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Columna izquierda: Presentación editorial */}
        <aside className="flex flex-col justify-between rounded-lg border border-[#E6E1D8] bg-white p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <TalentoJrzLogo className="h-12 w-12" />
              <div>
                <h2 className="font-editorial text-2xl font-bold text-[#164232]">
                  Talento<span className="font-sans tracking-widest text-[#9B2226]">JRZ</span>
                </h2>
                <p className="text-xs text-[#5E6862]">Ciudad Juárez, Chihuahua · Invierno 2026</p>
              </div>
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#DFCCA3] bg-[#FAF4E6] px-2.5 py-0.5 text-[11px] font-medium text-[#7A5918]">
              <Snowflake className="h-3 w-3" /> Plataforma Híbrida Cloud
            </div>

            <h3 className="font-editorial mt-4 text-xl font-bold leading-snug text-[#1A221E]">
              Conecta empresas fronterizas con el talento local de Ciudad Juárez.
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#525D57]">
              Explora vacantes geolocalizadas en parques industriales, publica tu currículum dinámico, chatea directamente con reclutadores y participa en el foro laboral comunitario.
            </p>

            <div className="mt-5 space-y-2.5 border-t border-[#ECE7DD] pt-4 text-xs text-[#525D57]">
              <div className="flex items-center justify-between">
                <span>Cuentas, vacantes y mapa SQL</span>
                <SourceBadge source="supabase" />
              </div>
              <div className="flex items-center justify-between">
                <span>Foro, currículum y mensajes NoSQL</span>
                <SourceBadge source="mongodb" />
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-md border border-[#ECE7DD] bg-[#FAF8F5] p-3.5 text-xs text-[#525D57]">
            <strong className="text-[#164232]">Acceso por Roles:</strong>
            <ul className="mt-1 space-y-1">
              <li>• <strong>Candidato:</strong> Mapa interactivo, vacantes, CV, foro y mensajes.</li>
              <li>• <strong>Empresa:</strong> Publicar vacantes con ubicación, ver CVs y mensajería.</li>
              <li>• <strong>Admin:</strong> Control total SQL/NoSQL y administración de usuarios.</li>
            </ul>
          </div>
        </aside>

        {/* Columna derecha: Formulario de Acceso / Registro */}
        <section className="rounded-lg border border-[#E6E1D8] bg-white p-6 lg:col-span-7">
          {mode !== 'login' && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE7DD] pb-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setMode('register_candidato')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
                    mode === 'register_candidato'
                      ? 'bg-[#9B2226] text-white'
                      : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57] hover:text-[#1A221E]'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" /> Soy Candidato
                </button>
                <button
                  type="button"
                  onClick={() => setMode('register_empresa')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
                    mode === 'register_empresa'
                      ? 'bg-[#164232] text-white'
                      : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57] hover:text-[#1A221E]'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" /> Soy Empresa
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
              >
                ← Volver a Iniciar Sesión
              </button>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="border-b border-[#ECE7DD] pb-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#164232]">
                  <KeyRound className="h-3.5 w-3.5" /> Iniciar Sesión
                </div>
                <h3 className="font-editorial mt-1 text-xl font-bold text-[#1A221E]">
                  Acceder a TalentoJRZ
                </h3>
                <p className="text-xs text-[#5E6862]">
                  Ingresa con tu cuenta de candidato, empresa o administrador.
                </p>
              </div>

              <label className="block text-xs font-medium text-[#525D57]">
                Correo electrónico
                <input
                  required
                  type="email"
                  value={loginForm.correo}
                  onChange={(e) => setLoginForm({ ...loginForm, correo: e.target.value })}
                  placeholder="correo@ejemplo.com"
                  className={inputCls}
                />
              </label>

              <label className="block text-xs font-medium text-[#525D57]">
                Contraseña
                <input
                  required
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="••••••••"
                  className={inputCls}
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-[#164232] py-2.5 text-sm font-semibold text-white transition hover:bg-[#113326] disabled:opacity-50"
              >
                {submitting ? 'Verificando...' : 'Entrar al Sistema'}
              </button>

              <div className="border-t border-[#ECE7DD] pt-4 text-center text-xs text-[#525D57]">
                ¿Aún no tienes una cuenta?{' '}
                <button
                  type="button"
                  onClick={() => setMode('register_candidato')}
                  className="font-semibold text-blue-600 transition hover:text-blue-700 hover:underline"
                >
                  Crear cuenta
                </button>
              </div>
            </form>
          )}

          {mode === 'register_candidato' && (
            <form onSubmit={handleRegisterCandidato} className="mt-5 space-y-3">
              <div>
                <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
                  Crear Cuenta de Candidato
                </h3>
                <p className="text-xs text-[#5E6862]">
                  Tu cuenta SQL y tu currículum NoSQL se crearán automáticamente.
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="block text-xs font-medium text-[#525D57]">
                  Nombre completo *
                  <input
                    required
                    value={candidatoForm.nombre_completo}
                    onChange={(e) =>
                      setCandidatoForm({ ...candidatoForm, nombre_completo: e.target.value })
                    }
                    placeholder="Ej. Sofía Ramírez"
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-medium text-[#525D57]">
                  Correo electrónico *
                  <input
                    required
                    type="email"
                    value={candidatoForm.correo}
                    onChange={(e) =>
                      setCandidatoForm({ ...candidatoForm, correo: e.target.value })
                    }
                    placeholder="sofia@correo.com"
                    className={inputCls}
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <label className="block text-xs font-medium text-[#525D57]">
                  Contraseña (mín. 6) *
                  <input
                    required
                    minLength={6}
                    type="password"
                    value={candidatoForm.password}
                    onChange={(e) =>
                      setCandidatoForm({ ...candidatoForm, password: e.target.value })
                    }
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-medium text-[#525D57]">
                  Teléfono *
                  <input
                    required
                    value={candidatoForm.telefono}
                    onChange={(e) =>
                      setCandidatoForm({ ...candidatoForm, telefono: e.target.value })
                    }
                    placeholder="656-123-4567"
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-medium text-[#525D57]">
                  Zona en Cd. Juárez *
                  <input
                    required
                    value={candidatoForm.colonia_zona}
                    onChange={(e) =>
                      setCandidatoForm({ ...candidatoForm, colonia_zona: e.target.value })
                    }
                    placeholder="Las Torres, Pronaf..."
                    className={inputCls}
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <label className="block text-xs font-medium text-[#525D57]">
                  Especialidad *
                  <input
                    required
                    value={candidatoForm.especialidad}
                    onChange={(e) =>
                      setCandidatoForm({ ...candidatoForm, especialidad: e.target.value })
                    }
                    placeholder="Ing. Industrial / Dev..."
                    className={inputCls}
                  />
                </label>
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
                  Años exp.
                  <input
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

              <label className="block text-xs font-medium text-[#525D57]">
                Resumen de Currículum (MongoDB)
                <textarea
                  rows={2}
                  value={candidatoForm.resumen_profesional}
                  onChange={(e) =>
                    setCandidatoForm({ ...candidatoForm, resumen_profesional: e.target.value })
                  }
                  placeholder="Describe brevemente tu experiencia para las empresas..."
                  className={inputCls}
                />
              </label>

              <label className="block text-xs font-medium text-[#525D57]">
                Habilidades (separadas por coma)
                <input
                  value={candidatoForm.habilidades}
                  onChange={(e) =>
                    setCandidatoForm({ ...candidatoForm, habilidades: e.target.value })
                  }
                  placeholder="React, SQL, Six Sigma, Excel..."
                  className={inputCls}
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-[#9B2226] py-2.5 text-sm font-semibold text-white transition hover:bg-[#7D1B1E] disabled:opacity-50"
              >
                {submitting ? 'Creando cuenta...' : 'Registrarme como Candidato'}
              </button>
            </form>
          )}

          {mode === 'register_empresa' && (
            <form onSubmit={handleRegisterEmpresa} className="mt-5 space-y-3">
              <div>
                <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
                  Crear Cuenta Empresarial
                </h3>
                <p className="text-xs text-[#5E6862]">
                  Registra tu dirección y ubica tu planta u oficina en el mapa de Ciudad Juárez.
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="block text-xs font-medium text-[#525D57]">
                  Nombre de la Empresa *
                  <input
                    required
                    value={empresaForm.nombre}
                    onChange={(e) => setEmpresaForm({ ...empresaForm, nombre: e.target.value })}
                    placeholder="Ej. NorteTech Manufactura"
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-medium text-[#525D57]">
                  Sector *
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
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="block text-xs font-medium text-[#525D57]">
                  Correo de acceso / RH *
                  <input
                    required
                    type="email"
                    value={empresaForm.correo}
                    onChange={(e) => setEmpresaForm({ ...empresaForm, correo: e.target.value })}
                    placeholder="rh@empresa.mx"
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-medium text-[#525D57]">
                  Contraseña (mín. 6) *
                  <input
                    required
                    minLength={6}
                    type="password"
                    value={empresaForm.password}
                    onChange={(e) => setEmpresaForm({ ...empresaForm, password: e.target.value })}
                    className={inputCls}
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <label className="block text-xs font-medium text-[#525D57]">
                  Teléfono *
                  <input
                    required
                    value={empresaForm.telefono}
                    onChange={(e) => setEmpresaForm({ ...empresaForm, telefono: e.target.value })}
                    placeholder="656-000-0000"
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-medium text-[#525D57]">
                  RFC
                  <input
                    value={empresaForm.rfc}
                    onChange={(e) => setEmpresaForm({ ...empresaForm, rfc: e.target.value })}
                    maxLength={13}
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-medium text-[#525D57]">
                  Zona / Parque Industrial *
                  <select
                    value={empresaForm.parque_industrial}
                    onChange={(e) => {
                      const preset = JUAREZ_ZONAS_PRESETS.find((z) => z.label === e.target.value);
                      setEmpresaForm({
                        ...empresaForm,
                        parque_industrial: e.target.value,
                        latitud: preset?.lat ?? empresaForm.latitud,
                        longitud: preset?.lng ?? empresaForm.longitud,
                      });
                    }}
                    className={inputCls}
                  >
                    {JUAREZ_ZONAS_PRESETS.map((z) => (
                      <option key={z.label} value={z.label}>
                        {z.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-xs font-medium text-[#525D57]">
                Dirección exacta en Ciudad Juárez *
                <input
                  required
                  value={empresaForm.direccion}
                  onChange={(e) => setEmpresaForm({ ...empresaForm, direccion: e.target.value })}
                  placeholder="Ej. Blvd. Tomás Fernández #7850, Parque Bermúdez"
                  className={inputCls}
                />
              </label>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-medium text-[#525D57]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#9B2226]" />
                    Haz clic en el mapa para ajustar la ubicación exacta
                  </span>
                  <span className="font-mono text-[11px] text-[#646F69]">
                    {empresaForm.latitud}, {empresaForm.longitud}
                  </span>
                </div>
                <JuarezMap
                  mode="picker"
                  heightClass="h-44"
                  pickerCoords={{ lat: empresaForm.latitud, lng: empresaForm.longitud }}
                  onPickCoords={(lat, lng) =>
                    setEmpresaForm({ ...empresaForm, latitud: lat, longitud: lng })
                  }
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-[#164232] py-2.5 text-sm font-semibold text-white transition hover:bg-[#113326] disabled:opacity-50"
              >
                {submitting ? 'Creando empresa...' : 'Registrar Empresa'}
              </button>
            </form>
          )}

          {mode !== 'login' && (
            <div className="mt-4 border-t border-[#ECE7DD] pt-3 text-center text-xs text-[#525D57]">
              ¿Ya tienes una cuenta?{' '}
              <button
                type="button"
                onClick={() => setMode('login')}
                className="font-semibold text-blue-600 transition hover:text-blue-700 hover:underline"
              >
                Iniciar sesión
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
