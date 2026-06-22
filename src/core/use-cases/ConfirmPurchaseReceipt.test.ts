import { describe, it, expect, vi, beforeEach } from "vitest";
import { ConfirmPurchaseReceipt, ConfirmPurchaseReceiptInput } from "./ConfirmPurchaseReceipt";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

describe("ConfirmPurchaseReceipt Use Case", () => {
  let confirmPurchaseReceipt: ConfirmPurchaseReceipt;
  let mockCollectionRepo: ICollectionRepository;
  let mockFinancialRepo: IFinancialRepository;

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

  beforeEach(() => {
    mockCollectionRepo = {
      receivePurchaseOrder: vi.fn().mockResolvedValue(mockOrder),
    } as unknown as ICollectionRepository;

    mockFinancialRepo = {
      createTransaction: vi.fn(),
    } as unknown as IFinancialRepository;

    confirmPurchaseReceipt = new ConfirmPurchaseReceipt(mockCollectionRepo, mockFinancialRepo);
  });

  const baseInput: ConfirmPurchaseReceiptInput = {
    orderId: "order_123",
    collectionId: "coll_1",
    shippingEur: 50,
    receivedItems: [],
  };

  it("no debería crear transacción si payments está vacío", async () => {
    await confirmPurchaseReceipt.execute(baseInput);

    expect(mockCollectionRepo.receivePurchaseOrder).toHaveBeenCalled();
    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
  });

  it("debería crear una transacción de envío en EUR", async () => {
    await confirmPurchaseReceipt.execute({
      ...baseInput,
      payments: [{ accountId: "acc_gift", amount: 50, currency: "EUR" }],
    });

    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledOnce();
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "acc_gift",
        amount: 50,
        currency: "EUR",
        referenceType: "PURCHASE_ORDER",
        referenceId: "order_123",
        description: expect.stringContaining("Pago de envío"),
      }),
    );
  });

  it("debería crear dos transacciones para envío dividido", async () => {
    await confirmPurchaseReceipt.execute({
      ...baseInput,
      payments: [
        { accountId: "acc_gift", amount: 30, currency: "EUR" },
        { accountId: "acc_meru", amount: 20, currency: "USD", exchangeRate: 1.0 },
      ],
    });

    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledTimes(2);
  });

  it("no debería crear transacciones si shippingEur es 0", async () => {
    await confirmPurchaseReceipt.execute({
      ...baseInput,
      shippingEur: 0,
      payments: [{ accountId: "acc_gift", amount: 0, currency: "EUR" }],
    });

    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
  });
});
