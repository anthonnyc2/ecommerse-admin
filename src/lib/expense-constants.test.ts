import { describe, it, expect } from "vitest";
import {
  EXPENSE_CATEGORIES,
  PNL_BUCKETS,
  CATEGORY_TO_BUCKET,
  getPnLBucket,
  BUCKET_VENTA,
  BUCKET_ADMIN,
  BUCKET_FINANCIERO,
  BUCKET_IMPUESTOS,
  BUCKET_OTROS,
} from "./expense-constants";

describe("expense-constants", () => {
  it("maps every known category to its confirmed bucket", () => {
    expect(getPnLBucket("Marketing & Publicidad")).toBe(BUCKET_VENTA);
    expect(getPnLBucket("Insumos / Packaging")).toBe(BUCKET_VENTA);
    expect(getPnLBucket("Alquiler / Servicios")).toBe(BUCKET_ADMIN);
    expect(getPnLBucket("Transporte / Envío")).toBe(BUCKET_VENTA);
    expect(getPnLBucket("Software & Suscripciones")).toBe(BUCKET_ADMIN);
    expect(getPnLBucket("Comisiones & Gastos Bancarios")).toBe(BUCKET_FINANCIERO);
    expect(getPnLBucket("Sueldos & Comisiones")).toBe(BUCKET_ADMIN);
    expect(getPnLBucket("Fotografía & Contenido")).toBe(BUCKET_VENTA);
    expect(getPnLBucket("Impuestos & Tasas")).toBe(BUCKET_IMPUESTOS);
    expect(getPnLBucket("Mantenimiento")).toBe(BUCKET_ADMIN);
    expect(getPnLBucket("Viajes & Logística")).toBe(BUCKET_VENTA);
    expect(getPnLBucket("Otros")).toBe(BUCKET_OTROS);
  });

  it("falls back to 'Otros' for unmapped/synthetic categories", () => {
    expect(getPnLBucket("Descuento en Ventas")).toBe(BUCKET_OTROS);
    expect(getPnLBucket("")).toBe(BUCKET_OTROS);
    expect(getPnLBucket("Categoría Manual Vieja")).toBe(BUCKET_OTROS);
  });

  it("has a bucket entry for every EXPENSE_CATEGORIES value", () => {
    EXPENSE_CATEGORIES.forEach((category) => {
      expect(PNL_BUCKETS).toContain(CATEGORY_TO_BUCKET[category]);
    });
  });

  it("keeps EXPENSE_CATEGORIES and CATEGORY_TO_BUCKET keys in sync", () => {
    expect(Object.keys(CATEGORY_TO_BUCKET).sort()).toEqual([...EXPENSE_CATEGORIES].sort());
  });
});
