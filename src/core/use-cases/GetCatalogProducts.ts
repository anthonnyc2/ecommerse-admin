import { IProductRepository } from "../domain/repositories/IProductRepository";

export class GetCatalogProducts {
  constructor(private productRepository: IProductRepository) {}

  async execute() {
    return this.productRepository.getAllProducts();
  }
}
