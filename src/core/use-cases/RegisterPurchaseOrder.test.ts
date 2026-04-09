import { describe, it, expect, vi, beforeEach } from "vitest";
import { RegisterPurchaseOrder, RegisterPurchaseOrderInput } from "./RegisterPurchaseOrder";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";
import { CurrencyType } from "../domain/entities/Account";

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
    } as unknown as IFinancialRepository;

    registerPurchaseOrder = new RegisterPurchaseOrder(mockCollectionRepo, mockFinancialRepo);
  });

  const validInput: RegisterPurchaseOrderInput = {
    collectionId: MOCK_COLL_ID,
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    items: [{ variantId: "var_1", quantityOrdered: 10, costEur: 15 }],
    supplier: MOCK_SUPPLIER,
    registrarPago: true,
    accountId: "acc_1",
    accountCurrency: "BOB",
  };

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

  it("debería registrar el pedido y crear una transacción financiera en BOB", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrder).mockResolvedValue(mockSavedOrder);

    const result = await registerPurchaseOrder.execute(validInput);

    expect(result).toEqual(mockSavedOrder);
    expect(mockCollectionRepo.createPurchaseOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        collectionId: MOCK_COLL_ID,
        supplier: MOCK_SUPPLIER,
      }),
    );

    // Verificación financiera: 10 items * 15 EUR * 8.5 rate = 1275 BOB
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 1275,
        currency: "BOB",
        accountId: "acc_1",
      }),
    );
  });

  it("debería registrar el pedido en EUR si la cuenta es en EUR", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrder).mockResolvedValue(mockSavedOrder);

    const inputEur: RegisterPurchaseOrderInput = {
      ...validInput,
      accountCurrency: "EUR" as CurrencyType,
    };
    await registerPurchaseOrder.execute(inputEur);

    // Verificación financiera: 10 items * 15 EUR = 150 EUR
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 150,
        currency: "EUR",
      }),
    );
  });

  it("debería activar el ROLLBACK si la transacción financiera falla", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrder).mockResolvedValue(mockSavedOrder);
    vi.mocked(mockFinancialRepo.createTransaction).mockRejectedValue(
      new Error("Fondos insuficientes"),
    );

    await expect(registerPurchaseOrder.execute(validInput)).rejects.toThrow("Fondos insuficientes");

    // VERIFICACIÓN CLAVE: Se llamó al borrado físico del pedido huérfano
    expect(mockCollectionRepo.deletePurchaseOrder).toHaveBeenCalledWith(MOCK_ORDER_ID);
  });

  it("no debería crear transacción financiera si registrarPago es false", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrder).mockResolvedValue(mockSavedOrder);

    const inputNoPay = { ...validInput, registrarPago: false };
    await registerPurchaseOrder.execute(inputNoPay);

    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
    expect(mockCollectionRepo.createPurchaseOrder).toHaveBeenCalled();
  });
});
