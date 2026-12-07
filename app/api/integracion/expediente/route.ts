import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getMongoDb } from '@/lib/mongodb';
import { getSupabaseClient } from '@/lib/supabase';
import type { ForoPublicacion, PerfilExtendido } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * Endpoint de Integración Híbrida (Supabase SQL + MongoDB Atlas NoSQL)
 * Combina en paralelo:
 *  - Entidades relacionales desde Supabase: empresas, vacantes, candidatos, postulaciones
 *  - Documentos flexibles desde MongoDB Atlas: foro_publicaciones (por empresa_id_sql / vacante_id_sql)
 *    y perfiles_extendidos (por candidato_id_sql)
 */
export async function GET() {
  try {
    const supabase = getSupabaseClient();
    const db = await getMongoDb();

    const [
      { data: empresas, error: empErr },
      { data: vacantes, error: vacErr },
      { data: candidatos, error: candErr },
      { data: postulaciones, error: postErr },
      foroDocs,
      perfilesDocs,
    ] = await Promise.all([
      supabase.from('empresas').select('*').order('id', { ascending: true }),
      supabase.from('vacantes').select('*, empresas(id, nombre, sector, parque_industrial)').order('id', { ascending: false }),
      supabase.from('candidatos').select('*').order('id', { ascending: true }),
      supabase
        .from('postulaciones')
        .select('*, vacantes(id, titulo, empresa_id), candidatos(id, nombre_completo, especialidad)')
        .order('id', { ascending: false }),
      db.collection<Omit<ForoPublicacion, '_id'>>('foro_publicaciones')
        .find({})
        .sort({ created_at: -1 })
        .toArray(),
      db.collection<Omit<PerfilExtendido, '_id'>>('perfiles_extendidos').find({}).toArray(),
    ]);

    const sqlError = empErr || vacErr || candErr || postErr;
    if (sqlError) {
      return NextResponse.json({ error: sqlError.message }, { status: 400 });
    }

    const perfilesByCandidato = new Map(
      perfilesDocs.map((p) => [Number(p.candidato_id_sql), { ...p, _id: p._id.toString() }])
    );

    const serializedForo = foroDocs.map((f) => ({
      ...f,
      _id: f._id.toString(),
    }));

    const empresas360 = (empresas ?? []).map((emp) => {
      const vacantesEmpresa = (vacantes ?? []).filter((v) => v.empresa_id === emp.id);
      const hilosForo = serializedForo.filter((h) => Number(h.empresa_id_sql) === emp.id);
      const totalPostulaciones = (postulaciones ?? []).filter((p) =>
        vacantesEmpresa.some((v) => v.id === p.vacante_id)
      ).length;

      return {
        sql_empresa: emp,
        sql_vacantes: vacantesEmpresa,
        sql_total_postulaciones: totalPostulaciones,
        nosql_hilos_foro: hilosForo,
      };
    });

    const candidatos360 = (candidatos ?? []).map((cand) => {
      const postulacionesCand = (postulaciones ?? []).filter((p) => p.candidato_id === cand.id);
      const perfilMongo = perfilesByCandidato.get(cand.id) ?? null;

      return {
        sql_candidato: cand,
        sql_postulaciones: postulacionesCand,
        nosql_perfil_extendido: perfilMongo,
      };
    });

    return NextResponse.json({
      origen: 'Híbrido (Supabase PostgreSQL + MongoDB Atlas)',
      resumen: {
        empresas_sql: empresas?.length ?? 0,
        vacantes_sql: vacantes?.length ?? 0,
        candidatos_sql: candidatos?.length ?? 0,
        postulaciones_sql: postulaciones?.length ?? 0,
        publicaciones_foro_nosql: serializedForo.length,
        perfiles_extendidos_nosql: perfilesDocs.length,
      },
      empresas360,
      candidatos360,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error en consulta híbrida' },
      { status: 500 }
    );
  }
}

/**
 * Alta Híbrida Unificada:
 * Registra al candidato en Supabase (datos relacionales) y simultáneamente
 * crea su portafolio/habilidades en MongoDB Atlas (perfiles_extendidos)
 * usando el ID generado por PostgreSQL como clave de correlación.
 */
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
      resumen_profesional,
      habilidades,
      disponibilidad_turnos,
      enlace_portafolio,
    } = body;

    if (!nombre_completo?.trim() || !correo?.trim() || !telefono?.trim() || !colonia_zona?.trim() || !especialidad?.trim()) {
      return NextResponse.json(
        { error: 'Faltan datos obligatorios del candidato para el registro híbrido.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();
    const { data: candidatoSql, error: sqlErr } = await supabase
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

    if (sqlErr || !candidatoSql) {
      return NextResponse.json(
        { error: sqlErr?.message || 'Error al guardar candidato en Supabase' },
        { status: 400 }
      );
    }

    const db = await getMongoDb();
    const parsedSkills = Array.isArray(habilidades)
      ? habilidades.map((s: string) => s.trim()).filter(Boolean)
      : typeof habilidades === 'string'
        ? habilidades
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [];

    const parsedTurnos = Array.isArray(disponibilidad_turnos)
      ? disponibilidad_turnos
      : typeof disponibilidad_turnos === 'string'
        ? disponibilidad_turnos
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
        : ['Matutino'];

    const perfilDoc = {
      candidato_id_sql: candidatoSql.id,
      resumen_profesional: resumen_profesional?.trim() || '',
      habilidades: parsedSkills,
      certificaciones: [],
      disponibilidad_turnos: parsedTurnos,
      enlace_portafolio: enlace_portafolio?.trim() || '',
      updated_at: new Date(),
    };

    const mongoRes = await db.collection('perfiles_extendidos').insertOne(perfilDoc);
    await logHybridEvent('Híbrido', 'ALTA_HIBRIDA_CANDIDATO', {
      candidato_id_sql: candidatoSql.id,
      perfil_mongo_id: mongoRes.insertedId.toString(),
      nombre_completo: candidatoSql.nombre_completo,
    });

    return NextResponse.json(
      {
        sql_candidato: candidatoSql,
        nosql_perfil_extendido: { ...perfilDoc, _id: mongoRes.insertedId.toString() },
        mensaje: 'Registro híbrido guardado: datos estructurados en Supabase y portafolio en MongoDB Atlas.',
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error en alta híbrida' },
      { status: 500 }
    );
  }
}
