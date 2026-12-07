import { NextResponse } from 'next/server';
import { getMongoDb } from '@/lib/mongodb';

export async function POST() {
  try {
    const db = await getMongoDb();

    const foroCol = db.collection('foro_publicaciones');
    let insertedForo = 0;
    if ((await foroCol.countDocuments()) === 0) {
      const res = await foroCol.insertMany([
        {
          titulo: '¿Cómo son las entrevistas técnicas en BorderTech Solutions (Pronaf)?',
          contenido:
            'La próxima semana tengo entrevista para Desarrollador Full Stack. ¿Alguien sabe si preguntan más sobre bases de datos SQL/NoSQL o algoritmos en vivo? También me interesa saber si el transporte pasa cerca.',
          categoria: 'Entrevistas',
          autor_nombre: 'Christian Torres',
          autor_rol: 'Candidato',
          etiquetas: ['Pronaf', 'TI', 'Next.js', 'Entrevista'],
          empresa_id_sql: 1,
          vacante_id_sql: 1,
          votos_utiles: 14,
          comentarios: [
            {
              id: 'c-101',
              autor: 'Ana Sofía (Dev Sr.)',
              texto:
                'Te piden explicar un proyecto real donde hayas integrado APIs y bases de datos. Muy buen ambiente y estacionamiento propio en Pronaf.',
              fecha: new Date('2026-12-01T16:30:00Z'),
            },
          ],
          created_at: new Date('2026-12-01T14:00:00Z'),
          updated_at: new Date('2026-12-02T10:15:00Z'),
        },
        {
          titulo: 'Rango salarial real para Ingeniero PLC en Parque Bermúdez 2026',
          contenido:
            'Estoy comparando ofertas en el Parque Industrial Antonio J. Bermúdez. ¿Qué prestaciones adicionales además del fondo de ahorro y vales de despensa suelen ofrecer en Manufactura Avanzada del Norte?',
          categoria: 'Salarios y Prestaciones',
          autor_nombre: 'Diego Castillo',
          autor_rol: 'Candidato',
          etiquetas: ['Bermúdez', 'PLC', 'Maquiladora', 'Salarios'],
          empresa_id_sql: 2,
          vacante_id_sql: 2,
          votos_utiles: 21,
          comentarios: [
            {
              id: 'c-103',
              autor: 'Ing. Roberto Chávez',
              texto: 'Entre $30k y $38k mensuales brutos más bono de productividad y seguro de gastos médicos mayores.',
              fecha: new Date('2026-12-03T18:00:00Z'),
            },
          ],
          created_at: new Date('2026-12-03T12:20:00Z'),
          updated_at: new Date('2026-12-03T18:00:00Z'),
        },
        {
          titulo: 'Rutas de transporte y tiempos de traslado hacia Parque Intermex',
          contenido:
            'Para quienes viven por Las Torres o Zaragoza, ¿cuál es el mejor horario para tomar la ruta hacia Intermex sin atorarse en el tráfico del Blvd. Independencia?',
          categoria: 'Transporte y Zonas',
          autor_nombre: 'Fernanda Morales',
          autor_rol: 'Candidato',
          etiquetas: ['Intermex', 'Zaragoza', 'Transporte', 'Logística'],
          empresa_id_sql: 3,
          vacante_id_sql: 3,
          votos_utiles: 9,
          comentarios: [],
          created_at: new Date('2026-12-04T09:00:00Z'),
          updated_at: new Date('2026-12-04T09:00:00Z'),
        },
      ]);
      insertedForo = res.insertedCount;
    }

    const perfilesCol = db.collection('perfiles_extendidos');
    await perfilesCol.createIndex({ candidato_id_sql: 1 }, { unique: true });
    let insertedPerfiles = 0;
    const sampleProfiles = [
      {
        candidato_id_sql: 1,
        resumen_profesional:
          'Ingeniero en Tecnologías de la Información enfocado en aplicaciones web modernas, integración SQL/NoSQL en la nube y automatización.',
        habilidades: ['Next.js', 'TypeScript', 'PostgreSQL / Supabase', 'MongoDB Atlas', 'Docker', 'Tailwind CSS'],
        certificaciones: [
          { nombre: 'MongoDB Associate Developer Path', institucion: 'MongoDB University', anio: 2026 },
          { nombre: 'Cloud Databases & SQL Architecture', institucion: 'UTCJ', anio: 2026 },
        ],
        disponibilidad_turnos: ['Matutino', 'Híbrido'],
        enlace_portafolio: 'https://github.com/christian-torres-jrz',
        updated_at: new Date(),
      },
      {
        candidato_id_sql: 2,
        resumen_profesional:
          'Ingeniera industrial especialista en control estadístico de procesos, auditorías ISO-9001 y manufactura esbelta en maquiladoras de Cd. Juárez.',
        habilidades: ['Six Sigma Green Belt', 'Minitab', 'Core Tools', 'SAP QM', 'Auditoría ISO 9001'],
        certificaciones: [{ nombre: 'Six Sigma Green Belt', institucion: 'ASQ Juárez', anio: 2025 }],
        disponibilidad_turnos: ['Matutino'],
        enlace_portafolio: 'https://linkedin.com/in/valeria-hernandez-jrz',
        updated_at: new Date(),
      },
      {
        candidato_id_sql: 3,
        resumen_profesional:
          'Especialista en automatización industrial, redes Ethernet/IP, robótica FANUC y mantenimiento preventivo de líneas SMT.',
        habilidades: ['PLC Allen-Bradley', 'Siemens TIA Portal', 'HMI FactoryTalk', 'Neumática', 'Visión Artificial'],
        certificaciones: [{ nombre: 'Studio 5000 Logix Designer', institucion: 'Rockwell Automation', anio: 2024 }],
        disponibilidad_turnos: ['Matutino', 'Mixto', 'Nocturno'],
        enlace_portafolio: '',
        updated_at: new Date(),
      },
    ];

    for (const perfil of sampleProfiles) {
      const up = await perfilesCol.updateOne(
        { candidato_id_sql: perfil.candidato_id_sql },
        { $setOnInsert: perfil },
        { upsert: true }
      );
      if (up.upsertedCount > 0) insertedPerfiles++;
    }

    await db.collection('auditoria_eventos').insertOne({
      origen_bd: 'MongoDB',
      accion: 'SEED_INICIAL_MONGODB',
      detalle: { insertedForo, insertedPerfiles },
      timestamp: new Date(),
    });

    return NextResponse.json({
      ok: true,
      insertedForo,
      insertedPerfiles,
      message: 'Colecciones de MongoDB Atlas inicializadas correctamente.',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al inicializar MongoDB Atlas' },
      { status: 500 }
    );
  }
}
