import { IProductRepository } from "../domain/repositories/IProductRepository";

export class GetProductCount {
  constructor(private productRepository: IProductRepository) {}

  async execute(): Promise<number> {
    return this.productRepository.getProductCount();
  }
}
