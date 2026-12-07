import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getSessionUser } from '@/lib/auth';
import { getSupabaseClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('empresas')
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
    const session = await getSessionUser();
    if (!session || session.rol !== 'admin') {
      return NextResponse.json(
        { error: 'Solo el administrador puede crear empresas directamente.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      nombre,
      sector,
      parque_industrial,
      direccion,
      descripcion_empresa,
      latitud,
      longitud,
      rfc,
      correo_contacto,
      telefono,
      verificada,
    } = body;

    if (!nombre?.trim() || !sector?.trim() || !parque_industrial?.trim() || !correo_contacto?.trim() || !telefono?.trim()) {
      return NextResponse.json(
        { error: 'Faltan campos obligatorios (nombre, sector, parque industrial, correo y teléfono).' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('empresas')
      .insert({
        nombre: nombre.trim(),
        sector: sector.trim(),
        parque_industrial: parque_industrial.trim(),
        direccion: direccion?.trim() || `${parque_industrial.trim()}, Cd. Juárez, Chih.`,
        descripcion_empresa: descripcion_empresa?.trim() || '',
        latitud: Number(latitud) || 31.6904,
        longitud: Number(longitud) || -106.4245,
        rfc: rfc?.trim() || null,
        correo_contacto: correo_contacto.trim(),
        telefono: telefono.trim(),
        verificada: typeof verificada === 'boolean' ? verificada : true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logHybridEvent('Supabase', 'CREAR_EMPRESA', { id: data.id, nombre: data.nombre });
    return NextResponse.json({ data, source: 'Supabase (PostgreSQL)' }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al registrar empresa' },
      { status: 500 }
    );
  }
}
