import { describe, it, expect, vi, beforeEach } from "vitest";
import { ReversePurchaseOrder } from "./ReversePurchaseOrder";
import { OrderReversalBlockedError } from "../domain/errors/OrderReversalBlockedError";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { PurchaseOrderWithItems, ConsumedLotInfo } from "../domain/entities/Collection";

describe("ReversePurchaseOrder Use Case", () => {
  let reversePurchaseOrder: ReversePurchaseOrder;
  let mockCollectionRepo: ICollectionRepository;

  const MOCK_ORDER_ID = "order_123";

  const baseOrder: PurchaseOrderWithItems = {
    id: MOCK_ORDER_ID,
    collectionId: "coll_123",
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    status: "RECEIVED",
    items: [],
  };

  beforeEach(() => {
    mockCollectionRepo = {
      getPurchaseOrderById: vi.fn(),
      getConsumedLotsForOrder: vi.fn().mockResolvedValue([]),
      reversePurchaseOrder: vi.fn(),
    } as unknown as ICollectionRepository;

    reversePurchaseOrder = new ReversePurchaseOrder(mockCollectionRepo);
  });

  it("lanza error si el pedido no existe", async () => {
    vi.mocked(mockCollectionRepo.getPurchaseOrderById).mockResolvedValue(null);

    await expect(reversePurchaseOrder.execute(MOCK_ORDER_ID)).rejects.toThrow(
      "Pedido no encontrado.",
    );
    expect(mockCollectionRepo.reversePurchaseOrder).not.toHaveBeenCalled();
  });

  it.each(["PENDING", "CANCELLED", "REVERSED"] as const)(
    "rechaza revertir un pedido en estado %s",
    async (status) => {
      vi.mocked(mockCollectionRepo.getPurchaseOrderById).mockResolvedValue({
        ...baseOrder,
        status,
      });

      await expect(reversePurchaseOrder.execute(MOCK_ORDER_ID)).rejects.toThrow(
        `No se puede revertir un pedido en estado ${status}.`,
      );
      expect(mockCollectionRepo.reversePurchaseOrder).not.toHaveBeenCalled();
    },
  );

  it.each(["RECEIVED", "PARTIAL"] as const)(
    "permite revertir un pedido %s sin lotes consumidos",
    async (status) => {
      vi.mocked(mockCollectionRepo.getPurchaseOrderById).mockResolvedValue({
        ...baseOrder,
        status,
      });
      vi.mocked(mockCollectionRepo.getConsumedLotsForOrder).mockResolvedValue([]);
      vi.mocked(mockCollectionRepo.reversePurchaseOrder).mockResolvedValue({
        ...baseOrder,
        status: "REVERSED",
      });

      const result = await reversePurchaseOrder.execute(MOCK_ORDER_ID, "motivo de prueba");

      expect(result.status).toBe("REVERSED");
      expect(mockCollectionRepo.reversePurchaseOrder).toHaveBeenCalledWith(
        MOCK_ORDER_ID,
        "motivo de prueba",
      );
    },
  );

  it("bloquea la reversión si hay lotes consumidos y no llama al repositorio", async () => {
    vi.mocked(mockCollectionRepo.getPurchaseOrderById).mockResolvedValue(baseOrder);
    const consumed: ConsumedLotInfo[] = [
      {
        purchaseOrderItemId: "item_1",
        variantId: "var_1",
        variantSku: "SKU1",
        lotId: "lot_1",
        initialQuantity: 10,
        remainingQuantity: 4,
        consumedQuantity: 6,
      },
    ];
    vi.mocked(mockCollectionRepo.getConsumedLotsForOrder).mockResolvedValue(consumed);

    await expect(reversePurchaseOrder.execute(MOCK_ORDER_ID)).rejects.toBeInstanceOf(
      OrderReversalBlockedError,
    );
    expect(mockCollectionRepo.reversePurchaseOrder).not.toHaveBeenCalled();
  });
});
