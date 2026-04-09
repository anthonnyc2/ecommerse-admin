import { describe, it, expect, vi, beforeEach } from "vitest";
import { CancelPurchaseOrder } from "./CancelPurchaseOrder";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";

describe("CancelPurchaseOrder Use Case", () => {
  let cancelPurchaseOrder: CancelPurchaseOrder;
  let mockCollectionRepo: ICollectionRepository;
  let mockFinancialRepo: IFinancialRepository;

  beforeEach(() => {
    mockCollectionRepo = {
      cancelPurchaseOrder: vi.fn(),
    } as unknown as ICollectionRepository;

    mockFinancialRepo = {
      deleteTransactionByReference: vi.fn(),
    } as unknown as IFinancialRepository;

    cancelPurchaseOrder = new CancelPurchaseOrder(mockCollectionRepo, mockFinancialRepo);
  });

  it("debería cancelar el pedido y eliminar sus transacciones financieras", async () => {
    vi.mocked(mockCollectionRepo.cancelPurchaseOrder).mockResolvedValue(true);

    const result = await cancelPurchaseOrder.execute("order_123");

    expect(result).toBe(true);
    expect(mockCollectionRepo.cancelPurchaseOrder).toHaveBeenCalledWith("order_123");

    /***
     * Verificación financiera: Limpiar all rastro de gastos asociados
     *  */
    expect(mockFinancialRepo.deleteTransactionByReference).toHaveBeenCalledWith(
      "PURCHASE_ORDER",
      "order_123",
    );
  });
});
