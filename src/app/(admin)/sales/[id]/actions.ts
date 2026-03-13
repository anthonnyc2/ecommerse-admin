'use server';

import { SupabaseSaleRepository } from '@/infrastructure/supabase/SupabaseSaleRepository';
import { CancelSale } from '@/core/use-cases/CancelSale';
import { revalidatePath } from 'next/cache';

export async function cancelSaleAction(saleId: string) {
  try {
    const repository = new SupabaseSaleRepository();
    const useCase = new CancelSale(repository);

    await useCase.execute(saleId);

  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }

  // Update lists and receipt views
  revalidatePath('/sales');
  revalidatePath('/inventory');
  revalidatePath(`/sales/${saleId}`);
  
  return { success: true };
}
