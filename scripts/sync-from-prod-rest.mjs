#!/Users/anthonnycrespo/.nvm/versions/node/v24.13.1/bin/node
// sync-from-prod-rest.mjs
//
// NOTE sobre el shebang: usamos la ruta absoluta a Node 24 (no `#!/usr/bin/env node`)
// porque el SDK de Supabase requiere WebSocket nativo (Node >= 22). En macOS con nvm
// el PATH por defecto apunta a Node 20 y el env shebang no lo override.
//
// Si cambiás de versión Node vía `nvm use`, actualizá este shebang.
//
// Workaround para Supabase Free tier (IPv6-only en conexiones directas):
// Exporta data de producción vía Data API (PostgREST) usando HTTPS sobre IPv4.
//
// Cuándo usar este script en vez de sync-from-prod.sh:
//   - Tu red es IPv4-only y no puedes conectarte al puerto 5432/6543.
//   - El script bash falla con errores de tipo "no route to host" o "connection timeout".
//
// Requisitos:
//   - Node >= 22 (para WebSocket nativo que requiere el SDK de Supabase)
//   - SUPABASE_PROD_URL: https://[REF].supabase.co (NO la connection string de Postgres)
//   - SUPABASE_PROD_SERVICE_ROLE_KEY: de Supabase Dashboard → Settings → API
//
// Uso:
//   nvm use 24.13.1    # o cualquier Node >= 22
//   export SUPABASE_PROD_URL="https://akwwunmxgzlomomqrcmm.supabase.co"
//   export SUPABASE_PROD_SERVICE_ROLE_KEY="sb_secret_..."
//   node scripts/sync-from-prod-rest.mjs
//
// Produce:
//   supabase/backups/data.sql                (INSERT statements, todas las tablas públicas)
//   supabase/backups/migrations_history.sql  (stub de supabase_migrations)
//
// Limitaciones conocidas:
//   - La tabla supabase_migrations.schema_migrations no está expuesta vía REST API.
//     Generamos un stub a partir de los archivos locales de supabase/migrations/.
//   - El bucket de Storage NO se sincroniza.
//   - auth.users NO se sincroniza.
//   - Tablas nuevas que aún no estén en el schema cache de PostgREST pueden
//     dar 404. Solución: recargar el cache desde Supabase Dashboard → API
//     → "Reload schema cache", o esperar unos minutos.
//
// IMPORTANTE: al restaurar, usa `supabase db reset --no-seed`.

import { createClient } from "@supabase/supabase-js";
import { mkdirSync, writeFileSync, readdirSync } from "node:fs";

const SUPABASE_URL = process.env.SUPABASE_PROD_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_PROD_SERVICE_ROLE_KEY;
const BACKUP_DIR = "supabase/backups";
const PAGE_SIZE = 1000;

// Tablas en orden topológico (FKs padres primero).
// Crítico para que INSERTs no fallen por foreign key violations durante el restore.
const TABLES = [
  // Catálogo y referencias
  "categories",
  "colors",
  "collections",
  "products",
  "product_variants",
  "product_images",
  // Inventario
  "inventory",
  "inventory_movements",
  "inventory_lots",
  "inventory_lot_allocations",
  // Compras
  "purchase_orders",
  "purchase_order_items",
  // Finanzas
  "financial_accounts",
  "financial_transactions",
  "expenses",
  // Clientes y ventas
  "customers",
  "sales",
  "sale_items",
  "payments",
  // Bot de WhatsApp
  "whatsapp_auth",
  "chat_history",
  "bot_events",
  "bot_settings",
];

// Columnas que son text[] (postgres array literal) y NO jsonb.
// Para todas las demás columnas con valores de tipo array,
// serializamos como JSON (correcto para jsonb columns).
// Cuando agregues una nueva columna text[], añádela aquí.
const KNOWN_ARRAY_COLUMNS = new Set([
  "sales.tags",
]);

// ---------------------------------------------------------------------------
// Logging
// ---------------------------------------------------------------------------

const log = (...args) => console.log(...args);
const warn = (...args) => console.warn("\x1b[1;33m[WARN]\x1b[0m", ...args);
const err = (...args) => console.error("\x1b[1;31m[ERROR]\x1b[0m", ...args);

// ---------------------------------------------------------------------------
// Value escaping
// ---------------------------------------------------------------------------

function escapeString(s) {
  return s.replace(/\\/g, "\\\\").replace(/'/g, "''");
}

function formatPgArray(value) {
  if (value.length === 0) return "'{}'";
  const items = value.map((v) => {
    if (v === null) return "NULL";
    if (typeof v === "number") return String(v);
    if (typeof v === "boolean") return v ? "true" : "false";
    return `"${escapeString(String(v)).replace(/"/g, '\\"')}"`;
  });
  return `'{${items.join(",")}}'`;
}

function escapeValue(value, columnName, tableName) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "NULL";
  }
  if (typeof value === "bigint") return String(value);

  // Arrays: si la columna es text[] conocida, usar postgres array literal.
  // Si no, asumir jsonb y serializar como JSON.
  if (Array.isArray(value)) {
    if (columnName && KNOWN_ARRAY_COLUMNS.has(`${tableName}.${columnName}`)) {
      return formatPgArray(value);
    }
    return `'${escapeString(JSON.stringify(value))}'::jsonb`;
  }

  if (typeof value === "string") {
    // Detectar strings que parecen JSON para preservar tipo jsonb
    if (
      (value.startsWith("{") && value.endsWith("}")) ||
      (value.startsWith("[") && value.endsWith("]"))
    ) {
      try {
        JSON.parse(value);
        return `'${escapeString(value)}'::jsonb`;
      } catch {
        // No es JSON válido, tratar como string
      }
    }
    return `'${escapeString(value)}'`;
  }
  if (typeof value === "object") {
    return `'${escapeString(JSON.stringify(value))}'::jsonb`;
  }
  return `'${escapeString(String(value))}'`;
}

// ---------------------------------------------------------------------------
// Table dump
// ---------------------------------------------------------------------------

async function dumpTable(supabase, table) {
  let columns = null;
  let totalRows = 0;
  const lines = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      throw new Error(error.message);
    }
    if (!data || data.length === 0) break;

    if (!columns) {
      columns = Object.keys(data[0]);
    }

    for (const row of data) {
      const values = columns.map((c) => escapeValue(row[c], c, table));
      // ON CONFLICT DO NOTHING hace el restore idempotente:
      // si una fila ya existe (PK, unique constraint), se skipea en vez de fallar.
      lines.push(
        `INSERT INTO public.${table} (${columns.join(", ")}) VALUES (${values.join(", ")}) ON CONFLICT DO NOTHING;`,
      );
      totalRows++;
    }

    if (data.length < PAGE_SIZE) break;
  }

  return { lines, totalRows, columns: columns || [] };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    err("Faltan variables de entorno:");
    err("  SUPABASE_PROD_URL (ej: https://akwwunmxgzlomomqrcmm.supabase.co)");
    err("  SUPABASE_PROD_SERVICE_ROLE_KEY (de Supabase Dashboard → Settings → API)");
    process.exit(1);
  }

  log(`[INFO] Conectando a ${SUPABASE_URL} via REST API...`);

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  mkdirSync(BACKUP_DIR, { recursive: true });

  const timestamp = new Date().toISOString();
  const dataLines = [
    "-- Production data dump via Supabase REST API",
    `-- Generated: ${timestamp}`,
    "-- Workaround para Supabase Free tier (IPv6-only en conexiones directas).",
    "-- Fuente: https://supabase.com/docs/guides/api",
    "",
    "SET session_replication_role = replica;",
    "BEGIN;",
    "",
  ];

  let grandTotal = 0;
  let failedTables = [];

  for (const table of TABLES) {
    process.stdout.write(`  ${table}... `);
    try {
      const { lines, totalRows, columns } = await dumpTable(supabase, table);
      if (totalRows > 0) {
        dataLines.push(`-- ${table} (${columns.length} cols, ${totalRows} rows)`);
        dataLines.push(...lines);
        dataLines.push("");
      } else {
        dataLines.push(`-- ${table} (empty)`);
      }
      grandTotal += totalRows;
      console.log(`${totalRows} rows`);
    } catch (e) {
      console.log(`FAILED: ${e.message}`);
      failedTables.push({ table, error: e.message });
      dataLines.push(`-- ${table}: ERROR - ${e.message}`);
    }
  }

  dataLines.push("COMMIT;");
  dataLines.push("RESET session_replication_role;");

  const dataFile = `${BACKUP_DIR}/data.sql`;
  writeFileSync(dataFile, dataLines.join("\n") + "\n");

  log("");
  log(`\x1b[1;32m✓ Dump completo: ${grandTotal} filas en ${dataFile}\x1b[0m`);

  if (failedTables.length > 0) {
    warn(`${failedTables.length} tabla(s) fallaron:`);
    for (const { table, error } of failedTables) {
      warn(`  - ${table}: ${error}`);
    }
  }

  // -------------------------------------------------------------------------
  // migrations_history stub
  // -------------------------------------------------------------------------
  // Schema real: supabase_migrations.schema_migrations (NO public.supabase_migrations).
  // Columnas: version text PK, statements text[] nullable, name text nullable.
  // Esto lo crea automáticamente el CLI de Supabase en `supabase db reset`.
  // NO insertamos `inserted_at` porque la columna no existe en este CLI.
  const migrationsLines = [
    "-- supabase_migrations.schema_migrations history (BEST-EFFORT)",
    `-- Generated: ${timestamp}`,
    "",
    "-- La tabla supabase_migrations no está expuesta via REST API.",
    "-- Después de cargar data.sql, marca las migrations conocidas como aplicadas.",
    "-- Schema real: supabase_migrations.schema_migrations",
    "-- Columnas: version (PK), statements (text[]), name",
    "",
    "SET session_replication_role = replica;",
    "BEGIN;",
    "",
  ];

  try {
    const migrationFiles = readdirSync("supabase/migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort();
    for (const file of migrationFiles) {
      const version = file.substring(0, 14);
      const name = file.replace(/\.sql$/, "");
      migrationsLines.push(
        `INSERT INTO supabase_migrations.schema_migrations (version, statements, name) VALUES ('${version}', '{}', '${name}') ON CONFLICT (version) DO NOTHING;`,
      );
    }
  } catch {
    warn("No se pudo leer supabase/migrations/, omitiendo INSERTs.");
  }

  migrationsLines.push("");
  migrationsLines.push("COMMIT;");
  migrationsLines.push("RESET session_replication_role;");

  const migrationsFile = `${BACKUP_DIR}/migrations_history.sql`;
  writeFileSync(migrationsFile, migrationsLines.join("\n") + "\n");

  log(`✓ ${migrationsFile} (stub con INSERTs de migrations conocidas)`);

  // -------------------------------------------------------------------------
  // Instrucciones finales
  // -------------------------------------------------------------------------
  log("");
  log("\x1b[1;33mPara restaurar localmente:\x1b[0m");
  log("  ./scripts/restore-from-backup.sh");
  log("");
  log("  El wrapper se encarga de: iniciar el stack, aplicar migrations --no-seed,");
  log("  y cargar data.sql + migrations_history.sql con el DB_URL correcto.");
  log("  (El puerto local es 54322, no el 5432 estándar — no lo hardcodees.)");
}

main().catch((e) => {
  err(e.message);
  if (e.stack) console.error(e.stack);
  process.exit(1);
});