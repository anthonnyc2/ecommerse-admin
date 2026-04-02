import { describe, it, expect, vi, beforeEach } from "vitest";
import { ConfirmPurchaseReceipt, ConfirmPurchaseReceiptInput } from "./ConfirmPurchaseReceipt";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

describe("ConfirmPurchaseReceipt Use Case", () => {
  let confirmPurchaseReceipt: ConfirmPurchaseReceipt;
  let mockCollectionRepo: ICollectionRepository;
  let mockFinancialRepo: IFinancialRepository;

  beforeEach(() => {
    mockCollectionRepo = {
      receivePurchaseOrder: vi.fn(),
    } as unknown as ICollectionRepository;

    mockFinancialRepo = {
      createTransaction: vi.fn(),
    } as unknown as IFinancialRepository;

    confirmPurchaseReceipt = new ConfirmPurchaseReceipt(mockCollectionRepo, mockFinancialRepo);
  });

  const mockOrder: PurchaseOrderWithItems = {
    id: "order_123",
    collectionId: "coll_1",
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    supplier: "Shipping Supplier",
    status: "RECEIVED",
    shippingEur: 50,
    items: [],
    createdAt: "2026-04-01T10:00:00Z",
  };

  it("debería recibir el pedido y registrar el gasto de envío (flete)", async () => {
    vi.mocked(mockCollectionRepo.receivePurchaseOrder).mockResolvedValue(mockOrder);

    const input: ConfirmPurchaseReceiptInput = {
      orderId: "order_123",
      collectionId: "coll_1",
      shippingEur: 50,
      receivedItems: [],
      registrarEnvio: true,
      accountId: "acc_bank",
      accountCurrency: "BOB",
    };

    const result = await confirmPurchaseReceipt.execute(input);

    expect(result.status).toBe("RECEIVED");
    expect(mockCollectionRepo.receivePurchaseOrder).toHaveBeenCalled();

    // Verificación flete: 50 EUR * 8.5 rate = 425 BOB
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 425,
        currency: "BOB",
        description: expect.stringContaining("Pago de envío"),
      }),
    );
  });

  it("no debería crear transacción financiera si registrarEnvio es false", async () => {
    vi.mocked(mockCollectionRepo.receivePurchaseOrder).mockResolvedValue(mockOrder);

    const input: ConfirmPurchaseReceiptInput = {
      orderId: "order_123",
      collectionId: "coll_1",
      shippingEur: 50,
      receivedItems: [],
      registrarEnvio: false, // Desactivado
    };

    await confirmPurchaseReceipt.execute(input);

    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
    expect(mockCollectionRepo.receivePurchaseOrder).toHaveBeenCalled();
  });
});
