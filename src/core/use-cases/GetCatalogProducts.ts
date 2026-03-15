import { PublicProductWithDetails } from "../domain/entities/Product";
import { CatalogFilters, CatalogSortBy, IProductRepository } from "../domain/repositories/IProductRepository";

export class GetCatalogProducts {
  constructor(private productRepository: IProductRepository) {}

  async execute(filters?: CatalogFilters, sortBy?: CatalogSortBy): Promise<{ products: PublicProductWithDetails[], total: number }> {
    return this.productRepository.getCatalogProducts(filters, sortBy);
  }
}
