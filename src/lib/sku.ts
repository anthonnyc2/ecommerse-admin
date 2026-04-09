/**
 * Utility functions for SKU generation
 */

/**
 * Generates a random 4-character product code (Alphanumeric uppercase)
 */
export function generateProductCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const array = new Uint32Array(4);
  crypto.getRandomValues(array);

  let result = "";
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(array[i] % chars.length);
  }
  return result;
}

/**
 * Formats a semantic SKU: [CAT][CODE]-[COLOR]-[SIZE]
 */
export function formatSKU(
  categoryCode: string,
  productCode: string,
  color: string,
  size: string,
): string {
  const cat = categoryCode.toUpperCase();
  const cleanColor = color.trim().toUpperCase().replace(/\s+/g, "");
  const cleanSize = size.trim().toUpperCase().replace(/\s+/g, "");

  let sku = `${cat}${productCode}`;

  if (cleanColor) sku += `-${cleanColor}`;
  if (cleanSize) sku += `-${cleanSize}`;

  return sku;
}
