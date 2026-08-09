import { describe, it, expect, vi, beforeEach } from "vitest";
import { CancelPurchaseOrder } from "./CancelPurchaseOrder";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";

describe("CancelPurchaseOrder Use Case", () => {
  let cancelPurchaseOrder: CancelPurchaseOrder;
  let mockCollectionRepo: ICollectionRepository;

  beforeEach(() => {
    mockCollectionRepo = {
      cancelPurchaseOrder: vi.fn(),
    } as unknown as ICollectionRepository;

    cancelPurchaseOrder = new CancelPurchaseOrder(mockCollectionRepo);
  });

  it("debería cancelar el pedido sin borrar catálogo por defecto", async () => {
    vi.mocked(mockCollectionRepo.cancelPurchaseOrder).mockResolvedValue(true);

    const result = await cancelPurchaseOrder.execute("order_123");

    expect(result).toBe(true);
    expect(mockCollectionRepo.cancelPurchaseOrder).toHaveBeenCalledWith("order_123", false);
  });

  it("debería propagar deleteCatalog=true al repositorio cuando se solicita", async () => {
    vi.mocked(mockCollectionRepo.cancelPurchaseOrder).mockResolvedValue(true);

    await cancelPurchaseOrder.execute("order_123", true);

    expect(mockCollectionRepo.cancelPurchaseOrder).toHaveBeenCalledWith("order_123", true);
  });
});
