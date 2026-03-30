'use server';

import { createClient } from '@/infrastructure/supabase/server';
import { SupabaseSaleRepository } from '@/infrastructure/supabase/SupabaseSaleRepository';
import { SupabaseFinancialRepository } from '@/infrastructure/supabase/SupabaseFinancialRepository';
import { CancelSale } from '@/core/use-cases/CancelSale';
import { UpdateSaleCustomer } from '@/core/use-cases/UpdateSaleCustomer';
import { revalidatePath } from 'next/cache';

export async function cancelSaleAction(saleId: string) {
  try {
    const supabase = await createClient();
    const repository = new SupabaseSaleRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);
    const useCase = new CancelSale(repository, financialRepo);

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

export async function updateSaleCustomerAction(saleId: string, customerId: string | null) {
  try {
    const supabase = await createClient();
    const repository = new SupabaseSaleRepository(supabase);
    const useCase = new UpdateSaleCustomer(repository);

    await useCase.execute(saleId, customerId);

  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }

  // Update lists and receipt views
  revalidatePath('/sales');
  revalidatePath(`/sales/${saleId}`);
  
  return { success: true };
}
