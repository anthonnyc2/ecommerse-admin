import Papa from "papaparse";
import { ParsedCustomer } from "@/app/(admin)/customers/actions";

/**
 * Cleans a name by removing multiple spaces and special characters,
 * preserving common accented characters in Spanish.
 */
export function cleanName(raw: string): string {
  const withSpaces = raw.replace(/\s+/g, " ").trim();
  return withSpaces.replace(/[^a-zA-Z0-9\sñÑáéíóúÁÉÍÓÚ]/g, "").trim();
}

/**
 * Extracts and cleans the first valid phone number from a list of strings.
 * Handles the Google Contacts separator ':::' and removes parentheses, spaces, and hyphens.
 */
export function cleanPhone(phoneValues: (string | undefined | null)[]): string {
  for (const p of phoneValues) {
    if (p?.trim()) {
      // Google Contacts often adds metadata after ':::'
      let phone = p.split(":::")[0].trim();
      // Remove parenthesis, spaces, and hyphens
      phone = phone.replace(/[\(\)\s-]/g, "");
      if (phone) return phone;
    }
  }
  return "";
}

/**
 * Processes a CSV string in Google Contacts format and transforms it into
 * an array of ParsedCustomer objects.
 */
export function processGoogleContactsCsv(csvText: string): {
  data: ParsedCustomer[];
  errors: string[];
} {
  const result = Papa.parse(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
  });

  if (result.errors.length > 0 && result.data.length === 0) {
    return {
      data: [],
      errors: ["Error al parsear el archivo CSV. Verifica el formato."],
    };
  }

  const headers = result.meta.fields || [];
  const requiredHeaders = ["First Name", "Last Name", "Phone 1 - Value"];
  const hasMinHeaders = requiredHeaders.some((h) => headers.includes(h));

  if (!hasMinHeaders) {
    return {
      data: [],
      errors: [
        "Las columnas no coinciden con el formato de Google Contacts (First Name, Last Name, Phone 1 - Value).",
      ],
    };
  }

  const parsed: ParsedCustomer[] = [];

  for (const row of result.data as Record<string, string | undefined>[]) {
    const fn = row["First Name"] || "";
    const mn = row["Middle Name"] || "";
    const ln = row["Last Name"] || "";

    const finalName = cleanName(`${fn} ${mn} ${ln}`);

    const finalPhone = cleanPhone([
      row["Phone 1 - Value"],
      row["Phone 2 - Value"],
      row["Phone 3 - Value"],
    ]);

    // Skip rows without valid name or phone
    if (!finalName || !finalPhone) continue;

    const email = row["E-mail 1 - Value"] || null;
    let note = row["Notes"] || "";
    note = note ? `Importado CSV. ${note}` : "Importado desde CSV";

    parsed.push({
      name: finalName,
      email: email || null,
      phone: finalPhone,
      note,
    });
  }

  if (parsed.length === 0) {
    return {
      data: [],
      errors: ["No se encontraron clientes válidos en el archivo (se requiere nombre y teléfono)."],
    };
  }

  return { data: parsed, errors: [] };
}
