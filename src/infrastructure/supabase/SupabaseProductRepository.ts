import { createClient } from './server';
import { CatalogFilters, CatalogSortBy, IProductRepository } from '@/core/domain/repositories/IProductRepository';
import { Product, ProductWithDetails, ProductVariant, ProductImage, PublicProductVariant, PublicProductWithDetails } from '@/core/domain/entities/Product';
import { DbProductWithRelations, DbVariant, DbImage } from './types';

/** Shared helper: maps a DbVariant to the domain ProductVariant */
function mapVariant(v: DbVariant): ProductVariant {
  return {
    id: v.id,
    productId: v.product_id,
    sku: v.sku,
    price: Number(v.price),
    compareAtPrice: v.compare_at_price ? Number(v.compare_at_price) : null,
    color: v.color,
    size: v.size,
    costEur: Number(v.cost_eur || 0),
    shippingEur: Number(v.shipping_eur || 0),
    exchangeRate: Number(v.exchange_rate || 0),
    costPriceBs: Number(v.cost_price_bs || 0),
    createdAt: v.created_at,
    updatedAt: v.updated_at,
  };
}

/** Shared helper: maps a DbVariant to the public domain ProductVariant (omits costs) */
function mapPublicVariant(v: DbVariant): PublicProductVariant {
  return {
    id: v.id,
    productId: v.product_id,
    sku: v.sku,
    price: Number(v.price),
    compareAtPrice: v.compare_at_price ? Number(v.compare_at_price) : null,
    color: v.color,
    size: v.size,
    createdAt: v.created_at,
    updatedAt: v.updated_at,
  };
}

/** Shared helper: maps a DbImage to the domain ProductImage */
function mapImage(img: DbImage): ProductImage {
  return {
    id: img.id,
    productId: img.product_id,
    url: img.url,
    position: img.position,
    color: img.color,
    createdAt: img.created_at,
  };
}

export class SupabaseProductRepository implements IProductRepository {

  /** Helper to extract storage path from a public URL */
  private getStoragePathFromUrl(url: string): string | null {
    const bucketName = process.env.NEXT_PUBLIC_SUPABASE_BUCKET_NAME || 'product_images';
    // Expected URL format: https://[project].supabase.co/storage/v1/object/public/[bucketName]/[path]
    const marker = `/public/${bucketName}/`;
    const index = url.indexOf(marker);
    if (index === -1) return null;
    
    let path = url.substring(index + marker.length);
    // Remove query parameters if any (Supabase adds them for versioning/caching)
    const queryIndex = path.indexOf('?');
    if (queryIndex !== -1) {
      path = path.substring(0, queryIndex);
    }
    return path;
  }

  async getAllProducts(): Promise<ProductWithDetails[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        product_variants (*),
        product_images (*)
      `)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return (data as unknown as DbProductWithRelations[]).map((item) => ({
      id: item.id,
      name: item.name,
      slug: item.slug,
      description: item.description,
      category: item.category,
      brand: item.brand,
      active: item.active,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      variants: item.product_variants.map(mapVariant),
      images: item.product_images.map(mapImage),
    }));
  }

  async getCatalogProducts(filters?: CatalogFilters, sortBy?: CatalogSortBy): Promise<{ products: PublicProductWithDetails[], total: number }> {
    const supabase = await createClient();
    const page = filters?.page || 1;
    const limit = filters?.limit || 12;
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    
    // Base query with count
    let query = supabase
      .from('products')
      .select(`
        *,
        product_variants!inner (*),
        product_images (*)
      `, { count: 'exact' })
      .eq('active', true);

    // Apply filters (Case-insensitive)
    if (filters?.category && filters.category.length > 0) {
      const categoryOr = filters.category.map(c => `category.ilike.${c}`).join(',');
      query = query.or(categoryOr);
    }

    if (filters?.colors && filters.colors.length > 0) {
      const colorOr = filters.colors.map(c => `color.ilike.${c}`).join(',');
      query = query.or(colorOr, { foreignTable: 'product_variants' });
    }

    if (filters?.sizes && filters.sizes.length > 0) {
      const sizeOr = filters.sizes.map(s => `size.ilike.${s}`).join(',');
      query = query.or(sizeOr, { foreignTable: 'product_variants' });
    }

    if (filters?.minPrice !== undefined) {
      query = query.gte('product_variants.price', filters.minPrice);
    }

    if (filters?.maxPrice !== undefined) {
      query = query.lte('product_variants.price', filters.maxPrice);
    }

    // Sorting
    if (sortBy === 'name-asc') query = query.order('name', { ascending: true });
    else if (sortBy === 'name-desc') query = query.order('name', { ascending: false });
    else query = query.order('created_at', { ascending: false });

    // Range for pagination
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) throw new Error(error.message);

    const results: PublicProductWithDetails[] = (data as unknown as DbProductWithRelations[]).map((item) => {
      let filteredImages = item.product_images.map(mapImage);
      
      // If color filters are applied, we should also filter the images displayed
      if (filters?.colors && filters.colors.length > 0) {
        const selectedColors = filters.colors.map(c => c.toLowerCase());
        filteredImages = filteredImages.filter(img => 
          !img.color || selectedColors.includes(img.color.toLowerCase())
        );
      }

      return {
        id: item.id,
        name: item.name,
        slug: item.slug,
        description: item.description,
        category: item.category,
        brand: item.brand,
        active: item.active,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        variants: item.product_variants.map(mapPublicVariant),
        images: filteredImages,
      };
    });

    // Post-processing JS sorting for price
    if (sortBy === 'price-asc') {
      results.sort((a, b) => {
        const minA = Math.min(...a.variants.map(v => v.price));
        const minB = Math.min(...b.variants.map(v => v.price));
        return minA - minB;
      });
    } else if (sortBy === 'price-desc') {
      results.sort((a, b) => {
        const minA = Math.min(...a.variants.map(v => v.price));
        const minB = Math.min(...b.variants.map(v => v.price));
        return minB - minA;
      });
    }

    return {
      products: results,
      total: count || 0
    };
  }

  // Method to get a public product by its slug (sanitized data)
  async getPublicProductBySlug(slug: string): Promise<PublicProductWithDetails | null> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        product_variants (*),
        product_images (*)
      `)
      .eq('slug', slug)
      .eq('active', true)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(error.message);
    }

    const item = data as unknown as DbProductWithRelations;

    return {
      id: item.id,
      name: item.name,
      slug: item.slug,
      description: item.description,
      category: item.category,
      brand: item.brand,
      active: item.active,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      variants: item.product_variants.map(mapPublicVariant),
      images: item.product_images.map(mapImage),
    };
  }

  async getCatalogFilters(): Promise<{ categories: string[], colors: string[], sizes: string[] }> {
    const supabase = await createClient();

    // 1. Get unique categories
    const { data: categoriesData } = await supabase
      .from('products')
      .select('category')
      .not('category', 'is', null)
      .eq('active', true);
    
    const categories = [...new Set((categoriesData || []).map(item => item.category as string))].sort();

    // 2. Get unique colors and sizes from variants
    const { data: variantsData } = await supabase
      .from('product_variants')
      .select('color, size');
    
    const colors = [...new Set((variantsData || [])
      .map(item => item.color)
      .filter((c): c is string => !!c))]
      .sort();
    
    const sizes = [...new Set((variantsData || [])
      .map(item => item.size)
      .filter((s): s is string => !!s))]
      .sort();

    return { categories, colors, sizes };
  }

  async getProductBySlug(slug: string): Promise<ProductWithDetails | null> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        product_variants (*),
        product_images (*)
      `)
      .eq('slug', slug)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }

    const typedData = data as unknown as DbProductWithRelations;

    return {
      id: typedData.id,
      name: typedData.name,
      slug: typedData.slug,
      description: typedData.description,
      category: typedData.category,
      brand: typedData.brand,
      active: typedData.active,
      createdAt: typedData.created_at,
      updatedAt: typedData.updated_at,
      variants: typedData.product_variants.map(mapVariant),
      images: typedData.product_images.map(mapImage),
    };
  }

  async getProductById(id: string): Promise<ProductWithDetails | null> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        product_variants (*),
        product_images (*)
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }

    const typedData = data as unknown as DbProductWithRelations;

    return {
      id: typedData.id,
      name: typedData.name,
      slug: typedData.slug,
      description: typedData.description,
      category: typedData.category,
      brand: typedData.brand,
      active: typedData.active,
      createdAt: typedData.created_at,
      updatedAt: typedData.updated_at,
      variants: typedData.product_variants.map(mapVariant),
      images: typedData.product_images.map(mapImage),
    };
  }

  async createProduct(productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('products')
      .insert([{
        name: productData.name,
        slug: productData.slug,
        description: productData.description,
        category: productData.category,
        brand: productData.brand,
        active: productData.active,
      }])
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      category: data.category,
      brand: data.brand,
      active: data.active,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  async createProductVariants(variants: Omit<ProductVariant, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<ProductVariant[]> {
    if (variants.length === 0) return [];
    const supabase = await createClient();

    const dbVariants = variants.map(v => ({
      product_id: v.productId,
      sku: v.sku,
      price: v.price,
      compare_at_price: v.compareAtPrice ?? null,
      color: v.color,
      size: v.size,
      cost_eur: v.costEur,
      shipping_eur: v.shippingEur,
      exchange_rate: v.exchangeRate,
      cost_price_bs: v.costPriceBs,
    }));

    const { data, error } = await supabase
      .from('product_variants')
      .insert(dbVariants)
      .select();

    if (error) throw new Error(error.message);

    return (data as DbVariant[]).map(mapVariant);
  }

  async createProductImages(images: Omit<ProductImage, 'id' | 'createdAt'>[]): Promise<ProductImage[]> {
    if (images.length === 0) return [];
    const supabase = await createClient();

    const dbImages = images.map(img => ({
      product_id: img.productId,
      url: img.url,
      position: img.position,
      color: img.color
    }));

    const { data, error } = await supabase
      .from('product_images')
      .insert(dbImages)
      .select();

    if (error) throw new Error(error.message);

    return (data as DbImage[]).map(mapImage);
  }

  async syncProductImages(productId: string, images: Omit<ProductImage, 'id' | 'createdAt' | 'productId'>[]): Promise<ProductImage[]> {
    const supabase = await createClient();
    
    // 1. Fetch current images to identify which ones to remove from storage
    const { data: currentImages, error: fetchError } = await supabase
      .from('product_images')
      .select('url')
      .eq('product_id', productId);

    if (fetchError) throw new Error(fetchError.message);

    // 2. Identify images that are being removed
    const newUrls = new Set(images.map(img => img.url));
    const urlsToDelete = (currentImages as { url: string }[])
      .filter(img => !newUrls.has(img.url))
      .map(img => img.url);

    // 3. Delete from Storage
    if (urlsToDelete.length > 0) {
      const pathsToDelete = urlsToDelete
        .map(url => this.getStoragePathFromUrl(url))
        .filter((path): path is string => !!path);

      if (pathsToDelete.length > 0) {
        const bucketName = process.env.NEXT_PUBLIC_SUPABASE_BUCKET_NAME || 'product_images';
        await supabase.storage.from(bucketName).remove(pathsToDelete);
      }
    }

    // 4. Update Database: Delete existing image assignments
    const { error: deleteError } = await supabase
      .from('product_images')
      .delete()
      .eq('product_id', productId);

    if (deleteError) throw new Error(deleteError.message);

    // 5. Insert new image assignments
    if (images.length === 0) return [];

    const imagesToInsert = images.map(img => ({
      product_id: productId,
      url: img.url,
      position: img.position,
      color: img.color
    }));

    const { data, error } = await supabase
      .from('product_images')
      .insert(imagesToInsert)
      .select();

    if (error) throw new Error(error.message);
    return (data as unknown as DbImage[]).map(mapImage);
  }

  async updateProduct(id: string, productData: Partial<Product>): Promise<Product> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('products')
      .update({
        ...(productData.name && { name: productData.name }),
        ...(productData.slug && { slug: productData.slug }),
        ...(productData.description !== undefined && { description: productData.description }),
        ...(productData.category !== undefined && { category: productData.category }),
        ...(productData.brand !== undefined && { brand: productData.brand }),
        ...(productData.active !== undefined && { active: productData.active }),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      category: data.category,
      brand: data.brand,
      active: data.active,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  async updateVariant(
    id: string,
    data: Partial<Omit<ProductVariant, 'id' | 'productId' | 'createdAt' | 'updatedAt'>>
  ): Promise<ProductVariant> {
    const supabase = await createClient();

    // 1. Check if SKU is changing and if the new SKU is already taken
    if (data.sku) {
      const { data: existing, error: checkError } = await supabase
        .from('product_variants')
        .select('id')
        .eq('sku', data.sku)
        .neq('id', id)
        .maybeSingle();

      if (checkError) throw new Error(checkError.message);
      if (existing) {
        throw new Error(`El SKU "${data.sku}" ya está siendo usado por otra variante`);
      }
    }

    const { data: updated, error } = await supabase
      .from('product_variants')
      .update({
        ...(data.sku !== undefined && { sku: data.sku }),
        ...(data.price !== undefined && { price: data.price }),
        ...(data.compareAtPrice !== undefined && { compare_at_price: data.compareAtPrice }),
        ...(data.color !== undefined && { color: data.color }),
        ...(data.size !== undefined && { size: data.size }),
        ...(data.costEur !== undefined && { cost_eur: data.costEur }),
        ...(data.shippingEur !== undefined && { shipping_eur: data.shippingEur }),
        ...(data.exchangeRate !== undefined && { exchange_rate: data.exchangeRate }),
        ...(data.costPriceBs !== undefined && { cost_price_bs: data.costPriceBs }),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return mapVariant(updated as DbVariant);
  }

  async deleteProduct(id: string): Promise<boolean> {
    const supabase = await createClient();

    // 1. Fetch images to delete from Storage
    const { data: images, error: fetchError } = await supabase
      .from('product_images')
      .select('url')
      .eq('product_id', id);

    if (!fetchError && images && images.length > 0) {
      const pathsToDelete = images
        .map(img => this.getStoragePathFromUrl(img.url))
        .filter((path): path is string => !!path);

      if (pathsToDelete.length > 0) {
        const bucketName = process.env.NEXT_PUBLIC_SUPABASE_BUCKET_NAME || 'product_images';
        await supabase.storage.from(bucketName).remove(pathsToDelete);
      }
    }

    // 2. Delete the product (DB should cascade to variants/images if configured, but let's be safe)
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
    return true;
  }
}
