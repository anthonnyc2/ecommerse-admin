import { toZonedTime, formatInTimeZone } from "date-fns-tz";
import { startOfDay, endOfDay, startOfMonth, endOfMonth } from "date-fns";

export const TIMEZONE = "America/Caracas";
const ISO_DATE_FORMAT = "yyyy-MM-dd";
const ISO_DATETIME_FORMAT = "yyyy-MM-dd'T'HH:mm:ssXXX";

/**
 * Formats a date string or Date object into DD/MM/YYYY format
 */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TIMEZONE,
  });
}

/**
 * Returns the current date in the target timezone as YYYY-MM-DD
 */
export function getCurrentZonedDate(): string {
  return formatInTimeZone(new Date(), TIMEZONE, ISO_DATE_FORMAT);
}

/**
 * Simple date helpers for client-side date picker presets.
 * Returns YYYY-MM-DD strings without timezone conversion.
 * Uses noon to avoid midnight crossing issues.
 */
export function getSimpleDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getSimpleStartOfMonth(date: Date = new Date()): string {
  return getSimpleDate(date.getFullYear(), date.getMonth(), 1);
}

export function getSimpleEndOfMonth(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  return getSimpleDate(year, month, lastDay);
}

export function getSimpleStartOfDay(date: Date = new Date()): string {
  return getSimpleDate(date.getFullYear(), date.getMonth(), date.getDate());
}

export function getSimpleEndOfDay(date: Date = new Date()): string {
  return getSimpleDate(date.getFullYear(), date.getMonth(), date.getDate());
}

export function getSimpleStartOfYear(date: Date = new Date()): string {
  return getSimpleDate(date.getFullYear(), 0, 1);
}

export function getSimpleEndOfYear(date: Date = new Date()): string {
  return getSimpleDate(date.getFullYear(), 11, 31);
}

export function getSimpleSubDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result;
}

export function getSimpleSubMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() - months);
  return result;
}

/**
 * Returns the first and last day of the current month as YYYY-MM-DD strings,
 * computed in the business timezone (TIMEZONE) rather than the server's
 * system clock — otherwise a server running in UTC rolls over to next month
 * up to 4h early (during the last evening of the month in TIMEZONE).
 */
export function getCurrentMonthRange(): { start: string; end: string } {
  const zonedNow = toZonedTime(new Date(), TIMEZONE);
  return {
    start: getSimpleStartOfMonth(zonedNow),
    end: getSimpleEndOfMonth(zonedNow),
  };
}

/**
 * Returns the start of the day in the target timezone as ISO string with offset
 */
export function getZonedStartOfDay(date: Date = new Date()): string {
  const zoned = toZonedTime(date, TIMEZONE);
  const start = startOfDay(zoned);
  return formatInTimeZone(start, TIMEZONE, ISO_DATETIME_FORMAT);
}

/**
 * Returns the end of the day in the target timezone as ISO string with offset
 */
export function getZonedEndOfDay(date: Date = new Date()): string {
  const zoned = toZonedTime(date, TIMEZONE);
  const end = endOfDay(zoned);
  return formatInTimeZone(end, TIMEZONE, ISO_DATETIME_FORMAT);
}

/**
 * Returns the start of the month in the target timezone as ISO string with offset
 */
export function getZonedStartOfMonth(date: Date = new Date()): string {
  const zoned = toZonedTime(date, TIMEZONE);
  const start = startOfMonth(zoned);
  return formatInTimeZone(start, TIMEZONE, ISO_DATETIME_FORMAT);
}

/**
 * Returns the end of the month in the target timezone as ISO string with offset
 */
export function getZonedEndOfMonth(date: Date = new Date()): string {
  const zoned = toZonedTime(date, TIMEZONE);
  const end = endOfMonth(zoned);
  return formatInTimeZone(end, TIMEZONE, ISO_DATETIME_FORMAT);
}

/**
 * Helper to get YYYY-MM-DD from any date in the target timezone
 */
export function formatToZonedISODate(date: Date): string {
  return formatInTimeZone(date, TIMEZONE, ISO_DATE_FORMAT);
}
