import { IProductRepository } from "../domain/repositories/IProductRepository";

export class GetProductDetails {
  constructor(private productRepository: IProductRepository) {}

  async execute(slug: string) {
    return this.productRepository.getProductBySlug(slug);
  }
}
