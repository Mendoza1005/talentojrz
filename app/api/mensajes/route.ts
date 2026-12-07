import { ObjectId } from 'mongodb';
import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getSessionUser } from '@/lib/auth';
import { getMongoDb } from '@/lib/mongodb';
import { getSupabaseClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Inicia sesión para ver tus mensajes.' }, { status: 401 });
    }

    const db = await getMongoDb();
    const filter: Record<string, unknown> = {};
    if (session.rol === 'empresa' && session.empresa_id) {
      filter.empresa_id_sql = session.empresa_id;
    } else if (session.rol === 'candidato' && session.candidato_id) {
      filter.candidato_id_sql = session.candidato_id;
    }

    const docs = await db
      .collection('mensajes_directos')
      .find(filter)
      .sort({ created_at: -1 })
      .toArray();

    return NextResponse.json({
      data: docs.map((d) => ({ ...d, _id: d._id.toString() })),
      source: 'MongoDB Atlas (mensajes_directos)',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al consultar mensajes' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Debes iniciar sesión para enviar mensajes.' }, { status: 401 });
    }

    const body = await req.json();
    const { empresa_id_sql, candidato_id_sql, vacante_id_sql, asunto, contenido } = body;

    if (!asunto?.trim() || !contenido?.trim()) {
      return NextResponse.json(
        { error: 'El asunto y el mensaje son obligatorios.' },
        { status: 400 }
      );
    }

    const targetEmpresaId =
      session.rol === 'empresa' ? session.empresa_id : Number(empresa_id_sql);
    const targetCandidatoId =
      session.rol === 'candidato' ? session.candidato_id : Number(candidato_id_sql);

    if (!targetEmpresaId || !targetCandidatoId) {
      return NextResponse.json(
        { error: 'Debes indicar empresa y candidato válidos.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();
    const [{ data: emp }, { data: cand }] = await Promise.all([
      supabase.from('empresas').select('id, nombre').eq('id', targetEmpresaId).single(),
      supabase
        .from('candidatos')
        .select('id, nombre_completo')
        .eq('id', targetCandidatoId)
        .single(),
    ]);

    let vacanteTitulo: string | null = null;
    if (vacante_id_sql) {
      const { data: vac } = await supabase
        .from('vacantes')
        .select('titulo')
        .eq('id', Number(vacante_id_sql))
        .single();
      vacanteTitulo = vac?.titulo ?? null;
    }

    const doc = {
      empresa_id_sql: targetEmpresaId,
      empresa_nombre: emp?.nombre ?? `Empresa #${targetEmpresaId}`,
      candidato_id_sql: targetCandidatoId,
      candidato_nombre: cand?.nombre_completo ?? `Candidato #${targetCandidatoId}`,
      vacante_id_sql: vacante_id_sql ? Number(vacante_id_sql) : null,
      vacante_titulo: vacanteTitulo,
      remitente_rol: session.rol === 'candidato' ? 'candidato' : 'empresa',
      asunto: asunto.trim(),
      contenido: contenido.trim(),
      leido: false,
      created_at: new Date(),
    };

    const db = await getMongoDb();
    const res = await db.collection('mensajes_directos').insertOne(doc);

    await logHybridEvent('Híbrido', 'MENSAJE_DIRECTO', {
      empresa_id_sql: targetEmpresaId,
      candidato_id_sql: targetCandidatoId,
      remitente: doc.remitente_rol,
    });

    return NextResponse.json(
      { data: { ...doc, _id: res.insertedId.toString() }, source: 'MongoDB Atlas' },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al enviar mensaje' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
    }

    const { id } = await req.json();
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'ID inválido.' }, { status: 400 });
    }

    const db = await getMongoDb();
    await db
      .collection('mensajes_directos')
      .updateOne({ _id: new ObjectId(id) }, { $set: { leido: true } });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al marcar leído' },
      { status: 500 }
    );
  }
}
