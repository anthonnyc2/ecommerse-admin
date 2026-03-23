/**
 * Formats a number as a currency string in Bolivianos (Bs.).
 * @param amount The number to format
 * @returns A formatted string like "Bs. 1.234,56"
 */
export function formatCurrency(amount: number): string {
  return `Bs. ${amount.toLocaleString("es-BO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
