import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getSessionUser } from '@/lib/auth';
import { getMongoConfig, getMongoDb } from '@/lib/mongodb';
import { getSupabaseClient } from '@/lib/supabase';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const candidatoId = Number(id);
    if (!Number.isInteger(candidatoId)) {
      return NextResponse.json({ error: 'ID de candidato inválido' }, { status: 400 });
    }

    const session = await getSessionUser();
    const canEdit =
      session &&
      (session.rol === 'admin' ||
        (session.rol === 'candidato' && session.candidato_id === candidatoId));
    if (!canEdit) {
      return NextResponse.json({ error: 'No autorizado para editar este perfil.' }, { status: 403 });
    }

    const body = await req.json();
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('candidatos')
      .update({
        nombre_completo: body.nombre_completo?.trim(),
        correo: body.correo?.trim(),
        telefono: body.telefono?.trim(),
        colonia_zona: body.colonia_zona?.trim(),
        especialidad: body.especialidad?.trim(),
        nivel_ingles: body.nivel_ingles?.trim(),
        anios_experiencia: Math.max(0, Number(body.anios_experiencia) || 0),
      })
      .eq('id', candidatoId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'ACTUALIZAR_CANDIDATO', {
      id: candidatoId,
      nombre_completo: data.nombre_completo,
    });
    return NextResponse.json({ data, source: 'Supabase (PostgreSQL)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al actualizar candidato' },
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
    if (!session || session.rol !== 'admin') {
      return NextResponse.json(
        { error: 'Solo el administrador puede eliminar candidatos.' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const candidatoId = Number(id);
    if (!Number.isInteger(candidatoId)) {
      return NextResponse.json({ error: 'ID de candidato inválido' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const { error } = await supabase.from('candidatos').delete().eq('id', candidatoId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (getMongoConfig().configured) {
      try {
        const db = await getMongoDb();
        await db.collection('perfiles_extendidos').deleteOne({ candidato_id_sql: candidatoId });
      } catch {
        // No bloquear eliminación SQL si MongoDB falla
      }
    }

    await logHybridEvent('Híbrido', 'ELIMINAR_CANDIDATO_Y_PERFIL', { candidato_id_sql: candidatoId });
    return NextResponse.json({ deleted: true, id: candidatoId, source: 'Supabase + MongoDB' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al eliminar candidato' },
      { status: 500 }
    );
  }
}
