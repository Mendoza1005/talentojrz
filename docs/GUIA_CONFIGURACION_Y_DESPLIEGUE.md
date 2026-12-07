# Guía Paso a Paso: Configuración en la Nube, Pruebas y Despliegue

Sigue estos 5 pasos en orden para dejar **TalentoJRZ** funcionando con tus cuentas gratuitas de **Supabase**, **MongoDB Atlas**, **GitHub** y **Vercel**.

---

## Paso 1: Configurar Supabase (PostgreSQL SQL)

1. Entra a [https://supabase.com](https://supabase.com) e inicia sesión (puedes usar tu cuenta de GitHub).
2. Haz clic en **New Project**, elige un nombre (ej. `talentojrz-sql`), crea una contraseña segura para la base de datos y selecciona una región cercana (ej. `US West` o `US East`).
3. Una vez creado el proyecto, en el menú lateral izquierdo entra a **SQL Editor** → **New query**.
4. Copia todo el contenido del archivo [`database/supabase_schema.sql`](../database/supabase_schema.sql), pégalo en el editor y presiona **Run**.
   - Esto creará las 4 tablas (`empresas`, `candidatos`, `vacantes`, `postulaciones`), sus llaves foráneas, RLS y datos iniciales de Ciudad Juárez.
5. Ve a **Table Editor** para verificar que las 4 tablas y sus registros iniciales aparecen correctamente (toma captura de pantalla para tu evidencia).
6. Para obtener tus credenciales en la interfaz actual de Supabase:
   - **Project URL (`SUPABASE_URL`)**: Ve a **Project Settings (ícono de engrane)** → **Data API** (en la sección *Integrations*) y copia la **Project URL** (`https://<tu-id>.supabase.co`, sin `/rest/v1`).
   - **Clave privada de servidor (`SUPABASE_SERVICE_ROLE_KEY`)**: Ve a **Project Settings** → **API Keys** y copia la clave de **Secret keys** (`sb_secret_...`), o bien haz clic en **View legacy API keys** y revela la clave `service_role`.

---

## Paso 2: Configurar MongoDB Atlas (NoSQL)

1. Entra a [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) e inicia sesión.
2. Crea un clúster gratuito **M0 (Free)** (ej. `Cluster0`).
3. En **Database Access** (menú izquierdo):
   - Crea un usuario de base de datos (ej. `talentojrz_app`) con una contraseña segura (evita caracteres especiales como `@` o `#` para no tener que codificarlos en la URL) y rol **Read and write to any database**.
4. En **Network Access** (menú izquierdo):
   - Haz clic en **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`). Esto es necesario para que **Vercel** pueda conectarse desde la nube.
5. En **Database** → haz clic en **Connect** → **Drivers** (Node.js) y copia la cadena de conexión (`mongodb+srv://...`). Reemplaza `<db_password>` por la contraseña del usuario que creaste.

---

## Paso 3: Configurar `.env.local` y Probar en Local

1. En la carpeta `talentojrz`, crea el archivo `.env.local` copiando `.env.example`:
   ```powershell
   Copy-Item .env.example .env.local
   ```
2. Abre `.env.local` y pega tus valores reales de `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y `MONGODB_URI` (deja `MONGODB_DB_NAME=talentojrz`).
3. Inicia la aplicación:
   ```powershell
   npm run dev
   ```
4. Abre `http://localhost:3000` en tu navegador:
   - Ve a la pestaña **Arquitectura & Seguridad** y verifica que **Supabase** y **MongoDB Atlas** aparezcan en verde (`Online`).
   - Haz clic en **"Cargar Datos Iniciales en MongoDB"** (o ejecuta `npm run seed:mongo` en consola) para crear las colecciones `foro_publicaciones`, `perfiles_extendidos` y `auditoria_eventos` con datos iniciales de Ciudad Juárez.
5. Prueba crear, editar y eliminar registros en **Bolsa de Trabajo**, **Foro & Portafolios** e **Integración 360°**.

---

## Paso 4: Subir el Código a GitHub (Sin Credenciales)

1. Verifica que `.env.local` esté ignorado ejecutando dentro de `talentojrz`:
   ```powershell
   git status
   ```
   *(Asegúrate de que `.env.local` NO aparezca en la lista de archivos a subir; solo debe aparecer `.env.example`).*
2. Crea un repositorio nuevo en GitHub (ej. `talentojrz-u3`).
3. Haz commit y push:
   ```powershell
   git add .
   git commit -m "Proyecto U3 TalentoJRZ: integracion Supabase SQL y MongoDB Atlas"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/talentojrz-u3.git
   git push -u origin main
   ```

---

## Paso 5: Desplegar en la Nube con Vercel

1. Entra a [https://vercel.com](https://vercel.com) con tu cuenta de GitHub.
2. Haz clic en **Add New...** → **Project** e importa tu repositorio `talentojrz-u3`.
3. Antes de presionar Deploy, abre la sección **Environment Variables** y agrega las 4 variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `MONGODB_URI`
   - `MONGODB_DB_NAME` = `talentojrz`
4. Presiona **Deploy**. En ~1 minuto tendrás tu URL pública en la nube (ej. `https://talentojrz-u3.vercel.app`) lista para demostrar el proyecto y tomar las capturas finales.
