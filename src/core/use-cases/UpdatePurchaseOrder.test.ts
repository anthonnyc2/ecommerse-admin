import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdatePurchaseOrder, UpdatePurchaseOrderInput } from "./UpdatePurchaseOrder";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

describe("UpdatePurchaseOrder Use Case", () => {
  let updatePurchaseOrder: UpdatePurchaseOrder;
  let mockCollectionRepo: ICollectionRepository;
  let mockFinancialRepo: IFinancialRepository;

  const MOCK_ORDER_ID = "order_123";
  const MOCK_COLL_ID = "coll_123";

  const mockOrder: PurchaseOrderWithItems = {
    id: MOCK_ORDER_ID,
    collectionId: MOCK_COLL_ID,
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    supplier: "Supplier",
    status: "PENDING",
    shippingEur: 0,
    items: [],
    createdAt: "2026-04-01T10:00:00Z",
  };

  const baseInput: UpdatePurchaseOrderInput = {
    orderId: MOCK_ORDER_ID,
    collectionId: MOCK_COLL_ID,
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    items: [{ variantId: "var_1", quantityOrdered: 5, costEur: 20 }],
    supplier: "Supplier",
  };

  beforeEach(() => {
    mockCollectionRepo = {
      updatePurchaseOrder: vi.fn().mockResolvedValue(mockOrder),
    } as unknown as ICollectionRepository;

    mockFinancialRepo = {
      createTransaction: vi.fn(),
      deleteTransactionByReference: vi.fn(),
    } as unknown as IFinancialRepository;

    updatePurchaseOrder = new UpdatePurchaseOrder(mockCollectionRepo, mockFinancialRepo);
  });

  it("debería actualizar el pedido sin pagos si payments está vacío", async () => {
    await updatePurchaseOrder.execute(baseInput);

    expect(mockCollectionRepo.updatePurchaseOrder).toHaveBeenCalled();
    expect(mockFinancialRepo.deleteTransactionByReference).not.toHaveBeenCalled();
    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
  });

  it("debería reemplazar transacciones existentes al registrar pagos", async () => {
    await updatePurchaseOrder.execute({
      ...baseInput,
      payments: [{ accountId: "acc_gift", amount: 100, currency: "EUR" }],
    });

    expect(mockFinancialRepo.deleteTransactionByReference).toHaveBeenCalledWith(
      "PURCHASE_ORDER",
      MOCK_ORDER_ID,
    );
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledOnce();
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: "acc_gift", amount: 100, currency: "EUR" }),
    );
  });

  it("debería crear dos transacciones para pago dividido", async () => {
    await updatePurchaseOrder.execute({
      ...baseInput,
      payments: [
        { accountId: "acc_gift", amount: 80, currency: "EUR" },
        { accountId: "acc_meru", amount: 20, currency: "USD", exchangeRate: 1.0 },
      ],
    });

    expect(mockFinancialRepo.deleteTransactionByReference).toHaveBeenCalledOnce();
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledTimes(2);
  });

  it("debería lanzar error si items está vacío", async () => {
    await expect(updatePurchaseOrder.execute({ ...baseInput, items: [] })).rejects.toThrow(
      "Debes agregar al menos un producto al pedido.",
    );
  });
});
