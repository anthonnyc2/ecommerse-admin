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
 * Formats a number as a currency string.
 * @param amount The number to format
 * @param currency The currency code (default: "BOB")
 * @returns A formatted currency string
 */
export function formatCurrency(amount: number, currency: string = "BOB"): string {
  if (currency === "USD") {
    return `$${amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  if (currency === "EUR") {
    return `€${amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  // Default to Bolivianos (Bs.)
  return `Bs. ${formatNumber(amount)}`;
}
