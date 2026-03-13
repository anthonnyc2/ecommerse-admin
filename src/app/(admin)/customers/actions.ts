'use server';

import { SupabaseSaleRepository } from '@/infrastructure/supabase/SupabaseSaleRepository';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

/** Creates a new customer from the submitted form data. */
export async function createCustomerAction(prevState: unknown, formData: FormData) {
  const name = formData.get('name') as string;
  const email = formData.get('email') as string | null;
  const phone = formData.get('phone') as string | null;
  const note = formData.get('note') as string | null;

  if (!name?.trim()) {
    return { error: 'El nombre es obligatorio.' };
  }

  if (!phone?.trim()) {
    return { error: 'El número de teléfono es obligatorio.' };
  }

  try {
    const repository = new SupabaseSaleRepository();
    await repository.createCustomer({
      name: name.trim(),
      email: email || null,
      phone: phone!.trim(),
      note: note || null,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath('/customers');
  redirect('/customers');
}

/** Updates an existing customer from the submitted form data. */
export async function updateCustomerAction(prevState: unknown, formData: FormData) {
  const id = formData.get('id') as string;
  const name = formData.get('name') as string;
  const email = formData.get('email') as string | null;
  const phone = formData.get('phone') as string | null;
  const note = formData.get('note') as string | null;

  if (!id) return { error: 'Customer ID is missing.' };
  if (!name?.trim()) return { error: 'El nombre es obligatorio.' };
  if (!phone?.trim()) return { error: 'El número de teléfono es obligatorio.' };

  try {
    const repository = new SupabaseSaleRepository();
    await repository.updateCustomer(id, {
      name: name.trim(),
      email: email || null,
      phone: phone!.trim(),
      note: note || null,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath('/customers');
  redirect('/customers');
}
