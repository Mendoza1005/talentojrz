# Documento Técnico — TalentoJRZ

**Proyecto:** Sistema Integral de Contratación para Empresas en Ciudad Juárez con Foro Comunitario  
**Unidad 3:** Integración de aplicaciones y bases de datos en la nube  
**Estudiante:** Christian Miguel Torres Mendoza (`ITDM11N`)  

---

## 1. Nombre y Descripción del Proyecto

**TalentoJRZ** es una plataforma web full-stack diseñada para conectar empresas industriales, tecnológicas y de servicios en **Ciudad Juárez, Chihuahua** con talento local, integrando dentro del mismo sistema un módulo formal de **Bolsa de Trabajo y Postulaciones** y un **Foro Laboral Comunitario + Portafolios Dinámicos**.

El sistema integra de forma nativa dos motores de bases de datos en la nube con propósitos complementarios:
- **Supabase (PostgreSQL — SQL Relacional):** Almacena la información estructurada, transaccional y normalizada de empresas, vacantes, candidatos y postulaciones.
- **MongoDB Atlas (NoSQL Documental):** Almacena la información flexible y orientada a documentos del foro laboral (publicaciones con arreglos de etiquetas y comentarios embebidos), los portafolios dinámicos de candidatos y la bitácora de auditoría en tiempo real.

---

## 2. Problema que Resuelve

En Ciudad Juárez, la búsqueda de empleo y el reclutamiento en sectores clave (maquiladora/manufactura avanzada, logística IMMEX, TI y servicios) suele estar fragmentado:
1. Los portales de vacantes tradicionales muestran ofertas rígidas, pero carecen de un espacio transparente donde los candidatos puedan consultar dudas reales sobre rutas de transporte hacia parques industriales (Bermúdez, Intermex, Pronaf), rangos salariales, turnos o experiencias de entrevista.
2. Por otro lado, los grupos informales en redes sociales generan conversación, pero pierden el vínculo formal con vacantes verificadas, empresas y seguimiento de postulaciones.

**TalentoJRZ** resuelve esta brecha unificando el proceso formal de contratación (con integridad referencial SQL) y la interacción comunitaria y de portafolios flexibles (con documentos NoSQL) en una sola aplicación web en la nube.

---

## 3. Tecnologías Utilizadas

| Capa | Tecnología | Propósito |
| :--- | :--- | :--- |
| Frontend & UI | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons | Interfaz gráfica web responsiva, intuitiva y con indicadores visuales de origen de datos |
| Backend / API | Next.js Route Handlers (Node.js runtime) | API REST segura en el servidor que aísla las credenciales de ambas bases de datos |
| Base de Datos SQL | Supabase (PostgreSQL en la nube) + `@supabase/supabase-js` | Almacenamiento relacional con PK, FK, restricciones `CHECK` y `UNIQUE` |
| Base de Datos NoSQL | MongoDB Atlas + Driver oficial `mongodb` | Almacenamiento documental BSON, arreglos embebidos e índices |
| Seguridad | Variables de entorno (`.env.local` / Vercel Secrets), RLS en Supabase, TLS | Protección de credenciales fuera del repositorio Git y del navegador |
| Despliegue y Control de Versiones | GitHub + Vercel | Control de código fuente y despliegue continuo en la nube |

---

## 4. Diagrama de Arquitectura de la Aplicación

```mermaid
flowchart LR
    U[Usuario / Navegador Web] -->|HTTPS| FE[Frontend React / Next.js UI]
    FE -->|Fetch /api/*| API[Next.js API Routes - Servidor Node.js]

    subgraph Seguridad[Variables de Entorno en Servidor]
        ENV1[SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY]
        ENV2[MONGODB_URI + MONGODB_DB_NAME]
    end

    API -.-> Seguridad
    API -->|HTTPS PostgREST + TLS| SUPA[(Supabase PostgreSQL - SQL)]
    API -->|mongodb+srv TLS Pool| MONGO[(MongoDB Atlas - NoSQL)]

    subgraph SQL_Tablas[Tablas Relacionales SQL]
        T1[empresas]
        T2[vacantes]
        T3[candidatos]
        T4[postulaciones]
    end

    subgraph NoSQL_Colecciones[Colecciones Documentales NoSQL]
        C1[foro_publicaciones]
        C2[perfiles_extendidos]
        C3[auditoria_eventos]
    end

    SUPA --- SQL_Tablas
    MONGO --- NoSQL_Colecciones
```

---

## 5. Diseño de las Bases de Datos

### 5.1 Base de Datos Relacional en Supabase (PostgreSQL)

Definida en [database/supabase_schema.sql](../database/supabase_schema.sql):

1. **`empresas`**:
   - `id` (`BIGINT IDENTITY PRIMARY KEY`), `nombre`, `sector`, `parque_industrial`, `direccion`, `descripcion_empresa`, `latitud`, `longitud`, `rfc` (`UNIQUE`), `correo_contacto` (`UNIQUE`), `telefono`, `verificada`, `created_at`.
2. **`candidatos`**:
   - `id` (`BIGINT IDENTITY PRIMARY KEY`), `nombre_completo`, `correo` (`UNIQUE`), `telefono`, `colonia_zona`, `especialidad`, `nivel_ingles`, `anios_experiencia`, `created_at`.
3. **`vacantes`**:
   - `id` (`BIGINT IDENTITY PRIMARY KEY`), `empresa_id` (`FK -> empresas.id`), `titulo`, `descripcion`, `requisitos`, `modalidad`, `tipo_contrato`, `salario_mensual`, `estado`, `fecha_publicacion`.
4. **`postulaciones`**:
   - `id` (`BIGINT IDENTITY PRIMARY KEY`), `vacante_id` (`FK -> vacantes.id`), `candidato_id` (`FK -> candidatos.id`), `estado`, `mensaje_presentacion`, `fecha_postulacion`, `UNIQUE(vacante_id, candidato_id)`.
5. **`usuarios`**:
   - `id` (`BIGINT IDENTITY PRIMARY KEY`), `correo` (`UNIQUE`), `password_hash` (`scrypt`), `rol` (`admin | empresa | candidato`), `nombre_mostrar`, `empresa_id` (`FK nullable`), `candidato_id` (`FK nullable`), `activo`, `created_at`.

### 5.2 Base de Datos NoSQL en MongoDB Atlas (`talentojrz`)

1. **`foro_publicaciones`**:
   - `_id`, `titulo`, `contenido`, `categoria`, `autor_nombre`, `autor_rol`, `etiquetas`, `empresa_id_sql`, `vacante_id_sql`, `votos_utiles`, `comentarios` (arreglos embebidos), `created_at`, `updated_at`.
2. **`perfiles_extendidos`**:
   - `_id`, `candidato_id_sql` (índice único), `resumen_profesional`, `habilidades`, `certificaciones`, `disponibilidad_turnos`, `enlace_portafolio`, `updated_at`.
3. **`mensajes_directos`**:
   - `_id`, `empresa_id_sql`, `empresa_nombre`, `candidato_id_sql`, `candidato_nombre`, `vacante_id_sql`, `remitente_rol`, `asunto`, `contenido`, `leido`, `created_at`.
4. **`auditoria_eventos`**:
   - `_id`, `origen_bd` (`Supabase | MongoDB | Híbrido`), `accion`, `detalle`, `timestamp`.

---

## 6. Métodos de Conexión y Seguridad Implementados

1. **Aislamiento en servidor (Backend-for-Frontend):** Todo acceso a Supabase y MongoDB ocurre únicamente dentro de los Route Handlers (`/app/api/*`). El navegador nunca recibe la cadena `MONGODB_URI` ni las llaves privadas de Supabase.
2. **Conexión a Supabase ([lib/supabase.ts](../lib/supabase.ts)):** Utiliza el cliente oficial `@supabase/supabase-js` sobre HTTPS/TLS con `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. Al usar `persistSession: false` en el servidor y activar **Row Level Security (RLS)** en las 4 tablas SQL, ninguna petición pública directa sin autorización puede acceder a la base de datos.
3. **Conexión a MongoDB Atlas ([lib/mongodb.ts](../lib/mongodb.ts)):** Utiliza el driver oficial `mongodb` con protocolo seguro `mongodb+srv://` (TLS obligatorio) y reutilización de pool de conexiones en `globalThis._mongoClientPromise` para evitar agotamiento de sockets en entornos serverless.
4. **Protección de credenciales:** El archivo `.gitignore` bloquea cualquier archivo `.env*` (excepto `.env.example`), evitando fugas de contraseñas en GitHub.

---

## 7. Explicación de la Integración y Criterio de Selección

### ¿Cómo identifica la aplicación qué información va en cada base de datos?
En toda la interfaz gráfica se muestran etiquetas identificadoras (`Supabase SQL` en esmeralda, `MongoDB NoSQL` en verde azulado y `Híbrido SQL + NoSQL` en índigo), además de un panel de **Arquitectura & Seguridad** que consulta `/api/health` para mostrar latencia y conteo en vivo por tabla y colección.

### ¿Por qué se eligió cada tecnología?
- **Supabase (SQL)** se eligió para **Empresas, Vacantes, Candidatos y Postulaciones** porque son entidades altamente estructuradas donde se requiere integridad referencial estricta (no puede existir una vacante sin empresa ni una postulación sin candidato/vacante), validación monetaria en salarios y control de duplicados (`UNIQUE(vacante_id, candidato_id)`).
- **MongoDB Atlas (NoSQL)** se eligió para **Foro Comunitario, Portafolios Dinámicos y Auditoría** porque cada publicación almacena un arreglo embebido variable de comentarios y etiquetas, cada candidato tiene habilidades y certificaciones distintas sin esquema rígido, y la bitácora registra payloads JSON heterogéneos a alta velocidad.

### Funcionalidades Híbridas Implementadas (`/api/integracion/expediente` y `/api/foro`)
1. **Vista Empresa 360°:** Consulta la empresa y sus vacantes desde Supabase y, usando `empresa_id_sql`, recupera y permite publicar discusiones del foro en MongoDB Atlas vinculadas a esa empresa.
2. **Expediente de Candidato 360°:** Une los datos base y postulaciones de Supabase con el portafolio dinámico de MongoDB (`perfiles_extendidos` por `candidato_id_sql`).
3. **Alta Híbrida Simultánea:** Registra un candidato en Supabase y, con el `id` generado por PostgreSQL, inserta automáticamente su documento de habilidades y turnos en MongoDB Atlas, dejando rastro en `auditoria_eventos`.
4. **Eliminación sincronizada:** Al eliminar un candidato en Supabase (`DELETE /api/candidatos/[id]`), también se elimina su perfil extendido asociado en MongoDB Atlas.

---

## 8. Evidencias y Enlaces de Entrega

> **Nota para el estudiante:** Completa esta sección con tus capturas reales antes de exportar a PDF.

- **Repositorio de GitHub:** https://github.com/Mendoza1005/talentojrz
- **Aplicación desplegada en la nube (Vercel):** https://talentojrz.vercel.app/
- **Capturas de pantalla sugeridas para anexar:**
  1. Dashboard principal mostrando ambos indicadores `Supabase: Online` y `MongoDB Atlas: Online` en la pestaña **Arquitectura & Seguridad**.
  2. Pestaña **Integración 360°** mostrando una empresa de Ciudad Juárez (Supabase) junto con sus hilos del foro (MongoDB) y un registro de **Alta Híbrida Simultánea**.
  3. Operación CRUD en **Bolsa de Trabajo (Supabase SQL)** y evidencia de las tablas y filas en el panel de **Supabase**.
  4. Operación CRUD en **Foro & Portafolios (MongoDB NoSQL)** (hilo + comentario embebido) y evidencia de las colecciones y documentos en **MongoDB Atlas**.
