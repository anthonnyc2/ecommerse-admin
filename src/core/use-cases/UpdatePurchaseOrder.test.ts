import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdatePurchaseOrder, UpdatePurchaseOrderInput } from "./UpdatePurchaseOrder";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

describe("UpdatePurchaseOrder Use Case", () => {
  let updatePurchaseOrder: UpdatePurchaseOrder;
  let mockCollectionRepo: ICollectionRepository;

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
      updatePurchaseOrderFull: vi.fn().mockResolvedValue(mockOrder),
    } as unknown as ICollectionRepository;

    updatePurchaseOrder = new UpdatePurchaseOrder(mockCollectionRepo);
  });

  it("debería actualizar el pedido sin pagos si payments está vacío", async () => {
    await updatePurchaseOrder.execute(baseInput);

    expect(mockCollectionRepo.updatePurchaseOrderFull).toHaveBeenCalledWith(
      MOCK_ORDER_ID,
      expect.objectContaining({ items: baseInput.items, payments: undefined }),
    );
  });

  it("debería adjuntar la descripción de edición a cada pago", async () => {
    await updatePurchaseOrder.execute({
      ...baseInput,
      payments: [
        { accountId: "acc_gift", amount: 80, currency: "EUR" },
        { accountId: "acc_meru", amount: 20, currency: "USD", exchangeRate: 1.0 },
      ],
    });

    expect(mockCollectionRepo.updatePurchaseOrderFull).toHaveBeenCalledWith(
      MOCK_ORDER_ID,
      expect.objectContaining({
        payments: [
          expect.objectContaining({
            accountId: "acc_gift",
            amount: 80,
            description: expect.any(String),
          }),
          expect.objectContaining({
            accountId: "acc_meru",
            amount: 20,
            description: expect.any(String),
          }),
        ],
      }),
    );
  });

  it("debería propagar el error del repositorio sin haber perdido nada localmente", async () => {
    vi.mocked(mockCollectionRepo.updatePurchaseOrderFull).mockRejectedValue(
      new Error("Fondos insuficientes"),
    );

    await expect(
      updatePurchaseOrder.execute({
        ...baseInput,
        payments: [{ accountId: "acc_1", amount: 999, currency: "EUR" }],
      }),
    ).rejects.toThrow("Fondos insuficientes");
  });

  it("debería lanzar error si items está vacío", async () => {
    await expect(updatePurchaseOrder.execute({ ...baseInput, items: [] })).rejects.toThrow(
      "Debes agregar al menos un producto al pedido.",
    );
    expect(mockCollectionRepo.updatePurchaseOrderFull).not.toHaveBeenCalled();
  });
});
