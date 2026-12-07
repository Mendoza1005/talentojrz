import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getSessionUser } from '@/lib/auth';
import { getSupabaseClient } from '@/lib/supabase';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const postulacionId = Number(id);
    if (!Number.isInteger(postulacionId)) {
      return NextResponse.json({ error: 'ID de postulación inválido' }, { status: 400 });
    }

    const session = await getSessionUser();
    if (!session || (session.rol !== 'admin' && session.rol !== 'empresa')) {
      return NextResponse.json({ error: 'No autorizado.' }, { status: 403 });
    }

    const supabase = getSupabaseClient();
    const { data: existing } = await supabase
      .from('postulaciones')
      .select('id, vacantes(empresa_id)')
      .eq('id', postulacionId)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Postulación no encontrada.' }, { status: 404 });
    }

    const vacInfo = existing.vacantes as unknown as { empresa_id?: number } | null;
    if (session.rol === 'empresa' && vacInfo?.empresa_id !== session.empresa_id) {
      return NextResponse.json(
        { error: 'No puedes actualizar postulaciones de otra empresa.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const updateData: Record<string, unknown> = { estado: body.estado };
    if (body.mensaje_presentacion !== undefined) {
      updateData.mensaje_presentacion = body.mensaje_presentacion?.trim() || null;
    }

    const { data, error } = await supabase
      .from('postulaciones')
      .update(updateData)
      .eq('id', postulacionId)
      .select('*, vacantes(*, empresas(*)), candidatos(*)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'ACTUALIZAR_POSTULACION', {
      id: postulacionId,
      nuevo_estado: data.estado,
    });
    return NextResponse.json({ data, source: 'Supabase (PostgreSQL)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al actualizar postulación' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
    }

    const { id } = await context.params;
    const postulacionId = Number(id);
    if (!Number.isInteger(postulacionId)) {
      return NextResponse.json({ error: 'ID de postulación inválido' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const { data: existing } = await supabase
      .from('postulaciones')
      .select('candidato_id')
      .eq('id', postulacionId)
      .single();

    if (
      session.rol !== 'admin' &&
      !(session.rol === 'candidato' && existing?.candidato_id === session.candidato_id)
    ) {
      return NextResponse.json({ error: 'No autorizado para eliminar esta postulación.' }, { status: 403 });
    }

    const { error } = await supabase.from('postulaciones').delete().eq('id', postulacionId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'ELIMINAR_POSTULACION', { id: postulacionId });
    return NextResponse.json({ deleted: true, id: postulacionId, source: 'Supabase (PostgreSQL)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al eliminar postulación' },
      { status: 500 }
    );
  }
}
