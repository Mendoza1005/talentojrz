import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getSessionUser } from '@/lib/auth';
import { getSupabaseClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session || session.rol !== 'admin') {
      return NextResponse.json({ error: 'Solo el administrador puede consultar cuentas.' }, { status: 403 });
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('usuarios')
      .select('id, correo, rol, nombre_mostrar, empresa_id, candidato_id, activo, created_at')
      .order('id', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ data, source: 'Supabase (usuarios)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al listar usuarios' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || session.rol !== 'admin') {
      return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
    }

    const { id, activo } = await req.json();
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('usuarios')
      .update({ activo: Boolean(activo) })
      .eq('id', Number(id))
      .select('id, correo, rol, nombre_mostrar, empresa_id, candidato_id, activo, created_at')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'ADMIN_ESTADO_USUARIO', { id, activo: data.activo });
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al actualizar usuario' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || session.rol !== 'admin') {
      return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
    }

    const id = Number(new URL(req.url).searchParams.get('id'));
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: 'ID inválido.' }, { status: 400 });
    }

    const supabase = getSupabaseClient();
    const { error } = await supabase.from('usuarios').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'ADMIN_ELIMINAR_USUARIO', { id });
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al eliminar usuario' },
      { status: 500 }
    );
  }
}
