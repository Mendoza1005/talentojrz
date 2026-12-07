'use client';

import { useState } from 'react';
import {
  Edit3,
  MessageSquare,
  Plus,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { Candidato, Empresa, ForoPublicacion, PerfilExtendido, Vacante } from '@/lib/types';
import { SourceBadge } from './SourceBadge';

interface ForumMongoPanelProps {
  foro: ForoPublicacion[];
  perfiles: PerfilExtendido[];
  empresas: Empresa[];
  vacantes: Vacante[];
  candidatos: Candidato[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const CATEGORIAS = [
  'Todas',
  'Entrevistas',
  'Salarios y Prestaciones',
  'Transporte y Zonas',
  'Cultura Laboral',
  'Tecnología e Ingeniería',
] as const;

export function ForumMongoPanel({
  foro,
  perfiles,
  empresas,
  vacantes,
  candidatos,
  onRefresh,
  onNotify,
}: ForumMongoPanelProps) {
  const [subTab, setSubTab] = useState<'foro' | 'perfiles'>('foro');
  const [categoriaFilter, setCategoriaFilter] = useState<string>('Todas');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingPost, setEditingPost] = useState<ForoPublicacion | null>(null);
  const [postForm, setPostForm] = useState({
    titulo: '',
    contenido: '',
    categoria: 'Entrevistas' as ForoPublicacion['categoria'],
    autor_nombre: '',
    autor_rol: 'Candidato' as ForoPublicacion['autor_rol'],
    etiquetas: '',
    empresa_id_sql: '',
    vacante_id_sql: '',
  });

  const [commentDrafts, setCommentDrafts] = useState<
    Record<string, { autor: string; texto: string }>
  >({});

  const [perfilForm, setPerfilForm] = useState({
    candidato_id_sql: '',
    resumen_profesional: '',
    habilidades: '',
    disponibilidad_turnos: 'Matutino, Híbrido',
    enlace_portafolio: '',
  });

  async function handleSavePost(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingPost ? `/api/foro/${editingPost._id}` : '/api/foro';
      const method = editingPost ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...postForm,
          empresa_id_sql: postForm.empresa_id_sql ? Number(postForm.empresa_id_sql) : null,
          vacante_id_sql: postForm.vacante_id_sql ? Number(postForm.vacante_id_sql) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error al guardar en MongoDB');

      onNotify(
        editingPost
          ? 'Publicación actualizada en MongoDB Atlas.'
          : 'Nuevo hilo publicado en MongoDB Atlas.'
      );
      setEditingPost(null);
      setPostForm({
        titulo: '',
        contenido: '',
        categoria: 'Entrevistas',
        autor_nombre: '',
        autor_rol: 'Candidato',
        etiquetas: '',
        empresa_id_sql: '',
        vacante_id_sql: '',
      });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleUpvote(id: string) {
    try {
      const res = await fetch(`/api/foro/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upvote' }),
      });
      if (!res.ok) throw new Error('No se pudo registrar voto');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  async function handleAddComment(postId: string, e: React.FormEvent) {
    e.preventDefault();
    const draft = commentDrafts[postId];
    if (!draft?.autor.trim() || !draft?.texto.trim()) {
      onNotify('Escribe tu nombre y comentario.', 'error');
      return;
    }
    try {
      const res = await fetch(`/api/foro/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_comment',
          autor: draft.autor,
          texto: draft.texto,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setCommentDrafts((prev) => ({ ...prev, [postId]: { autor: '', texto: '' } }));
      onNotify('Comentario embebido guardado en MongoDB Atlas.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  async function handleDeleteComment(postId: string, commentId: string) {
    try {
      const res = await fetch(`/api/foro/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_comment', commentId }),
      });
      if (!res.ok) throw new Error('Error al borrar comentario');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  async function handleDeletePost(post: ForoPublicacion) {
    if (!window.confirm(`¿Eliminar el hilo "${post.titulo}" de MongoDB Atlas?`)) return;
    try {
      const res = await fetch(`/api/foro/${post._id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar publicación');
      onNotify('Hilo eliminado de MongoDB Atlas.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  async function handleSavePerfil(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/perfiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...perfilForm,
          candidato_id_sql: Number(perfilForm.candidato_id_sql || candidatos[0]?.id),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onNotify('Portafolio extendido guardado en MongoDB Atlas.');
      setPerfilForm({
        candidato_id_sql: '',
        resumen_profesional: '',
        habilidades: '',
        disponibilidad_turnos: 'Matutino, Híbrido',
        enlace_portafolio: '',
      });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePerfil(id: string) {
    if (!window.confirm('¿Eliminar este perfil extendido de MongoDB Atlas?')) return;
    try {
      const res = await fetch(`/api/perfiles/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar perfil');
      onNotify('Perfil extendido eliminado de MongoDB.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error', 'error');
    }
  }

  const filteredPosts = foro.filter((p) => {
    const matchesCat = categoriaFilter === 'Todas' || p.categoria === categoriaFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.titulo.toLowerCase().includes(q) ||
      p.contenido.toLowerCase().includes(q) ||
      p.etiquetas.some((tag) => tag.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  const candidatosById = new Map(candidatos.map((c) => [c.id, c]));
  const inputCls =
    'mt-1 w-full rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1A221E] focus:border-[#9B2226] focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6E1D8] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('foro')}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition ${
              subTab === 'foro'
                ? 'bg-[#9B2226] text-white'
                : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57] hover:text-[#1A221E]'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            Foro Laboral Cd. Juárez
            <span
              className={`rounded px-1.5 py-0.5 text-xs ${
                subTab === 'foro' ? 'bg-white/20 text-white' : 'bg-[#ECE7DD] text-[#333D38]'
              }`}
            >
              {foro.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('perfiles')}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition ${
              subTab === 'perfiles'
                ? 'bg-[#9B2226] text-white'
                : 'border border-[#E6E1D8] bg-[#FAF8F5] text-[#525D57] hover:text-[#1A221E]'
            }`}
          >
            <UserCheck className="h-4 w-4" />
            Portafolios Dinámicos
            <span
              className={`rounded px-1.5 py-0.5 text-xs ${
                subTab === 'perfiles' ? 'bg-white/20 text-white' : 'bg-[#ECE7DD] text-[#333D38]'
              }`}
            >
              {perfiles.length}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge source="mongodb" detail="Colecciones Documentales" />
          {subTab === 'foro' && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#7A847E]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar en el foro..."
                className="rounded-md border border-[#D8D2C7] bg-[#FAF8F5] py-1.5 pl-8 pr-3 text-sm text-[#1A221E] placeholder:text-[#8B948E] focus:border-[#9B2226] focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {subTab === 'foro' ? (
        <>
          <div className="flex flex-wrap gap-2">
            {CATEGORIAS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaFilter(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  categoriaFilter === cat
                    ? 'border-[#9B2226] bg-[#FBF0F0] text-[#8F1D21]'
                    : 'border-[#E6E1D8] bg-white text-[#525D57] hover:text-[#1A221E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <form
              onSubmit={handleSavePost}
              className="space-y-3 self-start rounded-lg border border-[#E6E1D8] bg-white p-5"
            >
              <div className="flex items-center justify-between border-b border-[#ECE7DD] pb-2.5">
                <h3 className="font-editorial font-bold text-[#1A221E]">
                  {editingPost ? 'Editar Hilo del Foro' : 'Crear Hilo en el Foro'}
                </h3>
                {editingPost && (
                  <button
                    type="button"
                    onClick={() => setEditingPost(null)}
                    className="text-[#646F69] hover:text-[#1A221E]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <label className="block text-xs font-medium text-[#525D57]">
                Título del Hilo
                <input
                  required
                  value={postForm.titulo}
                  onChange={(e) => setPostForm({ ...postForm, titulo: e.target.value })}
                  placeholder="Ej. Dudas sobre transporte hacia Parque Bermúdez"
                  className={inputCls}
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs font-medium text-[#525D57]">
                  Autor
                  <input
                    required
                    value={postForm.autor_nombre}
                    onChange={(e) => setPostForm({ ...postForm, autor_nombre: e.target.value })}
                    placeholder="Tu nombre"
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-medium text-[#525D57]">
                  Rol
                  <select
                    value={postForm.autor_rol}
                    onChange={(e) =>
                      setPostForm({
                        ...postForm,
                        autor_rol: e.target.value as ForoPublicacion['autor_rol'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="Candidato">Candidato</option>
                    <option value="Reclutador">Reclutador</option>
                    <option value="Anónimo">Anónimo</option>
                  </select>
                </label>
              </div>

              <label className="block text-xs font-medium text-[#525D57]">
                Categoría
                <select
                  value={postForm.categoria}
                  onChange={(e) =>
                    setPostForm({
                      ...postForm,
                      categoria: e.target.value as ForoPublicacion['categoria'],
                    })
                  }
                  className={inputCls}
                >
                  {CATEGORIAS.filter((c) => c !== 'Todas').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-[#525D57]">
                Vincular a Empresa de Supabase (Opcional)
                <select
                  value={postForm.empresa_id_sql}
                  onChange={(e) => setPostForm({ ...postForm, empresa_id_sql: e.target.value })}
                  className={inputCls}
                >
                  <option value="">Tema general de Cd. Juárez</option>
                  {empresas.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      #{emp.id} {emp.nombre}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-[#525D57]">
                Vincular a Vacante de Supabase (Opcional)
                <select
                  value={postForm.vacante_id_sql}
                  onChange={(e) => setPostForm({ ...postForm, vacante_id_sql: e.target.value })}
                  className={inputCls}
                >
                  <option value="">Ninguna vacante específica</option>
                  {vacantes.map((v) => (
                    <option key={v.id} value={v.id}>
                      #{v.id} {v.titulo}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-[#525D57]">
                Etiquetas (separadas por coma)
                <input
                  value={postForm.etiquetas}
                  onChange={(e) => setPostForm({ ...postForm, etiquetas: e.target.value })}
                  placeholder="Pronaf, Salarios, Maquiladora"
                  className={inputCls}
                />
              </label>

              <label className="block text-xs font-medium text-[#525D57]">
                Contenido
                <textarea
                  required
                  rows={3}
                  value={postForm.contenido}
                  onChange={(e) => setPostForm({ ...postForm, contenido: e.target.value })}
                  placeholder="Comparte tu pregunta, experiencia o consejo..."
                  className={inputCls}
                />
              </label>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#9B2226] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7D1B1E] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {saving
                  ? 'Publicando...'
                  : editingPost
                    ? 'Actualizar en MongoDB'
                    : 'Publicar en MongoDB'}
              </button>
            </form>

            <div className="space-y-4 lg:col-span-2">
              {filteredPosts.map((post) => {
                const draft = commentDrafts[post._id] ?? { autor: '', texto: '' };
                return (
                  <article
                    key={post._id}
                    className="rounded-lg border border-[#E6E1D8] bg-white p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#FBF0F0] px-2 py-0.5 text-xs font-medium text-[#8F1D21]">
                            {post.categoria}
                          </span>
                          {post.empresa_sql && (
                            <span className="rounded bg-[#FAF4E6] px-2 py-0.5 text-xs text-[#7A5918]">
                              Empresa SQL: {post.empresa_sql.nombre}
                            </span>
                          )}
                          {post.vacante_sql && (
                            <span className="rounded bg-[#ECF3EF] px-2 py-0.5 text-xs text-[#164232]">
                              Vacante: {post.vacante_sql.titulo}
                            </span>
                          )}
                        </div>
                        <h4 className="font-editorial mt-2 text-lg font-bold text-[#1A221E]">
                          {post.titulo}
                        </h4>
                        <p className="text-xs text-[#5E6862]">
                          Por <strong className="text-[#1A221E]">{post.autor_nombre}</strong> (
                          {post.autor_rol}) ·{' '}
                          {new Date(post.created_at).toLocaleDateString('es-MX')} ·{' '}
                          <span className="font-mono text-[11px] text-[#7A847E]">
                            _id: {post._id.slice(-8)}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpvote(post._id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E6C2C4] bg-[#FBF0F0] px-2.5 py-1 text-xs font-medium text-[#8F1D21] hover:bg-[#F5E0E1]"
                        >
                          <ThumbsUp className="h-3.5 w-3.5" /> {post.votos_utiles}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPost(post);
                            setPostForm({
                              titulo: post.titulo,
                              contenido: post.contenido,
                              categoria: post.categoria,
                              autor_nombre: post.autor_nombre,
                              autor_rol: post.autor_rol,
                              etiquetas: post.etiquetas.join(', '),
                              empresa_id_sql: post.empresa_id_sql ? String(post.empresa_id_sql) : '',
                              vacante_id_sql: post.vacante_id_sql ? String(post.vacante_id_sql) : '',
                            });
                          }}
                          className="rounded-md border border-[#D8D2C7] p-1.5 text-[#525D57] hover:border-[#164232]"
                          title="Editar hilo"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post)}
                          className="rounded-md border border-[#E6C2C4] p-1.5 text-[#8F1D21] hover:bg-[#FBF0F0]"
                          title="Eliminar hilo"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-[#333D38]">{post.contenido}</p>

                    {post.etiquetas.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {post.etiquetas.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-[#FAF8F5] px-2 py-0.5 text-xs text-[#525D57] ring-1 ring-[#E6E1D8]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Comentarios embebidos */}
                    <div className="mt-4 space-y-2 border-t border-[#ECE7DD] pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#5E6862]">
                          Comentarios embebidos ({post.comentarios?.length ?? 0})
                        </span>
                        <SourceBadge source="mongodb" detail="foro_publicaciones" />
                      </div>

                      {post.comentarios?.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-start justify-between gap-2 rounded-md border border-[#ECE7DD] bg-[#FAF8F5] px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#8F1D21]">{c.autor}: </span>
                            <span className="text-[#333D38]">{c.texto}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(post._id, c.id)}
                            className="text-[#7A847E] hover:text-[#9B2226]"
                            title="Borrar comentario"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => handleAddComment(post._id, e)}
                        className="flex flex-wrap gap-2 pt-1"
                      >
                        <input
                          value={draft.autor}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post._id]: { ...draft, autor: e.target.value },
                            }))
                          }
                          placeholder="Tu nombre"
                          className="w-36 rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#1A221E]"
                        />
                        <input
                          value={draft.texto}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post._id]: { ...draft, texto: e.target.value },
                            }))
                          }
                          placeholder="Responder en este hilo..."
                          className="min-w-[180px] flex-1 rounded-md border border-[#D8D2C7] bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#1A221E]"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-md border border-[#D8D2C7] bg-white px-3 py-1.5 text-xs font-medium text-[#1A221E] hover:border-[#9B2226] hover:text-[#9B2226]"
                        >
                          <Send className="h-3 w-3" /> Responder
                        </button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        /* SUBTAB PERFILES EXTENDIDOS */
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSavePerfil}
            className="space-y-3 self-start rounded-lg border border-[#E6E1D8] bg-white p-5"
          >
            <h3 className="font-editorial border-b border-[#ECE7DD] pb-2.5 font-bold text-[#1A221E]">
              Guardar Portafolio Extendido
            </h3>
            <p className="text-xs text-[#5E6862]">
              Vinculado mediante <code className="text-[#8F1D21]">candidato_id_sql</code> con un candidato en Supabase.
            </p>

            <label className="block text-xs font-medium text-[#525D57]">
              Candidato de Supabase
              <select
                required
                value={perfilForm.candidato_id_sql || candidatos[0]?.id || ''}
                onChange={(e) => setPerfilForm({ ...perfilForm, candidato_id_sql: e.target.value })}
                className={inputCls}
              >
                {candidatos.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} {c.nombre_completo}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Resumen Profesional
              <textarea
                rows={3}
                required
                value={perfilForm.resumen_profesional}
                onChange={(e) =>
                  setPerfilForm({ ...perfilForm, resumen_profesional: e.target.value })
                }
                placeholder="Experiencia, logros, herramientas..."
                className={inputCls}
              />
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Habilidades (separadas por coma)
              <input
                required
                value={perfilForm.habilidades}
                onChange={(e) => setPerfilForm({ ...perfilForm, habilidades: e.target.value })}
                placeholder="React, SQL, PLC, Lean Manufacturing"
                className={inputCls}
              />
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Disponibilidad de Turnos
              <input
                value={perfilForm.disponibilidad_turnos}
                onChange={(e) =>
                  setPerfilForm({ ...perfilForm, disponibilidad_turnos: e.target.value })
                }
                placeholder="Matutino, Mixto, Nocturno"
                className={inputCls}
              />
            </label>

            <label className="block text-xs font-medium text-[#525D57]">
              Enlace a Portafolio / GitHub / LinkedIn
              <input
                value={perfilForm.enlace_portafolio}
                onChange={(e) =>
                  setPerfilForm({ ...perfilForm, enlace_portafolio: e.target.value })
                }
                placeholder="https://github.com/usuario"
                className={inputCls}
              />
            </label>

            <button
              type="submit"
              disabled={saving || candidatos.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#9B2226] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7D1B1E] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Guardar en MongoDB Atlas
            </button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {perfiles.map((perf) => {
              const candSql = candidatosById.get(perf.candidato_id_sql);
              return (
                <div
                  key={perf._id || perf.candidato_id_sql}
                  className="rounded-lg border border-[#E6E1D8] bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <SourceBadge source="mongodb" detail="perfiles_extendidos" />
                        <span className="rounded bg-[#ECF3EF] px-2 py-0.5 text-xs font-medium text-[#164232]">
                          candidato_id_sql: #{perf.candidato_id_sql}
                        </span>
                      </div>
                      <h4 className="font-editorial mt-1.5 text-base font-bold text-[#1A221E]">
                        {candSql?.nombre_completo ?? `Candidato SQL #${perf.candidato_id_sql}`}
                      </h4>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPerfilForm({
                            candidato_id_sql: String(perf.candidato_id_sql),
                            resumen_profesional: perf.resumen_profesional,
                            habilidades: perf.habilidades.join(', '),
                            disponibilidad_turnos: perf.disponibilidad_turnos.join(', '),
                            enlace_portafolio: perf.enlace_portafolio,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#D8D2C7] px-2.5 py-1 text-xs text-[#333D38] hover:border-[#164232]"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeletePerfil(perf._id || String(perf.candidato_id_sql))
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#E6C2C4] px-2.5 py-1 text-xs text-[#8F1D21] hover:bg-[#FBF0F0]"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Eliminar
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-[#333D38]">{perf.resumen_profesional}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {perf.habilidades.map((h) => (
                      <span
                        key={h}
                        className="rounded border border-[#E6C2C4] bg-[#FBF0F0] px-2 py-0.5 text-xs text-[#8F1D21]"
                      >
                        {h}
                      </span>
                    ))}
                    {perf.disponibilidad_turnos.map((t) => (
                      <span
                        key={t}
                        className="rounded border border-[#E6E1D8] bg-[#FAF8F5] px-2 py-0.5 text-xs text-[#525D57]"
                      >
                        Turno: {t}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
