import { MongoClient } from 'mongodb';

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || 'talentojrz';

if (!MONGODB_URI) {
  console.error('Error: Define MONGODB_URI en .env.local antes de ejecutar el seed.');
  process.exit(1);
}

const seedForo = [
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
        texto: 'Te piden explicar un proyecto real donde hayas integrado APIs y bases de datos. Muy buen ambiente y estacionamiento propio en Pronaf.',
        fecha: new Date('2026-12-01T16:30:00Z'),
      },
      {
        id: 'c-102',
        autor: 'Reclutamiento BorderTech',
        texto: '¡Éxito! Valoramos mucho la arquitectura limpia, buenas prácticas y manejo de variables de entorno.',
        fecha: new Date('2026-12-02T10:15:00Z'),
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
];

const seedPerfilesExtendidos = [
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

const seedAuditoria = [
  {
    origen_bd: 'Híbrido',
    accion: 'INICIALIZACION_ECOSISTEMA',
    detalle: {
      mensaje: 'Sincronización inicial entre tablas relacionales en Supabase y colecciones documentales en MongoDB Atlas.',
      colecciones: ['foro_publicaciones', 'perfiles_extendidos', 'auditoria_eventos'],
    },
    timestamp: new Date(),
  },
];

async function run() {
  const client = new MongoClient(MONGODB_URI);
  try {
    await client.connect();
    const db = client.db(MONGODB_DB_NAME);

    const foroCol = db.collection('foro_publicaciones');
    if ((await foroCol.countDocuments()) === 0) {
      await foroCol.insertMany(seedForo);
      console.log(`Insertados ${seedForo.length} documentos en foro_publicaciones.`);
    } else {
      console.log('foro_publicaciones ya contiene datos; se omite inserción.');
    }

    const perfilesCol = db.collection('perfiles_extendidos');
    await perfilesCol.createIndex({ candidato_id_sql: 1 }, { unique: true });
    for (const perfil of seedPerfilesExtendidos) {
      await perfilesCol.updateOne(
        { candidato_id_sql: perfil.candidato_id_sql },
        { $setOnInsert: perfil },
        { upsert: true }
      );
    }
    console.log('Colección perfiles_extendidos verificada/inicializada.');

    const auditCol = db.collection('auditoria_eventos');
    if ((await auditCol.countDocuments()) === 0) {
      await auditCol.insertMany(seedAuditoria);
    }

    console.log('Seed de MongoDB Atlas completado correctamente.');
  } finally {
    await client.close();
  }
}

run().catch((err) => {
  console.error('Error ejecutando seed de MongoDB:', err);
  process.exit(1);
});
