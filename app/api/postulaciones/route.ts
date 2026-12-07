import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getSessionUser } from '@/lib/auth';
import { getSupabaseClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ data: [], source: 'Supabase (PostgreSQL)' });
    }

    const supabase = getSupabaseClient();
    let query = supabase
      .from('postulaciones')
      .select('*, vacantes(*, empresas(*)), candidatos(*)')
      .order('id', { ascending: false });

    if (session.rol === 'candidato' && session.candidato_id) {
      query = query.eq('candidato_id', session.candidato_id);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const filtered =
      session.rol === 'empresa' && session.empresa_id
        ? (data ?? []).filter((p) => p.vacantes?.empresa_id === session.empresa_id)
        : data ?? [];

    return NextResponse.json({ data: filtered, source: 'Supabase (PostgreSQL)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error interno' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || (session.rol !== 'admin' && session.rol !== 'candidato')) {
      return NextResponse.json(
        { error: 'Inicia sesión como candidato para postularte.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const vacante_id = Number(body.vacante_id);
    const candidato_id =
      session.rol === 'candidato' ? session.candidato_id : Number(body.candidato_id);

    if (!vacante_id || !candidato_id) {
      return NextResponse.json(
        { error: 'Debes seleccionar una vacante y un candidato válidos.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('postulaciones')
      .insert({
        vacante_id,
        candidato_id,
        estado: session.rol === 'admin' ? body.estado || 'Recibida' : 'Recibida',
        mensaje_presentacion: body.mensaje_presentacion?.trim() || null,
      })
      .select('*, vacantes(*, empresas(*)), candidatos(*)')
      .single();

    if (error) {
      if (error.message.includes('uq_vacante_candidato')) {
        return NextResponse.json(
          { error: 'Ya te postulaste previamente a esta vacante.' },
          { status: 400 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Híbrido', 'NUEVA_POSTULACION', {
      postulacion_id: data.id,
      vacante_id: data.vacante_id,
      candidato_id: data.candidato_id,
    });
    return NextResponse.json({ data, source: 'Supabase (PostgreSQL)' }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al crear postulación' },
      { status: 500 }
    );
  }
}
