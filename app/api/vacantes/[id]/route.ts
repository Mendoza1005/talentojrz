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
    const vacanteId = Number(id);
    if (!Number.isInteger(vacanteId)) {
      return NextResponse.json({ error: 'ID de vacante inválido' }, { status: 400 });
    }

    const session = await getSessionUser();
    if (!session || (session.rol !== 'admin' && session.rol !== 'empresa')) {
      return NextResponse.json({ error: 'No autorizado.' }, { status: 403 });
    }

    const supabase = getSupabaseClient();
    const { data: existing } = await supabase
      .from('vacantes')
      .select('empresa_id')
      .eq('id', vacanteId)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Vacante no encontrada.' }, { status: 404 });
    }

    if (session.rol === 'empresa' && existing.empresa_id !== session.empresa_id) {
      return NextResponse.json(
        { error: 'No puedes editar vacantes de otra empresa.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { data, error } = await supabase
      .from('vacantes')
      .update({
        empresa_id:
          session.rol === 'empresa' ? session.empresa_id : Number(body.empresa_id || existing.empresa_id),
        titulo: body.titulo?.trim(),
        descripcion: body.descripcion?.trim(),
        requisitos: body.requisitos !== undefined ? body.requisitos?.trim() : undefined,
        modalidad: body.modalidad,
        tipo_contrato: body.tipo_contrato,
        salario_mensual: Number(body.salario_mensual),
        estado: body.estado,
      })
      .eq('id', vacanteId)
      .select('*, empresas(*)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'ACTUALIZAR_VACANTE', { id: vacanteId, estado: data.estado });
    return NextResponse.json({ data, source: 'Supabase (PostgreSQL)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al actualizar vacante' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const vacanteId = Number(id);
    if (!Number.isInteger(vacanteId)) {
      return NextResponse.json({ error: 'ID de vacante inválido' }, { status: 400 });
    }

    const session = await getSessionUser();
    if (!session || (session.rol !== 'admin' && session.rol !== 'empresa')) {
      return NextResponse.json({ error: 'No autorizado.' }, { status: 403 });
    }

    const supabase = getSupabaseClient();
    const { data: existing } = await supabase
      .from('vacantes')
      .select('empresa_id')
      .eq('id', vacanteId)
      .single();

    if (session.rol === 'empresa' && existing?.empresa_id !== session.empresa_id) {
      return NextResponse.json(
        { error: 'No puedes eliminar vacantes de otra empresa.' },
        { status: 403 }
      );
    }

    const { error } = await supabase.from('vacantes').delete().eq('id', vacanteId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'ELIMINAR_VACANTE', { id: vacanteId });
    return NextResponse.json({ deleted: true, id: vacanteId, source: 'Supabase (PostgreSQL)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al eliminar vacante' },
      { status: 500 }
    );
  }
}
