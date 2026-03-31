import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdateStock } from "./UpdateStock";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";
import { Inventory } from "../domain/entities/Inventory";

describe("UpdateStock Use Case", () => {
  let updateStock: UpdateStock;
  let mockInventoryRepo: IInventoryRepository;

  beforeEach(() => {
    mockInventoryRepo = {
      updateStock: vi.fn(),
    } as unknown as IInventoryRepository;

    updateStock = new UpdateStock(mockInventoryRepo);
  });

  it("should throw an error if variantId is missing", async () => {
    await expect(updateStock.execute("", 10, "RESTOCK")).rejects.toThrow("Variant ID is required");
  });

  it("should throw an error if quantity is zero", async () => {
    await expect(updateStock.execute("v_1", 0, "RESTOCK")).rejects.toThrow(
      "Quantity must not be zero",
    );
  });

  it("should update stock successfully", async () => {
    const mockInventory: Inventory = {
      variantId: "v_1",
      stock: 10,
    };

    vi.mocked(mockInventoryRepo.updateStock).mockResolvedValue(mockInventory);

    const result = await updateStock.execute("v_1", 10, "RESTOCK", "ref_1");

    expect(result).toEqual(mockInventory);
    expect(mockInventoryRepo.updateStock).toHaveBeenCalledWith("v_1", 10, "RESTOCK", "ref_1");
  });
});
