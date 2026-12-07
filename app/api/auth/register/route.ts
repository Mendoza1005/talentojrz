import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { hashPassword, SESSION_COOKIE_NAME, signSessionToken } from '@/lib/auth';
import { getMongoConfig, getMongoDb } from '@/lib/mongodb';
import { getSupabaseClient } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tipo, correo, password } = body;

    if (!correo?.trim() || !password || password.length < 6) {
      return NextResponse.json(
        { error: 'Ingresa un correo válido y una contraseña de al menos 6 caracteres.' },
        { status: 400 }
      );
    }

    const normalizedEmail = correo.trim().toLowerCase();
    const adminEmail = (process.env.ADMIN_EMAIL || 'torrsmikel@gmail.com').trim().toLowerCase();
    if (normalizedEmail === adminEmail) {
      return NextResponse.json(
        { error: 'Este correo está reservado para administración.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();
    const password_hash = hashPassword(password);

    if (tipo === 'empresa') {
      const {
        nombre,
        sector,
        parque_industrial,
        direccion,
        descripcion_empresa,
        latitud,
        longitud,
        rfc,
        telefono,
      } = body;

      if (!nombre?.trim() || !sector?.trim() || !parque_industrial?.trim() || !direccion?.trim() || !telefono?.trim()) {
        return NextResponse.json(
          { error: 'Completa nombre de empresa, sector, parque industrial, dirección y teléfono.' },
          { status: 400 }
        );
      }

      const { data: empresa, error: empErr } = await supabase
        .from('empresas')
        .insert({
          nombre: nombre.trim(),
          sector: sector.trim(),
          parque_industrial: parque_industrial.trim(),
          direccion: direccion.trim(),
          descripcion_empresa: descripcion_empresa?.trim() || '',
          latitud: Number(latitud) || 31.6904,
          longitud: Number(longitud) || -106.4245,
          rfc: rfc?.trim() || null,
          correo_contacto: normalizedEmail,
          telefono: telefono.trim(),
          verificada: true,
        })
        .select()
        .single();

      if (empErr || !empresa) {
        return NextResponse.json(
          { error: empErr?.message || 'No se pudo registrar la empresa.' },
          { status: 400 }
        );
      }

      const { data: usuario, error: usrErr } = await supabase
        .from('usuarios')
        .insert({
          correo: normalizedEmail,
          password_hash,
          rol: 'empresa',
          nombre_mostrar: empresa.nombre,
          empresa_id: empresa.id,
          candidato_id: null,
          activo: true,
        })
        .select()
        .single();

      if (usrErr || !usuario) {
        await supabase.from('empresas').delete().eq('id', empresa.id);
        return NextResponse.json(
          { error: usrErr?.message || 'No se pudo crear la cuenta de acceso.' },
          { status: 400 }
        );
      }

      await logHybridEvent('Supabase', 'REGISTRO_EMPRESA', {
        usuario_id: usuario.id,
        empresa_id: empresa.id,
        nombre: empresa.nombre,
      });

      const token = signSessionToken({
        userId: usuario.id,
        correo: usuario.correo,
        rol: 'empresa',
        nombre_mostrar: usuario.nombre_mostrar,
        empresa_id: empresa.id,
        candidato_id: null,
      });

      const res = NextResponse.json(
        {
          user: {
            userId: usuario.id,
            correo: usuario.correo,
            rol: 'empresa',
            nombre_mostrar: usuario.nombre_mostrar,
            empresa_id: empresa.id,
            candidato_id: null,
          },
        },
        { status: 201 }
      );
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    if (tipo === 'candidato') {
      const {
        nombre_completo,
        telefono,
        colonia_zona,
        especialidad,
        nivel_ingles,
        anios_experiencia,
        resumen_profesional,
        habilidades,
        disponibilidad_turnos,
        enlace_portafolio,
      } = body;

      if (!nombre_completo?.trim() || !telefono?.trim() || !colonia_zona?.trim() || !especialidad?.trim()) {
        return NextResponse.json(
          { error: 'Completa nombre completo, teléfono, zona en Cd. Juárez y especialidad.' },
          { status: 400 }
        );
      }

      const { data: candidato, error: candErr } = await supabase
        .from('candidatos')
        .insert({
          nombre_completo: nombre_completo.trim(),
          correo: normalizedEmail,
          telefono: telefono.trim(),
          colonia_zona: colonia_zona.trim(),
          especialidad: especialidad.trim(),
          nivel_ingles: nivel_ingles?.trim() || 'Intermedio (B1)',
          anios_experiencia: Math.max(0, Number(anios_experiencia) || 0),
        })
        .select()
        .single();

      if (candErr || !candidato) {
        return NextResponse.json(
          { error: candErr?.message || 'No se pudo registrar el perfil de candidato.' },
          { status: 400 }
        );
      }

      const { data: usuario, error: usrErr } = await supabase
        .from('usuarios')
        .insert({
          correo: normalizedEmail,
          password_hash,
          rol: 'candidato',
          nombre_mostrar: candidato.nombre_completo,
          empresa_id: null,
          candidato_id: candidato.id,
          activo: true,
        })
        .select()
        .single();

      if (usrErr || !usuario) {
        await supabase.from('candidatos').delete().eq('id', candidato.id);
        return NextResponse.json(
          { error: usrErr?.message || 'No se pudo crear la cuenta de candidato.' },
          { status: 400 }
        );
      }

      // Crear currículum extendido inicial en MongoDB Atlas
      if (getMongoConfig().configured) {
        try {
          const db = await getMongoDb();
          const parsedSkills = typeof habilidades === 'string'
            ? habilidades.split(',').map((s: string) => s.trim()).filter(Boolean)
            : Array.isArray(habilidades)
              ? habilidades
              : [];
          const parsedTurnos = typeof disponibilidad_turnos === 'string'
            ? disponibilidad_turnos.split(',').map((s: string) => s.trim()).filter(Boolean)
            : ['Matutino'];

          await db.collection('perfiles_extendidos').updateOne(
            { candidato_id_sql: candidato.id },
            {
              $set: {
                candidato_id_sql: candidato.id,
                resumen_profesional: resumen_profesional?.trim() || '',
                habilidades: parsedSkills,
                certificaciones: [],
                disponibilidad_turnos: parsedTurnos,
                enlace_portafolio: enlace_portafolio?.trim() || '',
                updated_at: new Date(),
              },
            },
            { upsert: true }
          );
        } catch {
          // No bloquear registro si Mongo falla transitoriamente
        }
      }

      await logHybridEvent('Híbrido', 'REGISTRO_CANDIDATO', {
        usuario_id: usuario.id,
        candidato_id: candidato.id,
        nombre: candidato.nombre_completo,
      });

      const token = signSessionToken({
        userId: usuario.id,
        correo: usuario.correo,
        rol: 'candidato',
        nombre_mostrar: usuario.nombre_mostrar,
        empresa_id: null,
        candidato_id: candidato.id,
      });

      const res = NextResponse.json(
        {
          user: {
            userId: usuario.id,
            correo: usuario.correo,
            rol: 'candidato',
            nombre_mostrar: usuario.nombre_mostrar,
            empresa_id: null,
            candidato_id: candidato.id,
          },
        },
        { status: 201 }
      );
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    return NextResponse.json({ error: 'Tipo de cuenta inválido.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error en el registro' },
      { status: 500 }
    );
  }
}
