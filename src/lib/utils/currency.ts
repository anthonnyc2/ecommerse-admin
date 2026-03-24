/**
 * Formats a number with Venezuelan locale (dot for thousands, comma for decimals).
 * @param amount The number to format
 * @param decimals Number of decimal places (default: 2)
 * @returns A formatted string like "1.234,56"
 */
export function formatNumber(amount: number, decimals = 2): string {
  return amount.toLocaleString("es-BO", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Formats a number as a currency string in Bolivianos (Bs.).
 * @param amount The number to format
 * @returns A formatted string like "Bs. 1.234,56"
 */
export function formatCurrency(amount: number): string {
  return `Bs. ${formatNumber(amount)}`;
}
