import { NextResponse } from 'next/server';
import { getMongoConfig, getMongoDb } from '@/lib/mongodb';
import { getSupabaseClient, getSupabaseConfig } from '@/lib/supabase';
import type { HealthStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supaCfg = getSupabaseConfig();
  const mongoCfg = getMongoConfig();

  const status: HealthStatus = {
    supabase: {
      configured: supaCfg.configured,
      connected: false,
    },
    mongodb: {
      configured: mongoCfg.configured,
      connected: false,
      dbName: mongoCfg.dbName,
    },
  };

  if (supaCfg.configured) {
    const start = Date.now();
    try {
      const supabase = getSupabaseClient();
      const [emp, cand, vac, post, usr] = await Promise.all([
        supabase.from('empresas').select('id', { count: 'exact', head: true }),
        supabase.from('candidatos').select('id', { count: 'exact', head: true }),
        supabase.from('vacantes').select('id', { count: 'exact', head: true }),
        supabase.from('postulaciones').select('id', { count: 'exact', head: true }),
        supabase.from('usuarios').select('id', { count: 'exact', head: true }),
      ]);

      const coreError = emp.error || cand.error || vac.error || post.error;
      if (coreError) {
        status.supabase.error = coreError.message;
      } else {
        status.supabase.connected = true;
        status.supabase.latencyMs = Date.now() - start;
        status.supabase.tablesCount = {
          empresas: emp.count ?? 0,
          candidatos: cand.count ?? 0,
          vacantes: vac.count ?? 0,
          postulaciones: post.count ?? 0,
          ...(usr.error ? {} : { usuarios: usr.count ?? 0 }),
        };
      }
    } catch (err) {
      status.supabase.error = err instanceof Error ? err.message : 'Error de conexión a Supabase';
    }
  }

  if (mongoCfg.configured) {
    const start = Date.now();
    try {
      const db = await getMongoDb();
      await db.command({ ping: 1 });
      const [foro, perfiles, mensajes, auditoria] = await Promise.all([
        db.collection('foro_publicaciones').countDocuments(),
        db.collection('perfiles_extendidos').countDocuments(),
        db.collection('mensajes_directos').countDocuments(),
        db.collection('auditoria_eventos').countDocuments(),
      ]);
      status.mongodb.connected = true;
      status.mongodb.latencyMs = Date.now() - start;
      status.mongodb.collectionsCount = {
        foro_publicaciones: foro,
        perfiles_extendidos: perfiles,
        mensajes_directos: mensajes,
        auditoria_eventos: auditoria,
      };
    } catch (err) {
      status.mongodb.error = err instanceof Error ? err.message : 'Error de conexión a MongoDB Atlas';
    }
  }

  return NextResponse.json(status);
}
