import { CurrencyType } from "@/core/domain/entities/Account";

export function convertToBob(
  amount: number,
  currency: CurrencyType,
  exchangeRate?: number | null,
): number {
  if (currency === "BOB") return amount;
  return amount * (exchangeRate ?? 0);
}

export function toISODate(d: Date): string {
  return d.toISOString().split("T")[0];
}

export function computePreviousPeriod(
  startDate: string,
  endDate: string,
): { previousStart: string; previousEnd: string } {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const durationMs = end.getTime() - start.getTime();
  const previousEnd = new Date(start.getTime() - 1);
  const previousStart = new Date(previousEnd.getTime() - durationMs);
  return {
    previousStart: toISODate(previousStart),
    previousEnd: toISODate(previousEnd),
  };
}

export function delta(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / Math.abs(previous)) * 100;
}
