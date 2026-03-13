/**
 * Centralized constants for product attributes
 */

export const PRODUCT_CATEGORIES = [
  "Blusas",
  "Vestidos",
  "Pantalones",
  "Faldas",
  "Accesorios",
  "Zapatos",
  "Bolso",
  "Conjuntos"
];

export const CATEGORY_CODES: Record<string, string> = {
  "Blusas": "BLU",
  "Vestidos": "VES",
  "Pantalones": "PAN",
  "Faldas": "FAL",
  "Accesorios": "ACC",
  "Zapatos": "ZAP",
  "Bolso": "BOL",
  "Conjuntos": "CON"
};

export const PRODUCT_SIZES = [
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "UNICA"
];

/**
 * Catalog color palette.
 */
export const PRODUCT_COLORS: Record<string, string> = {
  NEGRO: "#000000",
  BLANCO: "#FFFFFF",
  ROJO: "#DC2626",
  AZUL: "#2563EB",
  VERDE: "#16A34A",
  AMARILLO: "#EAB308",
  ROSA: "#EC4899",
  MORADO: "#9333EA",
  NARANJA: "#EA580C",
  GRIS: "#6B7280",
  CAFE: "#92400E",
  BEIGE: "#D4B896",
  TURQUESA: "#14B8A6",
  CELESTE: "#7DD3FC",
  FUCSIA: "#E879F9",
  LILA: "#C084FC",
  VINO: "#7F1D1D",
  GUINDO: "#800040",
  MARINO: "#1E3A8A",
  CREMA: "#FEF3C7",
  DORADO: "#F59E0B",
  PLATEADO: "#D1D5DB",
  CORAL: "#FB7185",
  MENTA: "#6EE7B7",
  LAVANDA: "#DDD6FE",
  PRINT: "animal-print",
};

export function colorLabel(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();
}
