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
    collectionId: "coll_123",
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    items: [{ variantId: "var_1", quantityOrdered: 10, costEur: 15 }],
    supplier: "Test Supplier",
    registrarPago: true,
    accountId: "acc_1",
    accountCurrency: "BOB",
  };

  const mockSavedOrder: PurchaseOrderWithItems = {
    id: "order_123",
    collectionId: "coll_123",
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    supplier: "Test Supplier",
    status: "PENDING",
    shippingEur: 0,
    items: [
      {
        id: "item_1",
        purchaseOrderId: "order_123",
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
        collectionId: "coll_123",
        supplier: "Test Supplier",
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
    expect(mockCollectionRepo.deletePurchaseOrder).toHaveBeenCalledWith("order_123");
  });

  it("no debería crear transacción financiera si registrarPago es false", async () => {
    vi.mocked(mockCollectionRepo.createPurchaseOrder).mockResolvedValue(mockSavedOrder);

    const inputNoPay = { ...validInput, registrarPago: false };
    await registerPurchaseOrder.execute(inputNoPay);

    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
    expect(mockCollectionRepo.createPurchaseOrder).toHaveBeenCalled();
  });
});
