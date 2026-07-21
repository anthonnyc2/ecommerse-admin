#!/usr/bin/env bash
# restore-from-backup.sh
#
# Aplica los dumps de producción (generados por sync-from-prod.sh o
# sync-from-prod-rest.mjs) a la base de datos local.
#
# Uso:
#   ./scripts/restore-from-backup.sh
#
# Qué hace:
#   1. Verifica que existan los backups en supabase/backups/
#   2. Inicia el stack local de Supabase si no está corriendo
#   3. Aplica migrations (`supabase db reset --no-seed`)
#   4. TRUNCATE defensivo (CLI v2.106.0 puede cargar seed.sql pese a --no-seed)
#   5. Carga data.sql y migrations_history.sql con session_replication_role=replica
#   6. Imprime conteos para validar contra producción
#
# Requisitos:
#   - Haber corrido sync-from-prod.sh o sync-from-prod-rest.mjs antes
#   - Supabase CLI y psql en PATH
#   - Docker corriendo (necesario para `supabase start`)

set -euo pipefail

readonly BACKUP_DIR="supabase/backups"
readonly DATA_FILE="${BACKUP_DIR}/data.sql"
readonly MIGRATIONS_FILE="${BACKUP_DIR}/migrations_history.sql"

log() { printf '\033[1;34m[%s]\033[0m %s\n' "$(date +%H:%M:%S)" "$*" >&2; }
warn() { printf '\033[1;33m[WARN]\033[0m %s\n' "$*" >&2; }
err() { printf '\033[1;31m[ERROR]\033[0m %s\n' "$*" >&2; }

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    err "Comando requerido no encontrado: $1"
    err "$2"
    exit 1
  fi
}

# ---------------------------------------------------------------------------
# Pre-checks
# ---------------------------------------------------------------------------

log "Verificando prerequisitos..."

require_command "supabase" \
  "Instala con: brew install supabase/tap/supabase"

require_command "psql" \
  "macOS: brew install libpq && brew link --force libpq"

if [ ! -f "${DATA_FILE}" ]; then
  err "No se encontró ${DATA_FILE}."
  err "Primero corre sync-from-prod.sh o sync-from-prod-rest.mjs."
  exit 1
fi

if [ ! -f "${MIGRATIONS_FILE}" ]; then
  err "No se encontró ${MIGRATIONS_FILE}."
  err "Primero corre sync-from-prod.sh o sync-from-prod-rest.mjs."
  exit 1
fi

# ---------------------------------------------------------------------------
# Asegurar que el stack local está corriendo
# ---------------------------------------------------------------------------

log "Verificando estado del stack local..."

if ! supabase status >/dev/null 2>&1; then
  log "Stack no está corriendo. Iniciando (puede tardar 1-2 min la primera vez)..."
  if ! supabase start >/dev/null 2>&1; then
    err "No se pudo iniciar el stack. ¿Docker está corriendo?"
    err "Verifica con: docker info"
    exit 1
  fi
fi

# Obtener el DB URL via `supabase status -o env` (formato KEY="value" parseable)
# NOTA: el DB local corre en puerto 54322, NO el estándar 5432.
eval "$(supabase status -o env)"

if [ -z "${DB_URL:-}" ]; then
  err "No se pudo obtener DB_URL de 'supabase status -o env'."
  err "Output recibido:"
  supabase status -o env >&2
  exit 1
fi

log "DB_URL: ${DB_URL}"

# ---------------------------------------------------------------------------
# Reset + load
# ---------------------------------------------------------------------------

log "Aplicando migrations (sin seed.sql para evitar conflicto con data de prod)..."

if ! supabase db reset --no-seed; then
  err "supabase db reset --no-seed falló."
  exit 1
fi

# TRUNCATE defensivo: incluso con --no-seed, en algunas versiones del CLI
# (v2.106.0 confirmado) seed.sql se ejecuta igual. Truncamos todas las tablas
# públicas para garantizar un estado limpio antes de cargar data de prod.
log "Truncando tablas públicas (defensivo contra seed.sql residual)..."

if ! psql "${DB_URL}" -v ON_ERROR_STOP=1 <<'SQL'
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  LOOP
    EXECUTE format('TRUNCATE TABLE public.%I RESTART IDENTITY CASCADE', r.tablename);
  END LOOP;
END $$;
SQL
then
  err "TRUNCATE defensivo falló."
  exit 1
fi

log "Cargando data de producción..."

if ! psql "${DB_URL}" -v ON_ERROR_STOP=1 \
     -c "SET session_replication_role = replica;" \
     -f "${DATA_FILE}"; then
  err "Falló la carga de data.sql."
  err "Posibles causas:"
  err "  - Schema drift entre local y producción"
  err "  - Datos huérfanos por FKs (orden topológico)"
  exit 1
fi

log "Cargando metadata de migrations..."

if ! psql "${DB_URL}" -v ON_ERROR_STOP=1 \
     -f "${MIGRATIONS_FILE}"; then
  err "Falló la carga de migrations_history.sql."
  err "Esto es BEST-EFFORT — la data ya está cargada."
  exit 1
fi

# ---------------------------------------------------------------------------
# Backfill inventory_lots e inventory_lot_allocations
# ---------------------------------------------------------------------------
# La vista collection_roi depende de inventory_lot_allocations. En prod esa
# tabla es poblada por la migration 20260720000003 (que corre durante el reset),
# pero el TRUNCATE defensivo más arriba borra esos datos — y data.sql no los
# incluye (el schema cache de PostgREST no expone estas tablas, así que el
# dump REST las salta).
#
# Solución: si las tablas están vacías pero hay inventory_movements, re-correr
# el bloque del backfill. Es idempotente en cuanto a TRUNCATE previo: vaciamos
# ambas tablas y volvemos a poblar.
log "Backfill de inventory_lots e inventory_lot_allocations (si están vacías)..."

BACKFILL_FILE="$(dirname "$0")/backfill-lots.sql"
if [ ! -f "${BACKFILL_FILE}" ]; then
  warn "No se encontró ${BACKFILL_FILE} — saltando backfill."
else
  # Solo correr si inventory_lots está vacío (sentinel: el dump REST no las
  # trajo, pero las migrations las crearon y el backfill se perdió con el TRUNCATE).
  LOT_COUNT="$(psql "${DB_URL}" -tA -c "SELECT count(*) FROM public.inventory_lots;" 2>/dev/null || echo "0")"
  MOVEMENT_COUNT="$(psql "${DB_URL}" -tA -c "SELECT count(*) FROM public.inventory_movements;" 2>/dev/null || echo "0")"

  if [ "${LOT_COUNT}" -eq 0 ] && [ "${MOVEMENT_COUNT}" -gt 0 ]; then
    # Pre-paso: re-asignar reference_id de RESTOCK movements que apuntan a
    # purchase_orders.id (estado de prod antes del fix del trigger en migration 008).
    # Esto mapea cada (purchase_orders.id, variant_id) al purchase_order_items.id
    # correspondiente, necesario para que el backfill pueda joinear correctamente.
    log "  Re-asignando reference_id de RESTOCK movements huérfanos..."
    if ! psql "${DB_URL}" -v ON_ERROR_STOP=1 <<'SQL'
UPDATE public.inventory_movements im
SET reference_id = poi.id
FROM public.purchase_orders po
JOIN public.purchase_order_items poi
  ON poi.purchase_order_id = po.id
WHERE im.type = 'RESTOCK'
  AND im.reference_id = po.id
  AND poi.variant_id = im.variant_id;
SQL
    then
      err "Re-asignación de reference_id falló."
      exit 1
    fi

    log "  inventory_lots vacío, hay ${MOVEMENT_COUNT} movements — corriendo backfill..."
    if ! psql "${DB_URL}" -v ON_ERROR_STOP=1 -f "${BACKFILL_FILE}"; then
      err "Backfill de lots falló."
      err "La vista collection_roi mostrará 0% hasta que se popule manualmente."
      exit 1
    fi
    log "  ✓ Backfill completado."
  else
    log "  inventory_lots ya tiene ${LOT_COUNT} filas — backfill no necesario."
  fi
fi

# ---------------------------------------------------------------------------
# Validación rápida
# ---------------------------------------------------------------------------

log "Conteo de filas en tablas principales:"

psql "${DB_URL}" -tA -c "
  SELECT '  categories: ' || count(*) FROM public.categories
  UNION ALL SELECT '  colors: ' || count(*) FROM public.colors
  UNION ALL SELECT '  products: ' || count(*) FROM public.products
  UNION ALL SELECT '  customers: ' || count(*) FROM public.customers
  UNION ALL SELECT '  sales: ' || count(*) FROM public.sales
  UNION ALL SELECT '  sale_items: ' || count(*) FROM public.sale_items
  UNION ALL SELECT '  inventory_lots: ' || count(*) FROM public.inventory_lots
  UNION ALL SELECT '  inventory_movements: ' || count(*) FROM public.inventory_movements;
" || warn "No se pudo validar el conteo."

log ""
log "\033[1;32m✓ Restore completado\033[0m"
log ""
log "Próximos pasos:"
log "  - Compara los conteos con producción (Supabase Dashboard)"
log "  - Levanta la app: pnpm dev"
log "  - Para volver a estado limpio: supabase db reset --no-seed && ./scripts/restore-from-backup.sh"
