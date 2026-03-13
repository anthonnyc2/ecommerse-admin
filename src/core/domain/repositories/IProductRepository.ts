import { Product, ProductWithDetails, ProductVariant, ProductImage } from "../entities/Product";

export interface IProductRepository {
  getAllProducts(): Promise<ProductWithDetails[]>;
  getProductBySlug(slug: string): Promise<ProductWithDetails | null>;
  getProductById(id: string): Promise<ProductWithDetails | null>;
  createProduct(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product>;
  createProductVariants(variants: Omit<ProductVariant, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<ProductVariant[]>;
  createProductImages(images: Omit<ProductImage, 'id' | 'createdAt'>[]): Promise<ProductImage[]>;
  updateProduct(id: string, product: Partial<Product>): Promise<Product>;
  deleteProduct(id: string): Promise<boolean>;
}
