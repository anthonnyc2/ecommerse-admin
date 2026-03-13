import { IProductRepository } from "../domain/repositories/IProductRepository";
import { Product, ProductImage, ProductVariant } from "../domain/entities/Product";

/**
 * Creates a product alongside its variants and images.
 * Returns the fully hydrated active product.
 */
export class CreateProduct {
  constructor(private productRepository: IProductRepository) {}

  async execute(
    productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
    variantsData: Omit<ProductVariant, 'id' | 'productId' | 'createdAt' | 'updatedAt'>[],
    imagesData: Omit<ProductImage, 'id' | 'productId' | 'createdAt'>[]
  ) {
    if (!productData.name) throw new Error("Product name is required");
    if (!productData.slug) throw new Error("Product slug is required");
    if (variantsData.length === 0) throw new Error("At least one variant must be provided");

    // 1. Create Base Product
    const product = await this.productRepository.createProduct(productData);

    // 2. Map and Create Variants
    const variantsToCreate = variantsData.map(v => ({
      ...v,
      productId: product.id
    }));
    const createdVariants = await this.productRepository.createProductVariants(variantsToCreate);

    // 3. Map and Create Images
    const imagesToCreate = imagesData.map(img => ({
      ...img,
      productId: product.id
    }));
    const createdImages = await this.productRepository.createProductImages(imagesToCreate);

    // Return aggregated shape
    return {
      ...product,
      variants: createdVariants,
      images: createdImages
    };
  }
}
