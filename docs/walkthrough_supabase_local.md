# Walkthrough: Entorno de Desarrollo Local con Supabase

Hemos configurado un entorno de desarrollo profesional utilizando la CLI de Supabase y Docker. Esto te permite probar cambios en la base de datos de forma segura antes de subirlos a producción.

## 🚀 Estado Actual
- **CLI de Supabase**: Instalado en `admin-rb`.
- **Infraestructura**: Corriendo localmente en Docker.
- **Base de Datos**: Esquema inicial creado y datos semilla cargados.

## 🗝️ Credenciales Locales
Copia estos valores en tu archivo [.env.local](file:///Users/anthonnycrespo/Proyectos/admin-rb/.env.local) de **admin-rb**:

```env
# Variables para Desarrollo Local
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH
SUPABASE_SERVICE_ROLE_KEY=sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz
NEXT_PUBLIC_SUPABASE_BUCKET_NAME=product_images 
# Optimización de Imágenes (true en local, false en producción paga)
NEXT_PUBLIC_UNOPTIMIZED_IMAGES=true
```

> [!TIP]
> El bucket `product_images` ya se crea automáticamente al iniciar Supabase y tiene políticas RLS para permitir la subida desde el admin y lectura pública.

## 🖼️ Imágenes y Optimización
Hemos configurado [next.config.ts](file:///Users/anthonnycrespo/Proyectos/admin-rb/next.config.ts) para que dependa de la variable `NEXT_PUBLIC_UNOPTIMIZED_IMAGES`.
- **En Local:** Ponla en `true` para ver imágenes sin errores de carga.
- **En Producción Paga:** Ponla en `false` para que Next.js use las transformaciones de Supabase y ahorres ancho de banda.

## 🛠️ Herramientas Disponibles
- **Supabase Studio (Dashboard Local)**: [http://127.0.0.1:54323](http://127.0.0.1:54323)
- **Mailpit (Pruebas de Email)**: [http://127.0.0.1:54324](http://127.0.0.1:54324)

## 🔄 Gestión del Entorno
Para gestionar tu entorno local desde la terminal dentro de la carpeta `admin-rb`:

- **Iniciar:** `npx supabase start`
  - Inicia todos los servicios y aplica migraciones.
- **Detener:** `npx supabase stop`
  - La forma **recomendada**. Detiene los servicios de forma ordenada.
- **Reiniciar todo:** `npx supabase db reset`
  - Útil si quieres limpiar la base de datos y empezar de cero con la semilla.

### 🔌 ¿Cómo apagar correctamente?
Tienes dos formas principales de detener el proyecto:

1. **Terminal (Recomendado):** Ejecuta `npx supabase stop`. Esto asegura que Supabase cierre las conexiones de base de datos correctamente y guarde el estado necesario.
2. **Docker Desktop (UI):** Pulsar el botón de "Stop" en el contenedor `supabase_main`. Esto funciona pero es "más brusco" que el comando de la terminal.

> [!IMPORTANT]
> Si Docker se queda colgado o ves errores de "port already in use", la solución definitiva es hacer **Quit** a Docker Desktop desde la barra de menú de Mac y volverlo a abrir.

## ✅ Verificación
1. Entra al [Studio Local](http://127.0.0.1:54323).
2. Verifica que las imágenes se carguen correctamente en el catálogo.
3. ¡Ya tienes un entorno 100% fiel a producción para desarrollar!
