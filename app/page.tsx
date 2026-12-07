'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Database,
  Layers,
  Leaf,
  LogOut,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Users,
  XCircle,
} from 'lucide-react';
import { AdminUsersPanel } from '@/components/AdminUsersPanel';
import { ArchitecturePanel } from '@/components/ArchitecturePanel';
import { AuthPortal } from '@/components/AuthPortal';
import { CandidatePortal } from '@/components/CandidatePortal';
import { CompanyPortal } from '@/components/CompanyPortal';
import { ForumMongoPanel } from '@/components/ForumMongoPanel';
import { HiringSqlPanel } from '@/components/HiringSqlPanel';
import { HybridIntegrationPanel } from '@/components/HybridIntegrationPanel';
import { TalentoJrzLogo } from '@/components/TalentoJrzLogo';
import type {
  AuditoriaEvento,
  Candidato,
  Empresa,
  ForoPublicacion,
  HealthStatus,
  MensajeDirecto,
  PerfilExtendido,
  Postulacion,
  SessionUser,
  UsuarioCuenta,
  Vacante,
} from '@/lib/types';

type AdminTab = 'hybrid' | 'sql' | 'nosql' | 'users' | 'architecture';

export default function HomePage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [myEmpresa, setMyEmpresa] = useState<Empresa | null>(null);
  const [myCandidato, setMyCandidato] = useState<Candidato | null>(null);

  const [adminTab, setAdminTab] = useState<AdminTab>('hybrid');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [vacantes, setVacantes] = useState<Vacante[]>([]);
  const [candidatos, setCandidatos] = useState<Candidato[]>([]);
  const [postulaciones, setPostulaciones] = useState<Postulacion[]>([]);
  const [foro, setForo] = useState<ForoPublicacion[]>([]);
  const [perfiles, setPerfiles] = useState<PerfilExtendido[]>([]);
  const [auditoria, setAuditoria] = useState<AuditoriaEvento[]>([]);
  const [mensajes, setMensajes] = useState<MensajeDirecto[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioCuenta[]>([]);

  const notify = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 5000);
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const sessionRes = await fetch('/api/auth/session');
      const sessionJson = sessionRes.ok ? await sessionRes.json() : { user: null };
      const currentUser: SessionUser | null = sessionJson.user ?? null;

      setSessionUser(currentUser);
      setMyEmpresa(sessionJson.empresa ?? null);
      setMyCandidato(sessionJson.candidato ?? null);
      setAuthChecked(true);

      const healthRes = await fetch('/api/health');
      if (healthRes.ok) setHealth(await healthRes.json());

      if (!currentUser) {
        setLoading(false);
        return;
      }

      const [empRes, vacRes, candRes, postRes, foroRes, perfRes, msgRes] = await Promise.all([
        fetch('/api/empresas'),
        fetch('/api/vacantes'),
        fetch('/api/candidatos'),
        fetch('/api/postulaciones'),
        fetch('/api/foro'),
        fetch('/api/perfiles'),
        fetch('/api/mensajes'),
      ]);

      if (empRes.ok) setEmpresas((await empRes.json()).data ?? []);
      if (vacRes.ok) setVacantes((await vacRes.json()).data ?? []);
      if (candRes.ok) setCandidatos((await candRes.json()).data ?? []);
      if (postRes.ok) setPostulaciones((await postRes.json()).data ?? []);
      if (foroRes.ok) setForo((await foroRes.json()).data ?? []);
      if (perfRes.ok) setPerfiles((await perfRes.json()).data ?? []);
      if (msgRes.ok) setMensajes((await msgRes.json()).data ?? []);

      if (currentUser.rol === 'admin') {
        const [auditRes, usersRes] = await Promise.all([
          fetch('/api/auditoria'),
          fetch('/api/admin/usuarios'),
        ]);
        if (auditRes.ok) setAuditoria((await auditRes.json()).data ?? []);
        if (usersRes.ok) setUsuarios((await usersRes.json()).data ?? []);
      }
    } catch {
      notify('Error de red al consultar las APIs del servidor.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setSessionUser(null);
    setMyEmpresa(null);
    setMyCandidato(null);
    notify('Sesión cerrada correctamente.');
  }

  const adminNavTabs: { id: AdminTab; label: string; tag: string; icon: React.ReactNode }[] = [
    {
      id: 'hybrid',
      label: 'Integración 360°',
      tag: 'SQL + NoSQL',
      icon: <Layers className="h-4 w-4" />,
    },
    {
      id: 'sql',
      label: 'Bolsa de Trabajo',
      tag: 'Supabase',
      icon: <Briefcase className="h-4 w-4" />,
    },
    {
      id: 'nosql',
      label: 'Foro & Portafolios',
      tag: 'MongoDB',
      icon: <MessageSquare className="h-4 w-4" />,
    },
    {
      id: 'users',
      label: 'Usuarios',
      tag: 'Cuentas',
      icon: <Users className="h-4 w-4" />,
    },
    {
      id: 'architecture',
      label: 'Arquitectura & Seguridad',
      tag: 'Nube',
      icon: <ShieldCheck className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1A221E]">
      {/* Cinta festiva minimalista superior (Pino · Champán · Acebo) */}
      <div className="h-1 w-full bg-gradient-to-r from-[#164232] via-[#B08A3E] to-[#9B2226]" />

      {/* Header Editorial */}
      <header className="sticky top-0 z-30 border-b border-[#E6E1D8] bg-[#FAF8F5]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <TalentoJrzLogo className="h-11 w-11 shrink-0" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-editorial text-xl font-bold tracking-tight text-[#164232]">
                  Talento<span className="font-sans font-semibold tracking-widest text-[#9B2226]">JRZ</span>
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#DFCCA3] bg-[#FAF4E6] px-2.5 py-0.5 text-[11px] font-medium text-[#7A5918]">
                  <Snowflake className="h-3 w-3" /> Edición Invierno
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[#525D57]">
                  <MapPin className="h-3 w-3 text-[#164232]" /> Ciudad Juárez, Chih.
                </span>
              </div>
              <p className="text-xs text-[#5E6862]">
                Red de Contratación Industrial &amp; Foro Laboral · Supabase + MongoDB Atlas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                health?.supabase.connected
                  ? 'border-[#BDD3C7] bg-[#ECF3EF] text-[#164232]'
                  : 'border-[#DFCCA3] bg-[#FAF4E6] text-[#7A5918]'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              Supabase:{' '}
              {health?.supabase.connected
                ? `Online (${health.supabase.latencyMs} ms)`
                : 'Verificando'}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                health?.mongodb.connected
                  ? 'border-[#E6C2C4] bg-[#FBF0F0] text-[#8F1D21]'
                  : 'border-[#DFCCA3] bg-[#FAF4E6] text-[#7A5918]'
              }`}
            >
              <Leaf className="h-3.5 w-3.5" />
              MongoDB:{' '}
              {health?.mongodb.connected
                ? `Online (${health.mongodb.latencyMs} ms)`
                : 'Verificando'}
            </span>

            {sessionUser && (
              <>
                <span className="rounded-md border border-[#D8D2C7] bg-white px-2.5 py-1 text-xs font-semibold text-[#1A221E]">
                  {sessionUser.rol.toUpperCase()}: {sessionUser.nombre_mostrar}
                </span>
                <button
                  type="button"
                  onClick={fetchAll}
                  disabled={loading}
                  className="inline-flex items-center gap-1 rounded-md border border-[#D8D2C7] bg-white px-2.5 py-1 text-xs font-medium text-[#1A221E] hover:border-[#164232]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E6C2C4] bg-[#FBF0F0] px-2.5 py-1 text-xs font-medium text-[#8F1D21] hover:bg-[#F5E0E1]"
                >
                  <LogOut className="h-3.5 w-3.5" /> Salir
                </button>
              </>
            )}
          </div>
        </div>

        {/* Navigation tabs solo para Admin */}
        {sessionUser?.rol === 'admin' && (
          <nav
            aria-label="Módulos de administración"
            className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 sm:px-6"
          >
            {adminNavTabs.map((tab) => {
              const active = adminTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAdminTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 pb-3 pt-1 text-sm font-medium transition ${
                    active
                      ? 'border-[#164232] text-[#164232]'
                      : 'border-transparent text-[#646F69] hover:text-[#1A221E]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      active
                        ? 'bg-[#164232] text-[#FAF8F5]'
                        : 'bg-[#ECE7DD] text-[#525D57]'
                    }`}
                  >
                    {tab.tag}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-2.5 rounded-lg border px-4 py-3 text-sm shadow-lg ${
            toast.type === 'error'
              ? 'border-[#E6C2C4] bg-[#FBF0F0] text-[#8F1D21]'
              : 'border-[#BDD3C7] bg-white text-[#164232]'
          }`}
        >
          {toast.type === 'error' ? (
            <XCircle className="h-4 w-4 shrink-0 text-[#9B2226]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#164232]" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {!authChecked ? (
          <div className="py-16 text-center text-sm text-[#5E6862]">
            Verificando sesión...
          </div>
        ) : !sessionUser ? (
          <AuthPortal
            onSuccess={async () => {
              await fetchAll();
            }}
            onNotify={notify}
          />
        ) : sessionUser.rol === 'admin' ? (
          <>
            {adminTab === 'hybrid' && (
              <HybridIntegrationPanel
                empresas={empresas}
                vacantes={vacantes}
                candidatos={candidatos}
                postulaciones={postulaciones}
                foro={foro}
                perfiles={perfiles}
                onRefresh={fetchAll}
                onNotify={notify}
              />
            )}

            {adminTab === 'sql' && (
              <HiringSqlPanel
                empresas={empresas}
                vacantes={vacantes}
                candidatos={candidatos}
                postulaciones={postulaciones}
                onRefresh={fetchAll}
                onNotify={notify}
              />
            )}

            {adminTab === 'nosql' && (
              <ForumMongoPanel
                foro={foro}
                perfiles={perfiles}
                empresas={empresas}
                vacantes={vacantes}
                candidatos={candidatos}
                onRefresh={fetchAll}
                onNotify={notify}
              />
            )}

            {adminTab === 'users' && (
              <AdminUsersPanel usuarios={usuarios} onRefresh={fetchAll} onNotify={notify} />
            )}

            {adminTab === 'architecture' && (
              <ArchitecturePanel
                health={health}
                auditoria={auditoria}
                onRefreshAll={fetchAll}
                onNotify={notify}
              />
            )}
          </>
        ) : sessionUser.rol === 'empresa' && myEmpresa ? (
          <CompanyPortal
            empresa={myEmpresa}
            vacantes={vacantes}
            postulaciones={postulaciones}
            candidatos={candidatos}
            perfiles={perfiles}
            foro={foro}
            mensajes={mensajes}
            onRefresh={fetchAll}
            onNotify={notify}
          />
        ) : sessionUser.rol === 'candidato' && myCandidato ? (
          <CandidatePortal
            candidato={myCandidato}
            perfilExtendido={
              perfiles.find((p) => Number(p.candidato_id_sql) === myCandidato.id) ?? null
            }
            vacantes={vacantes}
            empresas={empresas}
            postulaciones={postulaciones}
            foro={foro}
            mensajes={mensajes}
            onRefresh={fetchAll}
            onNotify={notify}
          />
        ) : (
          <div className="rounded-lg border border-[#E6C2C4] bg-white p-6 text-sm text-[#8F1D21]">
            No se encontró el perfil asociado a esta cuenta. Contacta al administrador.
          </div>
        )}
      </main>

      <footer className="mt-10 border-t border-[#E6E1D8] bg-white/60 py-5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-[#646F69] sm:px-6">
          <span>
            <strong className="font-editorial text-[#164232]">TalentoJRZ</strong> · Temporada Invernal 2026 · Ciudad Juárez, Chihuahua
          </span>
          <span>Integración Cloud: Supabase (PostgreSQL) &amp; MongoDB Atlas (NoSQL)</span>
        </div>
      </footer>
    </div>
  );
}
