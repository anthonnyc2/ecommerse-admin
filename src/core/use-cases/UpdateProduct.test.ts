import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdateProduct } from "./UpdateProduct";
import { IProductRepository } from "../domain/repositories/IProductRepository";
import { Product } from "../domain/entities/Product";

describe("UpdateProduct Use Case", () => {
  let updateProduct: UpdateProduct;
  let mockProductRepo: IProductRepository;

  beforeEach(() => {
    mockProductRepo = {
      updateProduct: vi.fn(),
    } as unknown as IProductRepository;

    updateProduct = new UpdateProduct(mockProductRepo);
  });

  it("debería lanzar un error si el id del producto está vacío", async () => {
    await expect(updateProduct.execute("", { name: "New Name" })).rejects.toThrow(
      "Product ID is required",
    );
  });

  it("debería actualizar el producto correctamente", async () => {
    const productId = "prod_1";
    const updateData: Partial<Product> = { name: "New Name", active: false };
    const mockUpdatedProduct: Product = {
      id: productId,
      name: "New Name",
      slug: "old-slug",
      description: "Old Desc",
      category: "Old Cat",
      categoryId: "cat_1",
      brand: "Old Brand",
      active: false,
      createdAt: "2024-03-31T00:00:00Z",
      updatedAt: "2024-03-31T01:00:00Z",
    };

    vi.mocked(mockProductRepo.updateProduct).mockResolvedValue(mockUpdatedProduct);

    const result = await updateProduct.execute(productId, updateData);

    expect(result).toEqual(mockUpdatedProduct);
    expect(mockProductRepo.updateProduct).toHaveBeenCalledWith(productId, updateData);
  });
});
