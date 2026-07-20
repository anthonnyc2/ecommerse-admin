import { describe, it, expect, vi } from "vitest";
import { OrderDeletionForbiddenError } from "@/core/domain/errors/OrderDeletionForbiddenError";
import { DeletePurchaseOrder } from "./DeletePurchaseOrder";

const mockRepo = {
  getPurchaseOrderById: vi.fn(),
  deletePurchaseOrder: vi.fn(),
};

describe("DeletePurchaseOrder use case", () => {
  it("rejects deletion of an order in RECEIVED status", async () => {
    mockRepo.getPurchaseOrderById.mockResolvedValue({ status: "RECEIVED" });
    const useCase = new DeletePurchaseOrder(mockRepo as any);
    await expect(useCase.execute("order-1")).rejects.toBeInstanceOf(OrderDeletionForbiddenError);
    expect(mockRepo.deletePurchaseOrder).not.toHaveBeenCalled();
  });

  it("rejects deletion of an order in PARTIAL status", async () => {
    mockRepo.getPurchaseOrderById.mockResolvedValue({ status: "PARTIAL" });
    const useCase = new DeletePurchaseOrder(mockRepo as any);
    await expect(useCase.execute("order-1")).rejects.toBeInstanceOf(OrderDeletionForbiddenError);
  });

  it("allows deletion when status is PENDING", async () => {
    mockRepo.getPurchaseOrderById.mockResolvedValue({ status: "PENDING" });
    mockRepo.deletePurchaseOrder.mockResolvedValue(true);
    const useCase = new DeletePurchaseOrder(mockRepo as any);
    await expect(useCase.execute("order-1")).resolves.toBe(true);
  });

  it("allows deletion when status is CANCELLED", async () => {
    mockRepo.getPurchaseOrderById.mockResolvedValue({ status: "CANCELLED" });
    mockRepo.deletePurchaseOrder.mockResolvedValue(true);
    const useCase = new DeletePurchaseOrder(mockRepo as any);
    await expect(useCase.execute("order-1")).resolves.toBe(true);
  });
});
