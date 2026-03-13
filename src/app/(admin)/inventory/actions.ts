'use server';

import { UpdateStock } from '@/core/use-cases/UpdateStock';
import { SupabaseInventoryRepository } from '@/infrastructure/supabase/SupabaseInventoryRepository';
import { revalidatePath } from 'next/cache';

export async function restockAction(prevState: unknown, formData: FormData) {
  try {
    const variantId = formData.get('variantId') as string;
    const quantity = Number(formData.get('quantity'));

    if (!variantId) throw new Error('Debes seleccionar una variante.');
    if (isNaN(quantity) || quantity <= 0) throw new Error('La cantidad debe ser un número mayor a 0.');

    const repository = new SupabaseInventoryRepository();
    const useCase = new UpdateStock(repository);

    await useCase.execute(variantId, quantity, 'RESTOCK');

    revalidatePath('/inventory');
    return { success: true };
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }
}
