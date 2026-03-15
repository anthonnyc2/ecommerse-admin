import { PublicProductWithDetails } from "../domain/entities/Product";
import { IProductRepository } from "../domain/repositories/IProductRepository";

export class GetPublicProductBySlug {
  constructor(private productRepository: IProductRepository) {}

  async execute(slug: string): Promise<PublicProductWithDetails | null> {
    return this.productRepository.getPublicProductBySlug(slug);
  }
}
