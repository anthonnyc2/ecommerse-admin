import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetProductCount } from "./GetProductCount";
import { IProductRepository } from "../domain/repositories/IProductRepository";

describe("GetProductCount Use Case", () => {
  let getProductCount: GetProductCount;
  let mockProductRepo: IProductRepository;

  beforeEach(() => {
    mockProductRepo = {
      getProductCount: vi.fn(),
    } as unknown as IProductRepository;

    getProductCount = new GetProductCount(mockProductRepo);
  });

  it("debería devolver el conteo de productos correctamente", async () => {
    vi.mocked(mockProductRepo.getProductCount).mockResolvedValue(42);

    const result = await getProductCount.execute();

    expect(result).toBe(42);
    expect(mockProductRepo.getProductCount).toHaveBeenCalledTimes(1);
  });

  it("debería devolver cero si no hay productos", async () => {
    vi.mocked(mockProductRepo.getProductCount).mockResolvedValue(0);

    const result = await getProductCount.execute();

    expect(result).toBe(0);
    expect(mockProductRepo.getProductCount).toHaveBeenCalledTimes(1);
  });

  it("debería propagar el error si el repositorio falla", async () => {
    vi.mocked(mockProductRepo.getProductCount).mockRejectedValue(new Error("Database error"));

    await expect(getProductCount.execute()).rejects.toThrow("Database error");
  });
});
