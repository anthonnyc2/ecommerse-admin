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

    if (!category) {
      throw new Error('La categoría es obligatoria');
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    const repository = new SupabaseProductRepository();
    const useCase = new UpdateProduct(repository);

    await useCase.execute(id, { name, slug, description: description || null, category: category || null, brand: brand || null, active });

    // 2. Sync Images
    const imagesJson = formData.get('images_json') as string;
    if (imagesJson) {
      const images = JSON.parse(imagesJson);
      // Map to expected format (removing id/createdAt if present from existing images)
      const imagesToSync = images.map((img: { url: string; position: number; color: string | null }) => ({
        url: img.url,
        position: img.position,
        color: img.color
      }));
      await repository.syncProductImages(id, imagesToSync);
    }
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath('/products');
  redirect('/products');
}

export async function updateVariantAction(prevState: unknown, formData: FormData) {
  try {
    const variantId = formData.get('variantId') as string;
    const productId = formData.get('productId') as string;
    const sku = formData.get('sku') as string;
    const priceStr = formData.get('price') as string;
    const compareAtPriceStr = formData.get('compareAtPrice') as string;
    const color = formData.get('color') as string;
    const size = formData.get('size') as string;
    const costEur = Number(formData.get('costEur') || 0);
    const shippingEur = Number(formData.get('shippingEur') || 0);
    const exchangeRate = Number(formData.get('exchangeRate') || 0);
    const costPriceBs = Number(formData.get('costPriceBs') || 0);

    if (!variantId) throw new Error('ID de variante requerido');
    if (!sku) throw new Error('El SKU es requerido');
    if (!priceStr || Number(priceStr) <= 0) throw new Error('El precio debe ser mayor a 0');

    const price = Number(priceStr);
    const compareAtPrice = compareAtPriceStr ? Number(compareAtPriceStr) : null;

    if (compareAtPrice !== null && compareAtPrice <= price) {
      throw new Error('El precio original debe ser mayor al precio actual');
    }

    const repository = new SupabaseProductRepository();
    await repository.updateVariant(variantId, {
      sku,
      price,
      compareAtPrice,
      color: color || null,
      size: size || null,
      costEur,
      shippingEur,
      exchangeRate,
      costPriceBs,
    });

    revalidatePath(`/products/${productId}`);
    return { success: true };
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }
}

export async function addVariantAction(prevState: unknown, formData: FormData) {
  try {
    const productId = formData.get('productId') as string;
    const sku = formData.get('sku') as string;
    const priceStr = formData.get('price') as string;
    const compareAtPriceStr = formData.get('compareAtPrice') as string;
    const color = formData.get('color') as string;
    const size = formData.get('size') as string;
    const costEur = Number(formData.get('costEur') || 0);
    const shippingEur = Number(formData.get('shippingEur') || 0);
    const exchangeRate = Number(formData.get('exchangeRate') || 0);
    const costPriceBs = Number(formData.get('costPriceBs') || 0);

    if (!productId) throw new Error('ID de producto requerido');
    if (!sku) throw new Error('El SKU es requerido');
    if (!priceStr || Number(priceStr) <= 0) throw new Error('El precio debe ser mayor a 0');

    const price = Number(priceStr);
    const compareAtPrice = compareAtPriceStr ? Number(compareAtPriceStr) : null;

    if (compareAtPrice !== null && compareAtPrice <= price) {
      throw new Error('El precio original debe ser mayor al precio actual');
    }

    const repository = new SupabaseProductRepository();
    await repository.createProductVariants([{
      productId,
      sku,
      price,
      compareAtPrice,
      color: color || null,
      size: size || null,
      costEur,
      shippingEur,
      exchangeRate,
      costPriceBs,
    }]);

    revalidatePath(`/products/${productId}`);
    return { success: true };
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }
}
