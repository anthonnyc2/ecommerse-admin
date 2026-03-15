import { IProductRepository } from "../domain/repositories/IProductRepository";

export class GetCatalogFilters {
  constructor(private productRepository: IProductRepository) {}

  async execute(): Promise<{ categories: string[], colors: string[], sizes: string[] }> {
    return this.productRepository.getCatalogFilters();
  }
}
