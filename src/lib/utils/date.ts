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
