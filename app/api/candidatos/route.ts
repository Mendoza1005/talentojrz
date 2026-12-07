import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getSupabaseClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('candidatos')
      .select('*')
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
    const body = await req.json();
    const {
      nombre_completo,
      correo,
      telefono,
      colonia_zona,
      especialidad,
      nivel_ingles,
      anios_experiencia,
    } = body;

    if (!nombre_completo?.trim() || !correo?.trim() || !telefono?.trim() || !colonia_zona?.trim() || !especialidad?.trim()) {
      return NextResponse.json(
        { error: 'Faltan campos obligatorios del candidato.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('candidatos')
      .insert({
        nombre_completo: nombre_completo.trim(),
        correo: correo.trim(),
        telefono: telefono.trim(),
        colonia_zona: colonia_zona.trim(),
        especialidad: especialidad.trim(),
        nivel_ingles: nivel_ingles?.trim() || 'Intermedio (B1)',
        anios_experiencia: Math.max(0, Number(anios_experiencia) || 0),
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'CREAR_CANDIDATO', {
      id: data.id,
      nombre_completo: data.nombre_completo,
    });
    return NextResponse.json({ data, source: 'Supabase (PostgreSQL)' }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al registrar candidato' },
      { status: 500 }
    );
  }
}
