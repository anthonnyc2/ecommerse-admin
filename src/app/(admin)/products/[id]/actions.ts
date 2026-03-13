'use server';

import { UpdateProduct } from '@/core/use-cases/UpdateProduct';
import { SupabaseProductRepository } from '@/infrastructure/supabase/SupabaseProductRepository';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export async function updateProductAction(prevState: unknown, formData: FormData) {
  try {
    const id = formData.get('id') as string;
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const brand = formData.get('brand') as string;
    const active = formData.get('active') === 'true';

    // Currently variants & images are omitted for simplicity in update, we'll only update base details.
    
    // Slug generation (basic example)
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    const repository = new SupabaseProductRepository();
    const useCase = new UpdateProduct(repository);

    await useCase.execute(id, { name, slug, description: description || null, category: category || null, brand: brand || null, active });
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath('/products');
  redirect('/products');
}
