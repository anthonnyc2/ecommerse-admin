import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetCatalogFilters } from "./GetCatalogFilters";
import { IProductRepository } from "../domain/repositories/IProductRepository";

describe("GetCatalogFilters Use Case", () => {
  let getCatalogFilters: GetCatalogFilters;
  let mockProductRepo: IProductRepository;

  beforeEach(() => {
    mockProductRepo = {
      getCatalogFilters: vi.fn(),
    } as unknown as IProductRepository;

    getCatalogFilters = new GetCatalogFilters(mockProductRepo);
  });

  it("should return catalog filters successfully", async () => {
    const mockFilters = {
      categories: ["Ropa", "Accesorios"],
      colors: ["Azul", "Rojo"],
      sizes: ["S", "M", "L"],
    };

    vi.mocked(mockProductRepo.getCatalogFilters).mockResolvedValue(mockFilters);

    const result = await getCatalogFilters.execute();

    expect(result).toEqual(mockFilters);
    expect(mockProductRepo.getCatalogFilters).toHaveBeenCalledTimes(1);
  });
});
