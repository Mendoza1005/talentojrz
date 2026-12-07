'use client';

import { useState } from 'react';
import { ShieldAlert, Trash2, UserCheck, UserX } from 'lucide-react';
import type { UsuarioCuenta } from '@/lib/types';
import { SourceBadge } from './SourceBadge';

interface AdminUsersPanelProps {
  usuarios: UsuarioCuenta[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminUsersPanel({ usuarios, onRefresh, onNotify }: AdminUsersPanelProps) {
  const [busyId, setBusyId] = useState<number | null>(null);

  async function handleToggleActivo(u: UsuarioCuenta) {
    setBusyId(u.id);
    try {
      const res = await fetch('/api/admin/usuarios', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: u.id, activo: !u.activo }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify(
        u.activo ? `Cuenta ${u.correo} suspendida.` : `Cuenta ${u.correo} reactivada.`
      );
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(u: UsuarioCuenta) {
    if (!window.confirm(`¿Eliminar la cuenta de acceso ${u.correo}?`)) return;
    setBusyId(u.id);
    try {
      const res = await fetch(`/api/admin/usuarios?id=${u.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify(`Usuario ${u.correo} eliminado.`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4 rounded-lg border border-[#E6E1D8] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE7DD] pb-3.5">
        <div>
          <h3 className="font-editorial text-lg font-bold text-[#1A221E]">
            Administración de Cuentas y Usuarios
          </h3>
          <p className="text-xs text-[#5E6862]">
            Control de acceso por rol (<code className="text-[#164232]">empresa</code> y{' '}
            <code className="text-[#8F1D21]">candidato</code>) registrados en Supabase.
          </p>
        </div>
        <SourceBadge source="supabase" detail="tabla: usuarios" />
      </div>

      {usuarios.length === 0 ? (
        <div className="flex items-center gap-2 rounded-md border border-dashed border-[#D8D2C7] bg-[#FAF8F5] p-4 text-xs text-[#5E6862]">
          <ShieldAlert className="h-4 w-4 text-[#8D6921]" />
          <span>
            Aún no hay cuentas registradas (o asegúrate de haber ejecutado{' '}
            <code>database/supabase_migration_v2.sql</code> en Supabase).
          </span>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6E1D8] text-[11px] uppercase tracking-wider text-[#646F69]">
                <th className="py-2.5 pr-4">ID</th>
                <th className="py-2.5 pr-4">Usuario</th>
                <th className="py-2.5 pr-4">Correo</th>
                <th className="py-2.5 pr-4">Rol</th>
                <th className="py-2.5 pr-4">Vínculo SQL</th>
                <th className="py-2.5 pr-4">Estado</th>
                <th className="py-2.5">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE7DD] text-xs">
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-mono text-[#7A847E]">#{u.id}</td>
                  <td className="py-3 pr-4 font-semibold text-[#1A221E]">{u.nombre_mostrar}</td>
                  <td className="py-3 pr-4 text-[#525D57]">{u.correo}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded px-2 py-0.5 font-medium ${
                        u.rol === 'empresa'
                          ? 'bg-[#ECF3EF] text-[#164232]'
                          : 'bg-[#FBF0F0] text-[#8F1D21]'
                      }`}
                    >
                      {u.rol}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-mono text-[#5E6862]">
                    {u.empresa_id ? `empresa_id=${u.empresa_id}` : `candidato_id=${u.candidato_id}`}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded px-2 py-0.5 font-medium ${
                        u.activo
                          ? 'bg-[#ECF3EF] text-[#164232]'
                          : 'bg-[#ECE7DD] text-[#646F69]'
                      }`}
                    >
                      {u.activo ? 'Activo' : 'Suspendido'}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => handleToggleActivo(u)}
                        className="inline-flex items-center gap-1 rounded border border-[#D8D2C7] px-2 py-1 text-xs text-[#333D38] hover:border-[#164232]"
                      >
                        {u.activo ? (
                          <>
                            <UserX className="h-3.5 w-3.5" /> Suspender
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" /> Activar
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => handleDelete(u)}
                        className="inline-flex items-center gap-1 rounded border border-[#E6C2C4] px-2 py-1 text-xs text-[#8F1D21] hover:bg-[#FBF0F0]"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
