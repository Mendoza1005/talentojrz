export type UserRole = 'admin' | 'empresa' | 'candidato';

export interface SessionUser {
  userId: number;
  correo: string;
  rol: UserRole;
  nombre_mostrar: string;
  empresa_id: number | null;
  candidato_id: number | null;
  exp: number;
}

export interface UsuarioCuenta {
  id: number;
  correo: string;
  rol: UserRole;
  nombre_mostrar: string;
  empresa_id: number | null;
  candidato_id: number | null;
  activo: boolean;
  created_at: string;
}

export interface Empresa {
  id: number;
  nombre: string;
  sector: string;
  parque_industrial: string;
  direccion?: string;
  descripcion_empresa?: string;
  latitud?: number;
  longitud?: number;
  rfc: string | null;
  correo_contacto: string;
  telefono: string;
  verificada: boolean;
  created_at: string;
}

export interface Candidato {
  id: number;
  nombre_completo: string;
  correo: string;
  telefono: string;
  colonia_zona: string;
  especialidad: string;
  nivel_ingles: string;
  anios_experiencia: number;
  created_at: string;
}

export interface Vacante {
  id: number;
  empresa_id: number;
  titulo: string;
  descripcion: string;
  requisitos?: string;
  modalidad: 'Presencial' | 'Híbrido' | 'Remoto';
  tipo_contrato: 'Tiempo completo' | 'Medio tiempo' | 'Prácticas profesionales';
  salario_mensual: number;
  estado: 'Abierta' | 'En proceso' | 'Cerrada';
  fecha_publicacion: string;
  created_at: string;
  empresas?: Pick<
    Empresa,
    'id' | 'nombre' | 'sector' | 'parque_industrial' | 'direccion' | 'latitud' | 'longitud' | 'descripcion_empresa' | 'correo_contacto' | 'telefono'
  >;
}

export interface Postulacion {
  id: number;
  vacante_id: number;
  candidato_id: number;
  estado: 'Recibida' | 'En revisión' | 'Entrevista' | 'Contratado' | 'Rechazada';
  mensaje_presentacion: string | null;
  fecha_postulacion: string;
  vacantes?: Pick<Vacante, 'id' | 'titulo' | 'modalidad' | 'salario_mensual' | 'empresa_id'> & {
    empresas?: Pick<Empresa, 'id' | 'nombre' | 'parque_industrial' | 'direccion'>;
  };
  candidatos?: Pick<
    Candidato,
    'id' | 'nombre_completo' | 'correo' | 'telefono' | 'especialidad' | 'colonia_zona' | 'nivel_ingles' | 'anios_experiencia'
  >;
}

export interface ForoComentario {
  id: string;
  autor: string;
  texto: string;
  fecha: string;
}

export interface ForoPublicacion {
  _id: string;
  titulo: string;
  contenido: string;
  categoria:
    | 'Entrevistas'
    | 'Salarios y Prestaciones'
    | 'Transporte y Zonas'
    | 'Cultura Laboral'
    | 'Tecnología e Ingeniería'
    | 'Estado / Actualización';
  autor_nombre: string;
  autor_rol: 'Candidato' | 'Reclutador' | 'Anónimo' | 'Administrador';
  etiquetas: string[];
  empresa_id_sql: number | null;
  vacante_id_sql: number | null;
  votos_utiles: number;
  comentarios: ForoComentario[];
  created_at: string;
  updated_at: string;
  empresa_sql?: Pick<Empresa, 'id' | 'nombre' | 'parque_industrial'> | null;
  vacante_sql?: Pick<Vacante, 'id' | 'titulo'> | null;
}

export interface Certificacion {
  nombre: string;
  institucion: string;
  anio: number;
}

export interface PerfilExtendido {
  _id?: string;
  candidato_id_sql: number;
  resumen_profesional: string;
  habilidades: string[];
  certificaciones: Certificacion[];
  disponibilidad_turnos: string[];
  enlace_portafolio: string;
  updated_at: string;
}

export interface MensajeDirecto {
  _id: string;
  empresa_id_sql: number;
  empresa_nombre: string;
  candidato_id_sql: number;
  candidato_nombre: string;
  vacante_id_sql: number | null;
  vacante_titulo: string | null;
  remitente_rol: 'empresa' | 'candidato';
  asunto: string;
  contenido: string;
  leido: boolean;
  created_at: string;
}

export interface AuditoriaEvento {
  _id: string;
  origen_bd: 'Supabase' | 'MongoDB' | 'Híbrido';
  accion: string;
  detalle: Record<string, unknown>;
  timestamp: string;
}

export interface HealthStatus {
  supabase: {
    configured: boolean;
    connected: boolean;
    latencyMs?: number;
    tablesCount?: Record<string, number>;
    error?: string;
  };
  mongodb: {
    configured: boolean;
    connected: boolean;
    latencyMs?: number;
    dbName?: string;
    collectionsCount?: Record<string, number>;
    error?: string;
  };
}
