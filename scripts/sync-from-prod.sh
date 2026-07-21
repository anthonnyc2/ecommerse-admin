#!/usr/bin/env bash
# sync-from-prod.sh
# Descarga el schema + data de producción de Supabase (Free tier) al entorno local.
#
# Requisitos:
#   - Supabase CLI instalado: https://supabase.com/docs/guides/cli
#   - PostgreSQL client (psql) disponible en PATH
#   - Variable SUPABASE_PROD_DB_URL con el string de conexión directa de prod
#     (NO el pooler): postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres
#
# Uso:
#   export SUPABASE_PROD_DB_URL="postgresql://postgres:..."
#   ./scripts/sync-from-prod.sh
#
# Produce:
#   supabase/backups/data.sql                 (dump de datos de todas las tablas públicas)
#   supabase/backups/migrations_history.sql   (metadata de migrations aplicadas en prod)
#
# Después de ejecutar:
#   ./scripts/restore-from-backup.sh
#
# El wrapper se encarga de: iniciar el stack, aplicar migrations --no-seed,
# obtener el DB_URL correcto (puerto 54322), y cargar data.sql + migrations_history.sql.

set -euo pipefail

readonly BACKUP_DIR="supabase/backups"
readonly DATA_FILE="${BACKUP_DIR}/data.sql"
readonly MIGRATIONS_FILE="${BACKUP_DIR}/migrations_history.sql"
readonly TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

log() { printf '\033[1;34m[%s]\033[0m %s\n' "$(date +%H:%M:%S)" "$*" >&2; }
warn() { printf '\033[1;33m[WARN]\033[0m %s\n' "$*" >&2; }
err() { printf '\033[1;31m[ERROR]\033[0m %s\n' "$*" >&2; }

cleanup() {
  local exit_code=$?
  if [ -n "${TMP_DIR:-}" ] && [ -d "${TMP_DIR}" ]; then
    rm -rf "${TMP_DIR}"
  fi
  exit "${exit_code}"
}
trap cleanup EXIT
trap 'err "Interrupted"; exit 130' INT TERM

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    err "Comando requerido no encontrado: $1"
    err "$2"
    exit 1
  fi
}

require_env() {
  if [ -z "${!1:-}" ]; then
    err "Variable de entorno requerida no definida: $1"
    err "$2"
    exit 1
  fi
}

validate_direct_connection() {
  local url="$1"
  if ! printf '%s' "${url}" | grep -qE ':5432/'; then
    err "El URL no parece usar la conexión DIRECTA (puerto 5432)."
    err "El pooler (puerto 6543) rompe el streaming de COPY."
    err "Obtén el string directo de Supabase Dashboard → Project Settings → Database → Connection string (URI)."
    exit 1
  fi
}

# Detecta si la red del usuario es IPv4-only (Supabase Free tier es IPv6-only).
# Si el handshake inicial falla con errores de red típicos de IPv6, sugiere el script REST.
detect_ipv4_only_network() {
  local host
  host="$(printf '%s' "${SUPABASE_PROD_DB_URL}" | sed -E 's|.*@([^:]+):.*|\1|')"
  if ! command -v host >/dev/null 2>&1 && ! command -v dig >/dev/null 2>&1; then
    return 1
  fi
  local aaaa
  aaaa="$(getent ahosts "${host}" 2>/dev/null | awk '$1 == "::1" || /:/ {print $1; exit}')"
  if [ -z "${aaaa}" ]; then
    warn "DNS no resolvió una dirección IPv6 (AAAA) para ${host}."
    warn "Esto suele indicar que tu red es IPv4-only."
    warn "Supabase Free tier expone endpoints IPv6-only — el dump directo va a fallar."
    warn "Usa sync-from-prod-rest.mjs como alternativa:"
    warn "  SUPABASE_PROD_URL=\"https://[REF].supabase.co\" \\"
    warn "  SUPABASE_PROD_SERVICE_ROLE_KEY=\"...\" \\"
    warn "    node scripts/sync-from-prod-rest.mjs"
    return 0
  fi
  return 1
}

# ---------------------------------------------------------------------------
# Pre-checks
# ---------------------------------------------------------------------------

log "Verificando prerequisitos..."

require_command "supabase" \
  "Instala con: brew install supabase/tap/supabase  (ver https://supabase.com/docs/guides/cli)"

require_command "psql" \
  "psql es parte del cliente PostgreSQL. macOS: brew install libpq && brew link --force libpq"

require_env "SUPABASE_PROD_DB_URL" \
  "Obtén el string directo de Supabase Dashboard → Project Settings → Database → Connection string (URI), y expórtalo:
   export SUPABASE_PROD_DB_URL=\"postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres\""

validate_direct_connection "${SUPABASE_PROD_DB_URL}"

# Detectar y advertir sobre redes IPv4-only.
if detect_ipv4_only_network; then
  log "Continuando de todos modos — si el dump falla, prueba sync-from-prod-rest.mjs."
fi

mkdir -p "${BACKUP_DIR}"
TMP_DIR="$(mktemp -d)"

# ---------------------------------------------------------------------------
# Pre-flight: medir tamaño aproximado y pedir confirmación
# ---------------------------------------------------------------------------

log "Midiendo tamaño aproximado del dataset de prod (esto puede tardar unos segundos)..."

readonly SIZE_QUERY="SELECT pg_size_pretty(sum(pg_total_relation_size(c.oid))) AS total
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public';"

if APPROX_SIZE="$(psql "${SUPABASE_PROD_DB_URL}" -tA -c "${SIZE_QUERY}" 2>/dev/null)"; then
  log "Tamaño aprox del schema public en prod: ${APPROX_SIZE}"
else
  warn "No se pudo medir el tamaño (¿credenciales correctas?). Continuando."
  APPROX_SIZE="(desconocido)"
fi

log ""
log "Esto va a descargar el contenido de TODAS las tablas del schema public de producción."
log "Los archivos quedan en ${BACKUP_DIR}/ (gitignored, no se suben a git)."
log ""
log "Proceder? [y/N]"
read -r confirm

if [ "${confirm}" != "y" ] && [ "${confirm}" != "Y" ]; then
  log "Cancelado por el usuario."
  exit 0
fi

# ---------------------------------------------------------------------------
# Dump data
# ---------------------------------------------------------------------------

log "Volcando data de prod a ${DATA_FILE} (formato COPY, formato rápido)..."
log "  Esto puede tardar varios minutos según el tamaño del dataset."

if ! supabase db dump \
    --data-only \
    --use-copy \
    --db-url "${SUPABASE_PROD_DB_URL}" \
    -f "${DATA_FILE}.unsanitized" \
    > "${TMP_DIR}/dump.log" 2>&1; then
  err "Falló el dump de datos. Salida del comando:"
  cat "${TMP_DIR}/dump.log" >&2
  exit 1
fi

log "Dump completo. Post-procesando..."

# Filtrar líneas que rompen en local (referencias a roles de Supabase Cloud)
# Usa perl para portabilidad macOS/Linux.
perl -i -ne 'print unless /OWNER TO "supabase_admin"|GRANT "postgres" TO "cli_login_postgres"/' \
  "${DATA_FILE}.unsanitized"

mv "${DATA_FILE}.unsanitized" "${DATA_FILE}"

# ---------------------------------------------------------------------------
# Dump supabase_migrations metadata
# ---------------------------------------------------------------------------

log "Volcando metadata de migrations a ${MIGRATIONS_FILE}..."

if ! psql "${SUPABASE_PROD_DB_URL}" \
    --no-psqlrc \
    --set ON_ERROR_STOP=on \
    -c "\copy (SELECT version, name, inserted_at FROM supabase_migrations ORDER BY inserted_at) TO '${MIGRATIONS_FILE}.unsanitized' WITH (FORMAT csv, HEADER true)" \
    > "${TMP_DIR}/migrations.log" 2>&1; then
  err "Falló el dump de supabase_migrations. Salida del comando:"
  cat "${TMP_DIR}/migrations.log" >&2
  exit 1
fi

# Envolver en un script SQL con COPY FROM stdin para que psql lo pueda cargar después
# IMPORTANTE: la tabla real es supabase_migrations.schema_migrations
# (schema supabase_migrations, tabla schema_migrations), NO public.supabase_migrations.
# Columnas: version (PK), statements (text[]), name. NO tiene inserted_at.
{
  printf -- '-- supabase_migrations.schema_migrations history snapshot (%s)\n' "${TIMESTAMP}"
  printf 'BEGIN;\n'
  printf 'SET session_replication_role = replica;\n'
  printf 'CREATE TEMP TABLE _supabase_migrations_import (version text, statements text[], name text);\n'
  printf "\\copy _supabase_migrations_import FROM '${MIGRATIONS_FILE}.unsanitized' WITH (FORMAT csv, HEADER true)\n"
  printf 'INSERT INTO supabase_migrations.schema_migrations (version, statements, name) SELECT version, statements, name FROM _supabase_migrations_import ON CONFLICT (version) DO NOTHING;\n'
  printf 'DROP TABLE _supabase_migrations_import;\n'
  printf 'COMMIT;\n'
} > "${MIGRATIONS_FILE}"

rm -f "${MIGRATIONS_FILE}.unsanitized"

# ---------------------------------------------------------------------------
# Resumen y siguientes pasos
# ---------------------------------------------------------------------------

DATA_SIZE="$(du -h "${DATA_FILE}" | awk '{print $1}')"
MIG_SIZE="$(du -h "${MIGRATIONS_FILE}" | awk '{print $1}')"

cat <<EOF

\033[1;32m✓ Dump completado\033[0m

  Schema public en prod: ${APPROX_SIZE}
  ${DATA_FILE}                ${DATA_SIZE}
  ${MIGRATIONS_FILE}   ${MIG_SIZE}

\033[1;33mPara restaurar localmente, corre:\033[0m

  ./scripts/restore-from-backup.sh

  El wrapper se encarga de todo: iniciar el stack local (si no está corriendo),
  aplicar migrations con --no-seed, y cargar data.sql + migrations_history.sql
  con el DB_URL correcto (puerto 54322, no el 5432 estándar).

\033[1;33mNotas:\033[0m
  - Los archivos viven en ${BACKUP_DIR}/ (gitignored, solo en tu máquina).
  - El bucket 'product_images' NO se sincroniza.
  - 'auth.users' NO se sincroniza — usa cualquier usuario local.
EOF
