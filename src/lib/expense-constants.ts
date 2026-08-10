export const EXPENSE_CATEGORIES = [
  "Marketing & Publicidad",
  "Insumos / Packaging",
  "Alquiler / Servicios",
  "Transporte / Envío",
  "Software & Suscripciones",
  "Comisiones & Gastos Bancarios",
  "Sueldos & Comisiones",
  "Fotografía & Contenido",
  "Impuestos & Tasas",
  "Mantenimiento",
  "Viajes & Logística",
  "Otros",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const BUCKET_VENTA = "Gastos de Venta";
export const BUCKET_ADMIN = "Gastos Administrativos";
export const BUCKET_FINANCIERO = "Gastos Financieros";
export const BUCKET_IMPUESTOS = "Impuestos";
export const BUCKET_OTROS = "Otros";

export const PNL_BUCKETS = [
  BUCKET_VENTA,
  BUCKET_ADMIN,
  BUCKET_FINANCIERO,
  BUCKET_IMPUESTOS,
  BUCKET_OTROS,
] as const;

export type PnLBucket = (typeof PNL_BUCKETS)[number];

// Record<ExpenseCategory, PnLBucket> fuerza en compilación que toda categoría
// tenga un bucket asignado — agregar una categoría sin actualizar este mapa falla el build.
export const CATEGORY_TO_BUCKET: Record<ExpenseCategory, PnLBucket> = {
  "Marketing & Publicidad": BUCKET_VENTA,
  "Insumos / Packaging": BUCKET_VENTA,
  "Alquiler / Servicios": BUCKET_ADMIN,
  "Transporte / Envío": BUCKET_VENTA,
  "Software & Suscripciones": BUCKET_ADMIN,
  "Comisiones & Gastos Bancarios": BUCKET_FINANCIERO,
  "Sueldos & Comisiones": BUCKET_ADMIN,
  "Fotografía & Contenido": BUCKET_VENTA,
  "Impuestos & Tasas": BUCKET_IMPUESTOS,
  Mantenimiento: BUCKET_ADMIN,
  "Viajes & Logística": BUCKET_VENTA,
  Otros: BUCKET_OTROS,
};

const UNMAPPED_BUCKET: PnLBucket = BUCKET_OTROS;

// Acepta cualquier string (categorías legacy/editadas a mano en DB, o filas
// sintéticas como "Descuento en Ventas" en GetExpenseStats) sin lanzar error.
export function getPnLBucket(category: string): PnLBucket {
  return (CATEGORY_TO_BUCKET as Record<string, PnLBucket>)[category] ?? UNMAPPED_BUCKET;
}
