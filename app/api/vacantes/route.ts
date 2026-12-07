import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getSessionUser } from '@/lib/auth';
import { getSupabaseClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('vacantes')
      .select('*, empresas(*)')
      .order('id', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ data, source: 'Supabase (PostgreSQL)' });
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
    if (!session || (session.rol !== 'admin' && session.rol !== 'empresa')) {
      return NextResponse.json(
        { error: 'Solo empresas o administradores pueden publicar vacantes.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const targetEmpresaId =
      session.rol === 'empresa' ? session.empresa_id : Number(body.empresa_id);

    const { titulo, descripcion, requisitos, modalidad, tipo_contrato, salario_mensual, estado } =
      body;

    if (!targetEmpresaId || !titulo?.trim() || !descripcion?.trim() || !salario_mensual) {
      return NextResponse.json(
        { error: 'Faltan campos obligatorios (empresa, título, descripción, salario).' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('vacantes')
      .insert({
        empresa_id: Number(targetEmpresaId),
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        requisitos: requisitos?.trim() || '',
        modalidad: modalidad || 'Presencial',
        tipo_contrato: tipo_contrato || 'Tiempo completo',
        salario_mensual: Number(salario_mensual),
        estado: estado || 'Abierta',
      })
      .select('*, empresas(*)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'CREAR_VACANTE', {
      id: data.id,
      titulo: data.titulo,
      empresa_id: data.empresa_id,
    });
    return NextResponse.json({ data, source: 'Supabase (PostgreSQL)' }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al publicar vacante' },
      { status: 500 }
    );
  }
}
