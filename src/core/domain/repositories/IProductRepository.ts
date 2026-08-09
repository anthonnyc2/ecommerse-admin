import {
  Product,
  ProductWithDetails,
  ProductVariant,
  ProductImage,
  PublicProductWithDetails,
  Category,
  Color,
} from "../entities/Product";

export interface CatalogFilters {
  category?: string[];
  colors?: string[];
  sizes?: string[];
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
  search?: string;
}

export type CatalogSortBy = "price-asc" | "price-desc" | "name-asc" | "name-desc" | "mix";

export interface IProductRepository {
  getAllProducts(): Promise<ProductWithDetails[]>;
  getPaginatedProducts(options: {
    page: number;
    limit: number;
    search?: string;
    category?: string;
    color?: string;
    status?: "active" | "inactive";
    stockLevel?: "low" | "out";
    sortBy?: "recent" | "name" | "price-asc" | "price-desc";
  }): Promise<{ products: ProductWithDetails[]; total: number }>;
  getProductCount(): Promise<number>;
  getCatalogProducts(
    filters?: CatalogFilters,
    sortBy?: CatalogSortBy,
  ): Promise<{ products: PublicProductWithDetails[]; total: number }>;
  getPublicProductBySlug(slug: string): Promise<PublicProductWithDetails | null>;
  getCatalogFilters(): Promise<{ categories: string[]; colors: string[]; sizes: string[] }>;
  getAllCategories(onlyInUse?: boolean): Promise<Category[]>;
  createCategory(category: Omit<Category, "id">): Promise<Category>;
  updateCategory(id: string, category: Partial<Category>): Promise<Category>;
  deleteCategory(id: string): Promise<void>;
  getAllColors(onlyInUse?: boolean): Promise<Color[]>;
  createColor(color: Omit<Color, "id">): Promise<Color>;
  updateColor(id: string, color: Partial<Color>): Promise<Color>;
  deleteColor(id: string): Promise<void>;
  getProductBySlug(slug: string): Promise<ProductWithDetails | null>;
  getProductById(id: string): Promise<ProductWithDetails | null>;
  createProduct(product: Omit<Product, "id" | "createdAt" | "updatedAt">): Promise<Product>;
  createProductVariants(
    variants: Omit<ProductVariant, "id" | "createdAt" | "updatedAt">[],
  ): Promise<ProductVariant[]>;
  deleteProductVariants(ids: string[]): Promise<void>;
  /**
   * Marca productos/variantes como creados por `orderId`. Se llama DESPUÉS de
   * que el pedido ya existe (la columna tiene FK a purchase_orders), nunca antes.
   */
  tagCreatedViaPurchaseOrder(
    orderId: string,
    ids: { productIds: string[]; variantIds: string[] },
  ): Promise<void>;
  createProductImages(images: Omit<ProductImage, "id" | "createdAt">[]): Promise<ProductImage[]>;
  syncProductImages(
    productId: string,
    images: Omit<ProductImage, "id" | "createdAt" | "productId">[],
  ): Promise<ProductImage[]>;
  updateProduct(id: string, product: Partial<Product>): Promise<Product>;
  updateVariant(
    id: string,
    data: Partial<Omit<ProductVariant, "id" | "productId" | "createdAt" | "updatedAt">>,
  ): Promise<ProductVariant>;
  deleteProduct(id: string): Promise<boolean>;
}
