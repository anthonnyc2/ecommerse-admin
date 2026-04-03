import { describe, it, expect } from "vitest";
import { generateProductCode, formatSKU } from "./sku";

describe("SKU Utility", () => {
  describe("generateProductCode", () => {
    it("debe generar un código de exactamente 4 caracteres", () => {
      const code = generateProductCode();
      expect(code).toHaveLength(4);
    });

    it("debe generar solo caracteres alfanuméricos en mayúsculas", () => {
      const code = generateProductCode();
      expect(code).toMatch(/^[A-Z0-9]{4}$/);
    });

    it("debe generar códigos diferentes (aleatoriedad básica)", () => {
      const code1 = generateProductCode();
      const code2 = generateProductCode();
      // Hay una posibilidad ínfima de que sean iguales,
      // pero para un test unitario esto valida la intención.
      expect(code1).not.toBe(code2);
    });
  });

  describe("formatSKU", () => {
    it("debe formatear un SKU completo correctamente", () => {
      const sku = formatSKU("ZAP", "ABCD", "Rojo", "M");
      expect(sku).toBe("ZAPABCD-ROJO-M");
    });

    it("debe manejar color vacío sin dejar guiones extra", () => {
      const sku = formatSKU("ZAP", "ABCD", "", "M");
      expect(sku).toBe("ZAPABCD-M");
    });

    it("debe manejar talla vacía sin dejar guiones extra", () => {
      const sku = formatSKU("ZAP", "ABCD", "Rojo", "");
      expect(sku).toBe("ZAPABCD-ROJO");
    });

    it("debe limpiar espacios adicionales y convertir a mayúsculas", () => {
      const sku = formatSKU("zap", "ABCD", " Azul Marino ", " xl ");
      expect(sku).toBe("ZAPABCD-AZULMARINO-XL");
    });

    it("debe funcionar solo con categoría y código si no hay más atributos", () => {
      const sku = formatSKU("COL", "1234", "", "");
      expect(sku).toBe("COL1234");
    });

    it("debe manejar nombres de categoría en minúsculas convirtiéndolos a mayúsculas", () => {
      const sku = formatSKU("abc", "1234", "rojo", "s");
      expect(sku).toBe("ABC1234-ROJO-S");
    });
  });
});
