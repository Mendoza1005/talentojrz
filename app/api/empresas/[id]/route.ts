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
    const empresaId = Number(id);
    if (!Number.isInteger(empresaId)) {
      return NextResponse.json({ error: 'ID de empresa inválido' }, { status: 400 });
    }

    const session = await getSessionUser();
    const canEdit =
      session &&
      (session.rol === 'admin' ||
        (session.rol === 'empresa' && session.empresa_id === empresaId));
    if (!canEdit) {
      return NextResponse.json({ error: 'No autorizado para editar esta empresa.' }, { status: 403 });
    }

    const body = await req.json();
    const supabase = getSupabaseClient();
    const updatePayload: Record<string, unknown> = {
      nombre: body.nombre?.trim(),
      sector: body.sector?.trim(),
      parque_industrial: body.parque_industrial?.trim(),
      rfc: body.rfc?.trim() || null,
      correo_contacto: body.correo_contacto?.trim(),
      telefono: body.telefono?.trim(),
    };

    if (body.direccion !== undefined) updatePayload.direccion = body.direccion?.trim();
    if (body.descripcion_empresa !== undefined) {
      updatePayload.descripcion_empresa = body.descripcion_empresa?.trim();
    }
    if (body.latitud !== undefined) updatePayload.latitud = Number(body.latitud);
    if (body.longitud !== undefined) updatePayload.longitud = Number(body.longitud);
    if (session.rol === 'admin' && body.verificada !== undefined) {
      updatePayload.verificada = body.verificada;
    }

    const { data, error } = await supabase
      .from('empresas')
      .update(updatePayload)
      .eq('id', empresaId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'ACTUALIZAR_EMPRESA', { id: empresaId, nombre: data.nombre });
    return NextResponse.json({ data, source: 'Supabase (PostgreSQL)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al actualizar empresa' },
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
      return NextResponse.json({ error: 'Solo el administrador puede eliminar empresas.' }, { status: 403 });
    }

    const { id } = await context.params;
    const empresaId = Number(id);
    if (!Number.isInteger(empresaId)) {
      return NextResponse.json({ error: 'ID de empresa inválido' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const { error } = await supabase.from('empresas').delete().eq('id', empresaId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'ELIMINAR_EMPRESA', { id: empresaId });
    return NextResponse.json({ deleted: true, id: empresaId, source: 'Supabase (PostgreSQL)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al eliminar empresa' },
      { status: 500 }
    );
  }
}
