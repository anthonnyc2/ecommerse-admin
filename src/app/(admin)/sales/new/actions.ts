'use server';

import { RegisterSale } from '@/core/use-cases/RegisterSale';
import { SupabaseSaleRepository } from '@/infrastructure/supabase/SupabaseSaleRepository';
import { SupabaseInventoryRepository } from '@/infrastructure/supabase/SupabaseInventoryRepository';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export async function processSaleAction(prevState: unknown, formData: FormData) {
  try {
    const customerId = formData.get('customerId') as string | null;
    const itemsJson = formData.get('items') as string;
    
    if (!itemsJson) throw new Error('No items provided');
    
    const items = JSON.parse(itemsJson) as { variantId: string, quantity: number, price: number }[];
    
    if (items.length === 0) throw new Error('Sale must contain at least one item');

    const total = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);

    const repository = new SupabaseSaleRepository();
    const inventoryRepo = new SupabaseInventoryRepository();
    const useCase = new RegisterSale(repository, inventoryRepo);

    await useCase.execute(
      { customerId: customerId || null, total }, 
      items
    );

  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath('/sales');
  revalidatePath('/inventory'); // Inventory gets affected by sales via trigger or repository logic
  redirect('/sales');
}
