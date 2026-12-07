import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import {
  isAdminCredentials,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from '@/lib/auth';
import { getSupabaseClient } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const { correo, password } = await req.json();
    if (!correo?.trim() || !password) {
      return NextResponse.json(
        { error: 'Ingresa tu correo y contraseña.' },
        { status: 400 }
      );
    }

    const normalizedEmail = correo.trim().toLowerCase();

    // 1. Verificar acceso de Administrador
    if (isAdminCredentials(normalizedEmail, password)) {
      const token = signSessionToken({
        userId: 0,
        correo: normalizedEmail,
        rol: 'admin',
        nombre_mostrar: 'Administrador TalentoJRZ',
        empresa_id: null,
        candidato_id: null,
      });

      await logHybridEvent('Híbrido', 'LOGIN_ADMIN', { correo: normalizedEmail });

      const res = NextResponse.json({
        user: {
          userId: 0,
          correo: normalizedEmail,
          rol: 'admin',
          nombre_mostrar: 'Administrador TalentoJRZ',
          empresa_id: null,
          candidato_id: null,
        },
      });

      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    // 2. Verificar cuenta en Supabase (tabla usuarios)
    const supabase = getSupabaseClient();
    const { data: usuario, error } = await supabase
      .from('usuarios')
      .select('*')
      .eq('correo', normalizedEmail)
      .single();

    if (error) {
      if (error.message.includes('usuarios')) {
        return NextResponse.json(
          {
            error:
              'La tabla "usuarios" aún no existe en Supabase. Ejecuta database/supabase_migration_v2.sql en SQL Editor.',
          },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { error: 'Correo o contraseña incorrectos.' },
        { status: 401 }
      );
    }

    if (!usuario || !verifyPassword(password, usuario.password_hash)) {
      return NextResponse.json(
        { error: 'Correo o contraseña incorrectos.' },
        { status: 401 }
      );
    }

    if (!usuario.activo) {
      return NextResponse.json(
        { error: 'Tu cuenta está suspendida por el administrador.' },
        { status: 403 }
      );
    }

    const token = signSessionToken({
      userId: usuario.id,
      correo: usuario.correo,
      rol: usuario.rol,
      nombre_mostrar: usuario.nombre_mostrar,
      empresa_id: usuario.empresa_id,
      candidato_id: usuario.candidato_id,
    });

    await logHybridEvent('Supabase', 'LOGIN_USUARIO', {
      rol: usuario.rol,
      correo: usuario.correo,
    });

    const res = NextResponse.json({
      user: {
        userId: usuario.id,
        correo: usuario.correo,
        rol: usuario.rol,
        nombre_mostrar: usuario.nombre_mostrar,
        empresa_id: usuario.empresa_id,
        candidato_id: usuario.candidato_id,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al iniciar sesión' },
      { status: 500 }
    );
  }
}
