import { describe, it, expect, vi, beforeEach } from "vitest";
import { RegisterPurchaseOrder, RegisterPurchaseOrderInput } from "./RegisterPurchaseOrder";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

describe("RegisterPurchaseOrder Use Case", () => {
  let registerPurchaseOrder: RegisterPurchaseOrder;
  let mockCollectionRepo: ICollectionRepository;
  let mockFinancialRepo: IFinancialRepository;

  const MOCK_SUPPLIER = "Test Supplier";
  const MOCK_ORDER_ID = "order_123";
  const MOCK_COLL_ID = "coll_123";

  beforeEach(() => {
    mockCollectionRepo = {
      createPurchaseOrder: vi.fn(),
      deletePurchaseOrder: vi.fn(),
    } as unknown as ICollectionRepository;

    mockFinancialRepo = {
      createTransaction: vi.fn(),
      deleteTransactionByReference: vi.fn(),
    } as unknown as IFinancialRepository;

    registerPurchaseOrder = new RegisterPurchaseOrder(mockCollectionRepo, mockFinancialRepo);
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
    vi.mocked(mockCollectionRepo.createPurchaseOrder).mockResolvedValue(mockSavedOrder);

    await registerPurchaseOrder.execute(baseInput);

    expect(mockCollectionRepo.createPurchaseOrder).toHaveBeenCalled();
    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
  });

  it("debería crear una transacción por pago en EUR", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrder).mockResolvedValue(mockSavedOrder);

    await registerPurchaseOrder.execute({
      ...baseInput,
      payments: [{ accountId: "acc_gift", amount: 150, currency: "EUR" }],
    });

    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledOnce();
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "acc_gift",
        amount: 150,
        currency: "EUR",
        referenceType: "PURCHASE_ORDER",
        referenceId: MOCK_ORDER_ID,
      }),
    );
  });

  it("debería crear dos transacciones para pago dividido", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrder).mockResolvedValue(mockSavedOrder);

    await registerPurchaseOrder.execute({
      ...baseInput,
      payments: [
        { accountId: "acc_gift", amount: 100, currency: "EUR" },
        { accountId: "acc_meru", amount: 50, currency: "USD", exchangeRate: 1.0 },
      ],
    });

    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledTimes(2);
    expect(mockFinancialRepo.createTransaction).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ accountId: "acc_gift", amount: 100, currency: "EUR" }),
    );
    expect(mockFinancialRepo.createTransaction).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        accountId: "acc_meru",
        amount: 50,
        currency: "USD",
        exchangeRate: 1.0,
      }),
    );
  });

  it("debería activar el ROLLBACK si una transacción financiera falla", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrder).mockResolvedValue(mockSavedOrder);
    vi.mocked(mockFinancialRepo.createTransaction).mockRejectedValue(
      new Error("Fondos insuficientes"),
    );

    await expect(
      registerPurchaseOrder.execute({
        ...baseInput,
        payments: [{ accountId: "acc_1", amount: 150, currency: "EUR" }],
      }),
    ).rejects.toThrow("Fondos insuficientes");

    expect(mockFinancialRepo.deleteTransactionByReference).toHaveBeenCalledWith(
      "PURCHASE_ORDER",
      MOCK_ORDER_ID,
    );
    expect(mockCollectionRepo.deletePurchaseOrder).toHaveBeenCalledWith(MOCK_ORDER_ID);
  });

  it("debería lanzar error si items está vacío", async () => {
    await expect(registerPurchaseOrder.execute({ ...baseInput, items: [] })).rejects.toThrow(
      "Debes agregar al menos un producto al pedido.",
    );
  });
});
