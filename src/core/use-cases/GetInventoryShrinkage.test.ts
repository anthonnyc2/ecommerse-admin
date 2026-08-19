import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetInventoryShrinkage } from "./GetInventoryShrinkage";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";

describe("GetInventoryShrinkage Use Case", () => {
  let getInventoryShrinkage: GetInventoryShrinkage;
  let mockInventoryRepo: IInventoryRepository;

  beforeEach(() => {
    mockInventoryRepo = {
      getShrinkageValue: vi.fn(),
    } as unknown as IInventoryRepository;

    getInventoryShrinkage = new GetInventoryShrinkage(mockInventoryRepo);
  });

  it("delegates to the repository with the given date range and returns its result", async () => {
    vi.mocked(mockInventoryRepo.getShrinkageValue).mockResolvedValue({
      totalValue: 450,
      totalUnits: 3,
    });

    const result = await getInventoryShrinkage.execute("2026-08-01", "2026-08-31");

    expect(mockInventoryRepo.getShrinkageValue).toHaveBeenCalledWith("2026-08-01", "2026-08-31");
    expect(result).toEqual({ totalValue: 450, totalUnits: 3 });
  });
});
