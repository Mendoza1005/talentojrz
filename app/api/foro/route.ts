import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getMongoDb } from '@/lib/mongodb';
import { getSupabaseClient, getSupabaseConfig } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const db = await getMongoDb();
    const { searchParams } = new URL(req.url);
    const categoria = searchParams.get('categoria');
    const empresaId = searchParams.get('empresa_id_sql');
    const q = searchParams.get('q')?.trim();

    const filter: Record<string, unknown> = {};
    if (categoria && categoria !== 'Todas') {
      filter.categoria = categoria;
    }
    if (empresaId) {
      filter.empresa_id_sql = Number(empresaId);
    }
    if (q) {
      filter.$or = [
        { titulo: { $regex: q, $options: 'i' } },
        { contenido: { $regex: q, $options: 'i' } },
        { etiquetas: { $in: [new RegExp(q, 'i')] } },
      ];
    }

    const docs = await db
      .collection('foro_publicaciones')
      .find(filter)
      .sort({ created_at: -1 })
      .toArray();

    // Enriquecimiento híbrido: si Supabase está conectado, adjuntar nombre de empresa/vacante SQL
    const empresasMap = new Map<number, { id: number; nombre: string; parque_industrial: string }>();
    const vacantesMap = new Map<number, { id: number; titulo: string }>();

    if (getSupabaseConfig().configured && docs.length > 0) {
      try {
        const supabase = getSupabaseClient();
        const [{ data: emps }, { data: vacs }] = await Promise.all([
          supabase.from('empresas').select('id, nombre, parque_industrial'),
          supabase.from('vacantes').select('id, titulo'),
        ]);
        emps?.forEach((e) => empresasMap.set(e.id, e));
        vacs?.forEach((v) => vacantesMap.set(v.id, v));
      } catch {
        // Degradación elegante si Supabase no responde
      }
    }

    const serialized = docs.map((d) => ({
      ...d,
      _id: d._id.toString(),
      empresa_sql: d.empresa_id_sql ? empresasMap.get(Number(d.empresa_id_sql)) ?? null : null,
      vacante_sql: d.vacante_id_sql ? vacantesMap.get(Number(d.vacante_id_sql)) ?? null : null,
    }));

    return NextResponse.json({
      data: serialized,
      source: 'MongoDB Atlas (NoSQL) + Enriquecimiento Supabase (SQL)',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al consultar foro' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      titulo,
      contenido,
      categoria,
      autor_nombre,
      autor_rol,
      etiquetas,
      empresa_id_sql,
      vacante_id_sql,
    } = body;

    if (!titulo?.trim() || !contenido?.trim() || !autor_nombre?.trim()) {
      return NextResponse.json(
        { error: 'Título, contenido y autor son obligatorios.' },
        { status: 400 }
      );
    }

    const db = await getMongoDb();
    const now = new Date();
    const parsedTags = Array.isArray(etiquetas)
      ? etiquetas.map((t: string) => t.trim()).filter(Boolean)
      : typeof etiquetas === 'string'
        ? etiquetas
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

    const doc = {
      titulo: titulo.trim(),
      contenido: contenido.trim(),
      categoria: categoria || 'Cultura Laboral',
      autor_nombre: autor_nombre.trim(),
      autor_rol: autor_rol || 'Candidato',
      etiquetas: parsedTags,
      empresa_id_sql: empresa_id_sql ? Number(empresa_id_sql) : null,
      vacante_id_sql: vacante_id_sql ? Number(vacante_id_sql) : null,
      votos_utiles: 0,
      comentarios: [],
      created_at: now,
      updated_at: now,
    };

    const result = await db.collection('foro_publicaciones').insertOne(doc);
    await logHybridEvent(doc.empresa_id_sql || doc.vacante_id_sql ? 'Híbrido' : 'MongoDB', 'NUEVA_PUBLICACION_FORO', {
      _id: result.insertedId.toString(),
      titulo: doc.titulo,
      empresa_id_sql: doc.empresa_id_sql,
      vacante_id_sql: doc.vacante_id_sql,
    });

    return NextResponse.json(
      { data: { ...doc, _id: result.insertedId.toString() }, source: 'MongoDB Atlas (NoSQL)' },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al publicar en foro' },
      { status: 500 }
    );
  }
}
