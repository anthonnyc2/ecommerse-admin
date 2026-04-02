import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdatePurchaseOrder, UpdatePurchaseOrderInput } from "./UpdatePurchaseOrder";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

describe("UpdatePurchaseOrder Use Case", () => {
  let updatePurchaseOrder: UpdatePurchaseOrder;
  let mockCollectionRepo: ICollectionRepository;
  let mockFinancialRepo: IFinancialRepository;

  beforeEach(() => {
    mockCollectionRepo = {
      updatePurchaseOrder: vi.fn(),
    } as unknown as ICollectionRepository;

    mockFinancialRepo = {
      deleteTransactionByReference: vi.fn(),
      createTransaction: vi.fn(),
    } as unknown as IFinancialRepository;

    updatePurchaseOrder = new UpdatePurchaseOrder(mockCollectionRepo, mockFinancialRepo);
  });

  const mockOrder: PurchaseOrderWithItems = {
    id: "order_123",
    collectionId: "coll_1",
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    supplier: "Updated Supplier",
    status: "PENDING",
    shippingEur: 0,
    items: [],
    createdAt: "2026-04-01T10:00:00Z",
  };

  it("debería actualizar el pedido y reemplazar la transacción financiera previa", async () => {
    vi.mocked(mockCollectionRepo.updatePurchaseOrder).mockResolvedValue(mockOrder);

    const input: UpdatePurchaseOrderInput = {
      orderId: "order_123",
      collectionId: "coll_1",
      orderDate: "2026-04-01",
      exchangeRate: 8.5,
      items: [{ variantId: "v1", quantityOrdered: 5, costEur: 10 }],
      registrarPago: true,
      accountId: "acc_1",
      accountCurrency: "BOB",
    };

    await updatePurchaseOrder.execute(input);

    expect(mockCollectionRepo.updatePurchaseOrder).toHaveBeenCalled();

    // Verificación crucial: Debería borrar la transacción vieja ANTES de crear la nueva
    expect(mockFinancialRepo.deleteTransactionByReference).toHaveBeenCalledWith(
      "PURCHASE_ORDER",
      "order_123",
    );
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 5 * 10 * 8.5, // 425 BOB
      }),
    );
  });
});
