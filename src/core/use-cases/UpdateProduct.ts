import { IProductRepository } from "../domain/repositories/IProductRepository";
import { Product } from "../domain/entities/Product";

export class UpdateProduct {
  constructor(private productRepository: IProductRepository) {}

  async execute(id: string, productData: Partial<Product>) {
    if (!id) throw new Error("Product ID is required");

    return this.productRepository.updateProduct(id, productData);
  }
}
