# TalentoJRZ — Contratación Empresarial en Ciudad Juárez & Foro Laboral

Plataforma web full-stack para el proyecto de **Unidad 3: Integración de aplicaciones y bases de datos en la nube**, integrando **Supabase (PostgreSQL — SQL)** y **MongoDB Atlas (NoSQL)** dentro de un mismo sistema seguro.

## Arquitectura Híbrida

- **Supabase (PostgreSQL):** Gestión relacional normalizada de `empresas`, `vacantes`, `candidatos` y `postulaciones` (PK, FK, `UNIQUE`, `CHECK` y Row Level Security).
- **MongoDB Atlas (NoSQL):** Gestión documental flexible de `foro_publicaciones` (etiquetas y comentarios embebidos), `perfiles_extendidos` (habilidades y turnos variables vinculados por `candidato_id_sql`) y `auditoria_eventos`.
- **Integración 360°:** Vistas unificadas que combinan vacantes/empresas SQL con hilos del foro NoSQL (`empresa_id_sql`), expedientes de candidatos 360° y alta híbrida simultánea en ambas nubes.

## Inicio Rápido

1. Copia `.env.example` a `.env.local` y configura tus credenciales de Supabase y MongoDB Atlas.
2. Ejecuta `database/supabase_schema.sql` en el **SQL Editor** de Supabase.
3. Instala dependencias e inicia el servidor:
   ```bash
   npm install
   npm run dev
   ```
4. Inicializa las colecciones de MongoDB Atlas con `npm run seed:mongo` o desde la pestaña **Arquitectura & Seguridad** en `http://localhost:3000`.

## Documentación

- [Documento Técnico completo](docs/DOCUMENTO_TECNICO.md)
- [Guía de Configuración en la Nube y Despliegue en Vercel](docs/GUIA_CONFIGURACION_Y_DESPLIEGUE.md)
