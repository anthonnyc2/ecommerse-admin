import { type SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import {
  CatalogFilters,
  CatalogSortBy,
  IProductRepository,
} from "@/core/domain/repositories/IProductRepository";
import {
  Product,
  ProductWithDetails,
  ProductVariant,
  ProductImage,
  PublicProductVariant,
  PublicProductWithDetails,
  Category,
  Color,
} from "@/core/domain/entities/Product";
import {
  DbProductWithRelations,
  DbVariant,
  DbVariantWithInventory,
  DbImage,
  DbCategory,
  DbColor,
} from "./types";

const DEFAULT_BUCKET_NAME = "product_images";
const STOCK_QUERY_PATH = "product_variants.inventory.stock";

/** Shared helper: maps a DbVariant to the domain ProductVariant */
function mapVariant(v: DbVariantWithInventory): ProductVariant {
  return {
    id: v.id,
    productId: v.product_id,
    sku: v.sku,
    price: Number(v.price),
    compareAtPrice: v.compare_at_price ? Number(v.compare_at_price) : null,
    color: v.color,
    colorId: v.color_id,
    size: v.size,
    costEur: Number(v.cost_eur || 0),
    shippingEur: Number(v.shipping_eur || 0),
    exchangeRate: Number(v.exchange_rate || 0),
    costPriceBs: Number(v.cost_price_bs || 0),
    createdViaPurchaseOrderId: v.created_via_purchase_order_id ?? null,
    createdAt: v.created_at,
    updatedAt: v.updated_at,
  };
}

/** Extracts stock from inventory, handling both array and plain-object shapes from Supabase */
function getStock(inventory: DbVariantWithInventory["inventory"]): number {
  if (!inventory) return 0;
  if (Array.isArray(inventory)) return inventory[0]?.stock ?? 0;
  return (inventory as { stock: number }).stock ?? 0;
}

/** Shared helper: maps a DbVariant to the public domain ProductVariant (omits costs) */
function mapPublicVariant(v: DbVariantWithInventory): PublicProductVariant {
  return {
    id: v.id,
    productId: v.product_id,
    sku: v.sku,
    price: Number(v.price),
    compareAtPrice: v.compare_at_price ? Number(v.compare_at_price) : null,
    color: v.color,
    colorId: v.color_id,
    size: v.size,
    createdAt: v.created_at,
    updatedAt: v.updated_at,
    stock: getStock(v.inventory),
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
    colorId: img.color_id,
    createdAt: img.created_at,
  };
}

export class SupabaseProductRepository implements IProductRepository {
  constructor(private supabase: SupabaseClient) {}

  /** Helper to extract storage path from a public URL */
  private getStoragePathFromUrl(url: string): string | null {
    const bucketName = process.env.NEXT_PUBLIC_SUPABASE_BUCKET_NAME || DEFAULT_BUCKET_NAME;
    // Expected URL format: https://[project].supabase.co/storage/v1/object/public/[bucketName]/[path]
    const marker = `/public/${bucketName}/`;
    const index = url.indexOf(marker);
    if (index === -1) return null;

    let path = url.substring(index + marker.length);
    // Remove query parameters if any (Supabase adds them for versioning/caching)
    const queryIndex = path.indexOf("?");
    if (queryIndex !== -1) {
      path = path.substring(0, queryIndex);
    }
    return path;
  }

  /** Helper to verify if a SKU is already taken by another variant */
  private async ensureSkuIsAvailable(id: string, sku: string): Promise<void> {
    const { data: existing, error: checkError } = await this.supabase
      .from("product_variants")
      .select("id")
      .eq("sku", sku)
      .neq("id", id)
      .maybeSingle();

    if (checkError) throw new Error(checkError.message);
    if (existing) {
      throw new Error(`El SKU "${sku}" ya está siendo usado por otra variante`);
    }
  }

  async getAllProducts(): Promise<ProductWithDetails[]> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("products")
      .select(
        `
        *,
        categories (code),
        product_variants (*, inventory(*)),
        product_images (*)
      `,
      )
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    return (data as unknown as DbProductWithRelations[]).map((item) => ({
      id: item.id,
      name: item.name,
      slug: item.slug,
      description: item.description,
      category: item.category,
      categoryId: item.category_id,
      categoryCode: item.categories?.code,
      brand: item.brand,
      active: item.active,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      variants: item.product_variants.map(mapVariant),
      images: item.product_images.map(mapImage),
    }));
  }

  async getPaginatedProducts(options: {
    page: number;
    limit: number;
    search?: string;
    category?: string;
    color?: string;
    status?: "active" | "inactive";
    stockLevel?: "low" | "out";
    sortBy?: "recent" | "name" | "price-asc" | "price-desc";
  }): Promise<{ products: ProductWithDetails[]; total: number }> {
    const from = (options.page - 1) * options.limit;
    const to = from + options.limit - 1;

    // A plain (left-joined) product_variants embed only filters the nested
    // array when `.eq("product_variants.color", …)` is applied — it does not
    // exclude the parent product row. `!inner` makes the color filter also
    // exclude products with no matching variant.
    const variantsEmbed = options.color ? "product_variants!inner" : "product_variants";

    let query = this.supabase.from("products").select(
      `
        *,
        categories (code),
        ${variantsEmbed} (*, inventory(*)),
        product_images (*)
      `,
      { count: "exact" },
    );

    if (options.search) {
      const term = options.search.trim();
      if (term) {
        query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%`);
      }
    }

    if (options.category) {
      query = query.eq("category", options.category);
    }

    if (options.color) {
      query = query.eq("product_variants.color", options.color);
    }

    if (options.status === "active") {
      query = query.eq("active", true);
    } else if (options.status === "inactive") {
      query = query.eq("active", false);
    }

    if (options.sortBy === "name") {
      query = query.order("name", { ascending: true });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const { data, error, count } = await query.range(from, to);

    if (error) throw new Error(error.message);

    const rawProducts = (data as unknown as DbProductWithRelations[]) || [];

    let products = rawProducts.map((item) => ({
      id: item.id,
      name: item.name,
      slug: item.slug,
      description: item.description,
      category: item.category,
      categoryId: item.category_id,
      categoryCode: item.categories?.code,
      brand: item.brand,
      active: item.active,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      variants: item.product_variants.map(mapVariant),
      images: item.product_images.map(mapImage),
      _raw: item,
    }));

    if (options.stockLevel) {
      products = products.filter((p) => {
        const totalStock = p._raw.product_variants.reduce(
          (acc, pv) => acc + getStock(pv.inventory),
          0,
        );
        if (options.stockLevel === "out") return totalStock === 0;
        if (options.stockLevel === "low") return totalStock > 0 && totalStock <= 10;
        return true;
      });
    }

    if (options.sortBy === "price-asc") {
      products.sort((a, b) => {
        const minA = Math.min(...a.variants.map((v) => v.price));
        const minB = Math.min(...b.variants.map((v) => v.price));
        return minA - minB;
      });
    } else if (options.sortBy === "price-desc") {
      products.sort((a, b) => {
        const minA = Math.min(...a.variants.map((v) => v.price));
        const minB = Math.min(...b.variants.map((v) => v.price));
        return minB - minA;
      });
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const cleanProducts = products.map(({ _raw, ...p }) => p);

    return { products: cleanProducts, total: count || 0 };
  }

  async getProductCount(): Promise<number> {
    const { count, error } = await this.supabase
      .from("products")
      .select("*", { count: "exact", head: true });

    if (error) throw new Error(error.message);
    return count ?? 0;
  }

  async getCatalogProducts(
    filters?: CatalogFilters,
    sortBy?: CatalogSortBy,
  ): Promise<{ products: PublicProductWithDetails[]; total: number }> {
    const supabase = this.supabase;
    const page = filters?.page || 1;
    const limit = filters?.limit || 12;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // Base query with count
    let query = supabase
      .from("products")
      .select(
        `
        *,
        categories!inner (code),
        product_variants!inner (
          *,
          inventory!inner(*)
        ),
        product_images (*)
      `,
        { count: "exact" },
      )
      .eq("active", true)
      .gt(STOCK_QUERY_PATH, 0);

    // Apply filters (Case-insensitive)
    if (filters?.search) {
      query = query.ilike("name", `%${filters.search}%`);
    }

    if (filters?.category && filters.category.length > 0) {
      const categoryOr = filters.category.map((c) => `category.ilike.${c}`).join(",");
      query = query.or(categoryOr);
    }

    if (filters?.colors && filters.colors.length > 0) {
      const colorOr = filters.colors.map((c) => `color.ilike.${c}`).join(",");
      query = query.or(colorOr, { foreignTable: "product_variants" });
    }

    if (filters?.sizes && filters.sizes.length > 0) {
      const sizeOr = filters.sizes.map((s) => `size.ilike.${s}`).join(",");
      query = query.or(sizeOr, { foreignTable: "product_variants" });
    }

    if (filters?.minPrice !== undefined) {
      query = query.gte("product_variants.price", filters.minPrice);
    }

    if (filters?.maxPrice !== undefined) {
      query = query.lte("product_variants.price", filters.maxPrice);
    }

    // Sorting
    if (sortBy === "name-asc") query = query.order("name", { ascending: true });
    else if (sortBy === "name-desc") query = query.order("name", { ascending: false });
    else query = query.order("created_at", { ascending: false });

    // Range for pagination
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) throw new Error(error.message);

    const results: PublicProductWithDetails[] = (data as unknown as DbProductWithRelations[]).map(
      (item) => {
        let filteredImages = item.product_images.map(mapImage);

        // If color filters are applied, we should also filter the images displayed
        if (filters?.colors && filters.colors.length > 0) {
          const selectedColors = filters.colors.map((c) => c.toLowerCase());
          filteredImages = filteredImages.filter(
            (img) => !img.color || selectedColors.includes(img.color.toLowerCase()),
          );
        }

        return {
          id: item.id,
          name: item.name,
          slug: item.slug,
          description: item.description,
          category: item.category,
          categoryId: item.category_id,
          categoryCode: item.categories?.code,
          brand: item.brand,
          active: item.active,
          createdAt: item.created_at,
          updatedAt: item.updated_at,
          variants: item.product_variants.map(mapPublicVariant),
          images: filteredImages,
        };
      },
    );

    // Post-processing JS sorting for price
    if (sortBy === "price-asc") {
      results.sort((a, b) => {
        const minA = Math.min(...a.variants.map((v) => v.price));
        const minB = Math.min(...b.variants.map((v) => v.price));
        return minA - minB;
      });
    } else if (sortBy === "price-desc") {
      results.sort((a, b) => {
        const minA = Math.min(...a.variants.map((v) => v.price));
        const minB = Math.min(...b.variants.map((v) => v.price));
        return minB - minA;
      });
    }

    return {
      products: results,
      total: count || 0,
    };
  }

  // Method to get a public product by its slug (sanitized data)
  async getPublicProductBySlug(slug: string): Promise<PublicProductWithDetails | null> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("products")
      .select(
        `
        *,
        categories!inner (code),
        product_variants!inner (*, inventory!inner(*)),
        product_images (*)
      `,
      )
      .eq("slug", slug)
      .eq("active", true)
      .gt(STOCK_QUERY_PATH, 0)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null; // Not found
      throw new Error(error.message);
    }

    const item = data as unknown as DbProductWithRelations;

    return {
      id: item.id,
      name: item.name,
      slug: item.slug,
      description: item.description,
      category: item.category,
      categoryId: item.category_id,
      categoryCode: item.categories?.code,
      brand: item.brand,
      active: item.active,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      variants: item.product_variants.map(mapPublicVariant),
      images: item.product_images.map(mapImage),
    };
  }

  async getCatalogFilters(): Promise<{ categories: string[]; colors: string[]; sizes: string[] }> {
    const supabase = this.supabase;

    // 1. Get unique categories from active products with stock
    const { data: categoriesData } = await supabase
      .from("products")
      .select(
        `
        category,
        product_variants!inner (
          inventory!inner(stock)
        )
      `,
      )
      .eq("active", true)
      .gt(STOCK_QUERY_PATH, 0);

    const categories = [
      ...new Set(
        ((categoriesData as unknown as { category: string }[]) || []).map((item) => item.category),
      ),
    ]
      .filter(Boolean)
      .sort();

    // 2. Get unique colors and sizes from variants with stock and active products
    const { data: variantsData } = await supabase
      .from("product_variants")
      .select(
        `
        color,
        size,
        inventory!inner(stock),
        products!inner(active)
      `,
      )
      .eq("products.active", true)
      .gt("inventory.stock", 0);

    const colors = [
      ...new Set(
        ((variantsData as unknown as { color: string }[]) || [])
          .map((item) => item.color)
          .filter(Boolean),
      ),
    ].sort();

    const sizes = [
      ...new Set(
        ((variantsData as unknown as { size: string }[]) || [])
          .map((item) => item.size)
          .filter(Boolean),
      ),
    ].sort();

    return { categories, colors, sizes };
  }

  async getAllCategories(onlyInUse?: boolean): Promise<Category[]> {
    const supabase = this.supabase;
    let query = supabase.from("categories").select("*");

    if (onlyInUse) {
      const { data: inUseData } = await supabase
        .from("products")
        .select("category_id")
        .not("category_id", "is", null);

      const inUseIds = [...new Set((inUseData || []).map((p) => p.category_id))];
      query = query.in("id", inUseIds);
    }

    const { data, error } = await query.order("name");

    if (error) throw new Error(error.message);

    return (data as DbCategory[]).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      code: c.code,
    }));
  }

  async getAllColors(onlyInUse?: boolean): Promise<Color[]> {
    const supabase = this.supabase;
    let query = supabase.from("colors").select("*");

    if (onlyInUse) {
      const { data: inUseData } = await supabase
        .from("product_variants")
        .select("color_id")
        .not("color_id", "is", null);

      const inUseIds = [...new Set((inUseData || []).map((p) => p.color_id))];
      query = query.in("id", inUseIds);
    }

    const { data, error } = await query.order("name");

    if (error) throw new Error(error.message);

    return (data as DbColor[]).map((c) => ({
      id: c.id,
      name: c.name,
      hexCode: c.hex_code,
    }));
  }

  async getProductBySlug(slug: string): Promise<ProductWithDetails | null> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("products")
      .select(
        `
        *,
        categories (code),
        product_variants (*),
        product_images (*)
      `,
      )
      .eq("slug", slug)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw new Error(error.message);
    }

    const typedData = data as unknown as DbProductWithRelations;

    return {
      id: typedData.id,
      name: typedData.name,
      slug: typedData.slug,
      description: typedData.description,
      category: typedData.category,
      categoryId: typedData.category_id,
      categoryCode: typedData.categories?.code,
      brand: typedData.brand,
      active: typedData.active,
      createdAt: typedData.created_at,
      updatedAt: typedData.updated_at,
      variants: typedData.product_variants.map(mapVariant),
      images: typedData.product_images.map(mapImage),
    };
  }

  getProductById = cache(async (id: string): Promise<ProductWithDetails | null> => {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("products")
      .select(
        `
        *,
        categories (code),
        product_variants (*),
        product_images (*)
      `,
      )
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw new Error(error.message);
    }

    const typedData = data as unknown as DbProductWithRelations;

    return {
      id: typedData.id,
      name: typedData.name,
      slug: typedData.slug,
      description: typedData.description,
      category: typedData.category,
      categoryId: typedData.category_id,
      categoryCode: typedData.categories?.code,
      brand: typedData.brand,
      active: typedData.active,
      createdAt: typedData.created_at,
      updatedAt: typedData.updated_at,
      variants: typedData.product_variants.map(mapVariant),
      images: typedData.product_images.map(mapImage),
    };
  });

  async getVariantsByIds(ids: string[]): Promise<
    {
      id: string;
      sku: string;
      size: string | null;
      color: string | null;
      productName: string;
    }[]
  > {
    if (ids.length === 0) return [];

    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("product_variants")
      .select("id, sku, size, color, products(name)")
      .in("id", ids);

    if (error) throw new Error(error.message);

    return (data || []).map(
      (v: {
        id: string;
        sku: string;
        size: string | null;
        color: string | null;
        products: { name: string } | { name: string }[] | null;
      }) => {
        const product = Array.isArray(v.products) ? v.products[0] : v.products;
        return {
          id: v.id,
          sku: v.sku,
          size: v.size,
          color: v.color,
          productName: product?.name || "Producto Desconocido",
        };
      },
    );
  }

  async createProduct(
    productData: Omit<Product, "id" | "createdAt" | "updatedAt">,
  ): Promise<Product> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("products")
      .insert([
        {
          name: productData.name,
          slug: productData.slug,
          description: productData.description,
          category: productData.category,
          category_id: productData.categoryId,
          brand: productData.brand,
          active: productData.active,
          created_via_purchase_order_id: productData.createdViaPurchaseOrderId ?? null,
        },
      ])
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      category: data.category,
      categoryId: data.category_id,
      brand: data.brand,
      active: data.active,
      createdViaPurchaseOrderId: data.created_via_purchase_order_id,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  async createProductVariants(
    variants: Omit<ProductVariant, "id" | "createdAt" | "updatedAt">[],
  ): Promise<ProductVariant[]> {
    if (variants.length === 0) return [];
    const supabase = this.supabase;

    const dbVariants = variants.map((v) => ({
      product_id: v.productId,
      sku: v.sku,
      price: v.price,
      compare_at_price: v.compareAtPrice ?? null,
      color: v.color,
      color_id: v.colorId,
      size: v.size,
      cost_eur: v.costEur,
      shipping_eur: v.shippingEur,
      exchange_rate: v.exchangeRate,
      cost_price_bs: v.costPriceBs,
      created_via_purchase_order_id: v.createdViaPurchaseOrderId ?? null,
    }));

    const { data, error } = await supabase.from("product_variants").insert(dbVariants).select();

    if (error) throw new Error(error.message);

    return (data as DbVariantWithInventory[]).map(mapVariant);
  }

  async deleteProductVariants(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const { error } = await this.supabase.from("product_variants").delete().in("id", ids);
    if (error) throw new Error(error.message);
  }

  async tagCreatedViaPurchaseOrder(
    orderId: string,
    ids: { productIds: string[]; variantIds: string[] },
  ): Promise<void> {
    if (ids.productIds.length > 0) {
      const { error } = await this.supabase
        .from("products")
        .update({ created_via_purchase_order_id: orderId })
        .in("id", ids.productIds);
      if (error) throw new Error(error.message);
    }
    if (ids.variantIds.length > 0) {
      const { error } = await this.supabase
        .from("product_variants")
        .update({ created_via_purchase_order_id: orderId })
        .in("id", ids.variantIds);
      if (error) throw new Error(error.message);
    }
  }

  async createProductImages(
    images: Omit<ProductImage, "id" | "createdAt">[],
  ): Promise<ProductImage[]> {
    if (images.length === 0) return [];
    const supabase = this.supabase;

    const dbImages = images.map((img) => ({
      product_id: img.productId,
      url: img.url,
      position: img.position,
      color: img.color,
      color_id: img.colorId,
    }));

    const { data, error } = await supabase.from("product_images").insert(dbImages).select();

    if (error) throw new Error(error.message);

    return (data as DbImage[]).map(mapImage);
  }

  async syncProductImages(
    productId: string,
    images: Omit<ProductImage, "id" | "createdAt" | "productId">[],
  ): Promise<ProductImage[]> {
    const supabase = this.supabase;

    // 1. Fetch current images to identify which ones to remove from storage
    const { data: currentImages, error: fetchError } = await supabase
      .from("product_images")
      .select("url")
      .eq("product_id", productId);

    if (fetchError) throw new Error(fetchError.message);

    // 2. Identify images that are being removed
    const newUrls = new Set(images.map((img) => img.url));
    const urlsToDelete = (currentImages as { url: string }[])
      .filter((img) => !newUrls.has(img.url))
      .map((img) => img.url);

    // 3. Delete from Storage
    if (urlsToDelete.length > 0) {
      const pathsToDelete = urlsToDelete
        .map((url) => this.getStoragePathFromUrl(url))
        .filter((path): path is string => !!path);

      if (pathsToDelete.length > 0) {
        const bucketName = process.env.NEXT_PUBLIC_SUPABASE_BUCKET_NAME || DEFAULT_BUCKET_NAME;
        await supabase.storage.from(bucketName).remove(pathsToDelete);
      }
    }

    // 4. Update Database: Delete existing image assignments
    const { error: deleteError } = await supabase
      .from("product_images")
      .delete()
      .eq("product_id", productId);

    if (deleteError) throw new Error(deleteError.message);

    // 5. Insert new image assignments
    if (images.length === 0) return [];

    const imagesToInsert = images.map((img) => ({
      product_id: productId,
      url: img.url,
      position: img.position,
      color: img.color,
      color_id: img.colorId,
    }));

    const { data, error } = await supabase.from("product_images").insert(imagesToInsert).select();

    if (error) throw new Error(error.message);
    return (data as unknown as DbImage[]).map(mapImage);
  }

  async updateProduct(id: string, productData: Partial<Product>): Promise<Product> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("products")
      .update({
        ...(productData.name && { name: productData.name }),
        ...(productData.slug && { slug: productData.slug }),
        ...(productData.description !== undefined && { description: productData.description }),
        ...(productData.category !== undefined && { category: productData.category }),
        ...(productData.categoryId !== undefined && { category_id: productData.categoryId }),
        ...(productData.brand !== undefined && { brand: productData.brand }),
        ...(productData.active !== undefined && { active: productData.active }),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      category: data.category,
      categoryId: data.category_id,
      brand: data.brand,
      active: data.active,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  async updateVariant(
    id: string,
    data: Partial<Omit<ProductVariant, "id" | "productId" | "createdAt" | "updatedAt">>,
  ): Promise<ProductVariant> {
    const supabase = this.supabase;

    // 1. Check if SKU is changing and if the new SKU is already taken
    if (data.sku) {
      await this.ensureSkuIsAvailable(id, data.sku);
    }

    // 2. Build update payload (Cleaning up complexity of inline logical spreads)
    const updatePayload: Partial<DbVariant> = {
      updated_at: new Date().toISOString(),
    };

    if (data.sku !== undefined) updatePayload.sku = data.sku;
    if (data.price !== undefined) updatePayload.price = data.price;
    if (data.compareAtPrice !== undefined) updatePayload.compare_at_price = data.compareAtPrice;
    if (data.color !== undefined) updatePayload.color = data.color;
    if (data.colorId !== undefined) updatePayload.color_id = data.colorId;
    if (data.size !== undefined) updatePayload.size = data.size;
    if (data.costEur !== undefined) updatePayload.cost_eur = data.costEur;
    if (data.shippingEur !== undefined) updatePayload.shipping_eur = data.shippingEur;
    if (data.exchangeRate !== undefined) updatePayload.exchange_rate = data.exchangeRate;
    if (data.costPriceBs !== undefined) updatePayload.cost_price_bs = data.costPriceBs;

    const { data: updated, error } = await supabase
      .from("product_variants")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return mapVariant(updated as DbVariantWithInventory);
  }

  async deleteProduct(id: string): Promise<boolean> {
    const supabase = this.supabase;

    // 1. Fetch images to delete from Storage
    const { data: images, error: fetchError } = await supabase
      .from("product_images")
      .select("url")
      .eq("product_id", id);

    if (!fetchError && images && images.length > 0) {
      const pathsToDelete = images
        .map((img) => this.getStoragePathFromUrl(img.url))
        .filter((path): path is string => !!path);

      if (pathsToDelete.length > 0) {
        const bucketName = process.env.NEXT_PUBLIC_SUPABASE_BUCKET_NAME || DEFAULT_BUCKET_NAME;
        await supabase.storage.from(bucketName).remove(pathsToDelete);
      }
    }

    // 2. Delete the product (DB should cascade to variants/images if configured, but let's be safe)
    const { error } = await supabase.from("products").delete().eq("id", id);

    if (error) throw new Error(error.message);
    return true;
  }

  // --- Category CRUD ---
  async createCategory(category: Omit<Category, "id">): Promise<Category> {
    const { data, error } = await this.supabase
      .from("categories")
      .insert([category])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Category;
  }

  async updateCategory(id: string, category: Partial<Category>): Promise<Category> {
    const { data, error } = await this.supabase
      .from("categories")
      .update(category)
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Category;
  }

  async deleteCategory(id: string): Promise<void> {
    // Check for associated products
    const { count, error: countError } = await this.supabase
      .from("products")
      .select("*", { count: "exact", head: true })
      .eq("category_id", id);

    if (countError) throw new Error(countError.message);
    if (count && count > 0) {
      throw new Error(
        `No se puede eliminar la categoría porque tiene ${count} producto(s) asociado(s).`,
      );
    }

    const { error } = await this.supabase.from("categories").delete().eq("id", id);

    if (error) throw new Error(error.message);
  }

  // --- Color CRUD ---
  async createColor(color: Omit<Color, "id">): Promise<Color> {
    const { data, error } = await this.supabase
      .from("colors")
      .insert([
        {
          name: color.name,
          hex_code: color.hexCode,
        },
      ])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return {
      id: data.id,
      name: data.name,
      hexCode: data.hex_code,
    };
  }

  async updateColor(id: string, color: Partial<Color>): Promise<Color> {
    const { data, error } = await this.supabase
      .from("colors")
      .update({
        ...(color.name && { name: color.name }),
        ...(color.hexCode !== undefined && { hex_code: color.hexCode }),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return {
      id: data.id,
      name: data.name,
      hexCode: data.hex_code,
    };
  }

  async deleteColor(id: string): Promise<void> {
    // 1. Check associated variants
    const { count: variantCount, error: vError } = await this.supabase
      .from("product_variants")
      .select("*", { count: "exact", head: true })
      .eq("color_id", id);

    if (vError) throw new Error(vError.message);
    if (variantCount && variantCount > 0) {
      throw new Error(
        `No se puede eliminar el color porque está siendo usado en ${variantCount} variante(s).`,
      );
    }

    // 2. Check associated images
    const { count: imageCount, error: iError } = await this.supabase
      .from("product_images")
      .select("*", { count: "exact", head: true })
      .eq("color_id", id);

    if (iError) throw new Error(iError.message);
    if (imageCount && imageCount > 0) {
      throw new Error(
        `No se puede eliminar el color porque está siendo usado en ${imageCount} foto(s).`,
      );
    }

    const { error } = await this.supabase.from("colors").delete().eq("id", id);

    if (error) throw new Error(error.message);
  }
}
