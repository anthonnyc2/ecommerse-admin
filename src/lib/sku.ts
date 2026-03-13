/**
 * Utility functions for SKU generation
 */

const CATEGORY_CODES: Record<string, string> = {
  "Blusas": "BLU",
  "Vestidos": "VES",
  "Pantalones": "PAN",
  "Faldas": "FAL",
  "Accesorios": "ACC",
};

/**
 * Generates a random 4-character product code (Alphanumeric uppercase)
 */
export function generateProductCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Formats a semantic SKU: [CAT][CODE]-[COLOR]-[SIZE]
 */
export function formatSKU(
  categoryName: string,
  productCode: string,
  color: string,
  size: string
): string {
  const cat = CATEGORY_CODES[categoryName] || categoryName.substring(0, 3).toUpperCase();
  const cleanColor = color.trim().toUpperCase().replace(/\s+/g, "");
  const cleanSize = size.trim().toUpperCase().replace(/\s+/g, "");

  let sku = `${cat}${productCode}`;
  
  if (cleanColor) sku += `-${cleanColor}`;
  if (cleanSize) sku += `-${cleanSize}`;
  
  return sku;
}
