# Scripts

Scripts auxiliares para tareas operativas del proyecto.

## Sincronización de datos de producción a local

Hay **tres scripts** que componen el flujo completo. Empieza por el primero; si falla por IPv6, usa el segundo.

### 1. `sync-from-prod.sh` (cuando hay IPv6)

Usa `supabase db dump` con la conexión directa a Postgres. Es el método "blessed" por Supabase y produce dumps rápidos en formato COPY.

```bash
export SUPABASE_PROD_DB_URL="postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres"
./scripts/sync-from-prod.sh
```

**Limitación**: Supabase Free tier expone endpoints **IPv6-only**. Si tu red es IPv4-only, este script falla con errores tipo "no route to host".

### 2. `sync-from-prod-rest.mjs` (workaround para IPv4-only)

Usa la **Data API de Supabase** (HTTPS sobre IPv4) en vez de la conexión directa. Funciona en cualquier red, pero es más lento y no captura la tabla `supabase_migrations` (la generamos nosotros mismos a partir de los archivos locales).

```bash
export SUPABASE_PROD_URL="https://[REF].supabase.co"
export SUPABASE_PROD_SERVICE_ROLE_KEY="sb_secret_..."
node scripts/sync-from-prod-rest.mjs
```

Obtén el service_role key de **Supabase Dashboard → Settings → API**. **No lo commitees**.

### 3. `restore-from-backup.sh` (aplica los dumps a local)

Una vez generado el backup (con cualquiera de los scripts anteriores), usa este wrapper para restaurarlo:

```bash
./scripts/restore-from-backup.sh
```

El wrapper automatiza:

1. Verifica que los backups existan.
2. Inicia el stack local de Supabase si no está corriendo.
3. Obtiene el `DB_URL` correcto vía `supabase status -o env` (puerto **54322**, no 5432).
4. Aplica migrations con `--no-seed`.
5. **TRUNCATE defensivo** de todas las tablas `public.*` (workaround contra bug de Supabase CLI v2.106.0 que carga `seed.sql` pese a `--no-seed`).
6. Carga `data.sql` y `migrations_history.sql`.
7. Imprime conteos de filas para que compares contra producción.

### ⚠️ Sobre `--no-seed` y el bug del CLI

`supabase db reset` corre `seed.sql` por defecto (carga datos de catálogo: categorías, colores, productos base, storage buckets). Esto **colisiona con los INSERTs de producción** (mismos `name` en `categories`/`colors`, pero con UUIDs diferentes — el unique constraint en `name` rechaza el segundo).

Aunque uses `--no-seed`, en **CLI v2.106.0** (la que tienes instalada) **el seed igual se ejecuta**. Esto es un bug conocido. El wrapper trabaja alrededor de esto con un `TRUNCATE` defensivo antes de cargar `data.sql`.

Solución permanente: actualizar a CLI ≥ v2.107.1 (`brew upgrade supabase/tap/supabase`). Mientras tanto, el `TRUNCATE` del wrapper hace el restore robusto independientemente del bug.

### Cuál script usar para el dump

| Caso | Script de dump |
|---|---|
| Tienes IPv6 funcional (la mayoría de ISPs Bolivianos vía tunnel broker, Starlink, etc.) | `sync-from-prod.sh` |
| Red corporativa / VPN / ISP solo IPv4 | `sync-from-prod-rest.mjs` |
| No estás seguro | Corre `sync-from-prod.sh`. Si falla con error de red, fallback a REST. |

Documentación detallada: ver la sección **"Sincronizar datos de producción a local"** en [`docs/architecture/CONTEXT.md`](../docs/architecture/CONTEXT.md).

## `release.sh`

Script interactivo de gestión de versiones. Hace bump de versión semver (`patch`/`minor`/`major`) y push con tags.

```bash
pnpm release
```

(Equivalente a `bash scripts/release.sh`.)
