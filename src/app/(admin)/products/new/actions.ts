'use server';

import { CreateProduct } from '@/core/use-cases/CreateProduct';
import { SupabaseProductRepository } from '@/infrastructure/supabase/SupabaseProductRepository';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export async function createProductAction(prevState: unknown, formData: FormData) {
  try {
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const brand = formData.get('brand') as string;
    const active = formData.get('active') === 'true';

    // Parse dynamic variants
    const skus = formData.getAll('variant_sku') as string[];
    const prices = formData.getAll('variant_price') as string[];
    const compareAtPrices = formData.getAll('variant_compare_at_price') as string[];
    const sizes = formData.getAll('variant_size') as string[];
    const colors = formData.getAll('variant_color') as string[];

    const variants = skus.map((sku, index) => ({
      sku,
      price: Number(prices[index]),
      compareAtPrice: compareAtPrices[index] ? Number(compareAtPrices[index]) : null,
      size: sizes[index] || null,
      color: colors[index] || null,
    }));

    // Parse image URLs (we'll assume the form passes uploaded URLs as hidden inputs for now)
    const imageUrls = formData.getAll('image_url') as string[];
    const images = imageUrls.map((url, index) => ({
      url,
      position: index,
    }));

    // Slug generation (basic example)
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    const repository = new SupabaseProductRepository();
    const useCase = new CreateProduct(repository);

    await useCase.execute(
      { name, slug, description: description || null, category: category || null, brand: brand || null, active },
      variants,
      images
    );
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath('/products');
  redirect('/products');
}
