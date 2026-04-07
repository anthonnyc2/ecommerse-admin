"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type ParsedCustomer = {
  name: string;
  email: string | null;
  phone: string;
  note: string | null;
};

const CUSTOMERS_PATH = "/customers";
const ERR_NAME_REQUIRED = "El nombre es obligatorio.";
const ERR_PHONE_REQUIRED = "El número de teléfono es obligatorio.";

/** Creates a new customer from the submitted form data. */
export async function createCustomerAction(prevState: unknown, formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string | null;
  const phone = formData.get("phone") as string | null;
  const note = formData.get("note") as string | null;

  if (!name?.trim()) {
    return { error: ERR_NAME_REQUIRED };
  }

  if (!phone?.trim()) {
    return { error: ERR_PHONE_REQUIRED };
  }

  try {
    const supabase = await createClient();
    const repository = new SupabaseSaleRepository(supabase);
    await repository.createCustomer({
      name: name.trim(),
      email: email || null,
      phone: phone!.trim(),
      note: note || null,
    });
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath(CUSTOMERS_PATH);
  redirect(CUSTOMERS_PATH);
}

/** Updates an existing customer from the submitted form data. */
export async function updateCustomerAction(prevState: unknown, formData: FormData) {
  const id = formData.get("id") as string;
  const name = formData.get("name") as string;
  const email = formData.get("email") as string | null;
  const phone = formData.get("phone") as string | null;
  const note = formData.get("note") as string | null;

  if (!id) return { error: "Customer ID is missing." };
  if (!name?.trim()) return { error: ERR_NAME_REQUIRED };
  if (!phone?.trim()) return { error: ERR_PHONE_REQUIRED };

  try {
    const supabase = await createClient();
    const repository = new SupabaseSaleRepository(supabase);
    await repository.updateCustomer(id, {
      name: name.trim(),
      email: email || null,
      phone: phone!.trim(),
      note: note || null,
    });
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath(CUSTOMERS_PATH);
  redirect(CUSTOMERS_PATH);
}

/** Bulk imports customers from an array of parsed CSV data */
export async function importCustomersCsvAction(customers: ParsedCustomer[]) {
  if (!customers || customers.length === 0) {
    return { error: "No se enviaron datos válidos para importar." };
  }

  try {
    const supabase = await createClient();

    // We do a bulk upsert ignoring duplicates via 'phone' constraint if possible,
    // or just insert. Supabase JS 'upsert' with 'onConflict' and 'ignoreDuplicates':
    const { error } = await supabase.from("customers").upsert(
      customers.map((c) => ({
        name: c.name,
        phone: c.phone,
        email: c.email || null,
        note: c.note || null,
      })),
      { onConflict: "phone", ignoreDuplicates: true },
    );

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath(CUSTOMERS_PATH);
    return { success: true };
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message || "Ocurrió un error al importar los clientes." };
  }
}
