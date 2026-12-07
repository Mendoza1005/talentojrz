import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getMongoDb } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const db = await getMongoDb();
    const candidatoId = new URL(req.url).searchParams.get('candidato_id_sql');
    const filter = candidatoId ? { candidato_id_sql: Number(candidatoId) } : {};

    const docs = await db
      .collection('perfiles_extendidos')
      .find(filter)
      .sort({ updated_at: -1 })
      .toArray();

    return NextResponse.json({
      data: docs.map((d) => ({ ...d, _id: d._id.toString() })),
      source: 'MongoDB Atlas (NoSQL)',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al consultar perfiles extendidos' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const candidato_id_sql = Number(body.candidato_id_sql);
    if (!Number.isInteger(candidato_id_sql) || candidato_id_sql <= 0) {
      return NextResponse.json(
        { error: 'Debes indicar un candidato_id_sql válido de Supabase.' },
        { status: 400 }
      );
    }

    const habilidades = Array.isArray(body.habilidades)
      ? body.habilidades.map((s: string) => s.trim()).filter(Boolean)
      : typeof body.habilidades === 'string'
        ? body.habilidades
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [];

    const disponibilidad_turnos = Array.isArray(body.disponibilidad_turnos)
      ? body.disponibilidad_turnos
      : typeof body.disponibilidad_turnos === 'string'
        ? body.disponibilidad_turnos
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
        : ['Matutino'];

    const certificaciones = Array.isArray(body.certificaciones) ? body.certificaciones : [];

    const doc = {
      candidato_id_sql,
      resumen_profesional: body.resumen_profesional?.trim() || '',
      habilidades,
      certificaciones,
      disponibilidad_turnos,
      enlace_portafolio: body.enlace_portafolio?.trim() || '',
      updated_at: new Date(),
    };

    const db = await getMongoDb();
    const col = db.collection('perfiles_extendidos');
    const result = await col.findOneAndUpdate(
      { candidato_id_sql },
      { $set: doc },
      { upsert: true, returnDocument: 'after' }
    );

    await logHybridEvent('Híbrido', 'GUARDAR_PERFIL_EXTENDIDO', {
      candidato_id_sql,
      habilidades_count: habilidades.length,
    });

    return NextResponse.json(
      {
        data: result ? { ...result, _id: result._id.toString() } : doc,
        source: 'MongoDB Atlas (NoSQL) vinculado con Supabase ID',
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al guardar perfil extendido' },
      { status: 500 }
    );
  }
}
