import { describe, it, expect, vi, beforeEach } from "vitest";
import { RegisterPurchaseOrder, RegisterPurchaseOrderInput } from "./RegisterPurchaseOrder";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

describe("RegisterPurchaseOrder Use Case", () => {
  let registerPurchaseOrder: RegisterPurchaseOrder;
  let mockCollectionRepo: ICollectionRepository;

  const MOCK_SUPPLIER = "Test Supplier";
  const MOCK_ORDER_ID = "order_123";
  const MOCK_COLL_ID = "coll_123";

  beforeEach(() => {
    mockCollectionRepo = {
      createPurchaseOrderFull: vi.fn(),
    } as unknown as ICollectionRepository;

    registerPurchaseOrder = new RegisterPurchaseOrder(mockCollectionRepo);
  });

  const mockSavedOrder: PurchaseOrderWithItems = {
    id: MOCK_ORDER_ID,
    collectionId: MOCK_COLL_ID,
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    supplier: MOCK_SUPPLIER,
    status: "PENDING",
    shippingEur: 0,
    items: [
      {
        id: "item_1",
        purchaseOrderId: MOCK_ORDER_ID,
        variantId: "var_1",
        quantityOrdered: 10,
        quantityReceived: 0,
        costEur: 15,
        costPriceBs: 0,
        variantSku: "SKU1",
        variantColor: "Red",
        variantSize: "M",
      },
    ],
    createdAt: "2026-04-01T10:00:00Z",
  };

  const baseInput: RegisterPurchaseOrderInput = {
    collectionId: MOCK_COLL_ID,
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    items: [{ variantId: "var_1", quantityOrdered: 10, costEur: 15 }],
    supplier: MOCK_SUPPLIER,
  };

  it("debería registrar el pedido sin pagos si payments está vacío", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrderFull).mockResolvedValue(mockSavedOrder);

    await registerPurchaseOrder.execute(baseInput);

    expect(mockCollectionRepo.createPurchaseOrderFull).toHaveBeenCalledWith(
      expect.objectContaining({
        collectionId: MOCK_COLL_ID,
        items: baseInput.items,
        payments: undefined,
      }),
    );
  });

  it("debería adjuntar la descripción del pago a cada transacción", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrderFull).mockResolvedValue(mockSavedOrder);

    await registerPurchaseOrder.execute({
      ...baseInput,
      payments: [
        { accountId: "acc_gift", amount: 100, currency: "EUR" },
        { accountId: "acc_meru", amount: 50, currency: "USD", exchangeRate: 1.0 },
      ],
    });

    expect(mockCollectionRepo.createPurchaseOrderFull).toHaveBeenCalledWith(
      expect.objectContaining({
        payments: [
          expect.objectContaining({
            accountId: "acc_gift",
            amount: 100,
            description: expect.any(String),
          }),
          expect.objectContaining({
            accountId: "acc_meru",
            amount: 50,
            description: expect.any(String),
          }),
        ],
      }),
    );
  });

  it("debería propagar el error del repositorio (ej. fondos insuficientes) sin crear nada más", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrderFull).mockRejectedValue(
      new Error("Fondos insuficientes"),
    );

    await expect(
      registerPurchaseOrder.execute({
        ...baseInput,
        payments: [{ accountId: "acc_1", amount: 150, currency: "EUR" }],
      }),
    ).rejects.toThrow("Fondos insuficientes");

    expect(mockCollectionRepo.createPurchaseOrderFull).toHaveBeenCalledOnce();
  });

  it("debería lanzar error si items está vacío", async () => {
    await expect(registerPurchaseOrder.execute({ ...baseInput, items: [] })).rejects.toThrow(
      "Debes agregar al menos un producto al pedido.",
    );
    expect(mockCollectionRepo.createPurchaseOrderFull).not.toHaveBeenCalled();
  });
});
