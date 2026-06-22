import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";
import { PaymentInput } from "./RegisterPurchaseOrder";

export interface ConfirmPurchaseReceiptInput {
  orderId: string;
  collectionId: string;
  shippingEur: number;
  receivedItems: { itemId: string; quantityReceived: number }[];
  payments?: PaymentInput[];
}

export class ConfirmPurchaseReceipt {
  constructor(
    private collectionRepository: ICollectionRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(input: ConfirmPurchaseReceiptInput): Promise<PurchaseOrderWithItems> {
    const order = await this.collectionRepository.receivePurchaseOrder(input.orderId, {
      shippingEur: input.shippingEur,
      receivedItems: input.receivedItems,
    });

    if (input.payments && input.payments.length > 0 && input.shippingEur > 0) {
      for (const payment of input.payments) {
        await this.financialRepository.createTransaction({
          accountId: payment.accountId,
          type: "EXPENSE",
          amount: payment.amount,
          currency: payment.currency,
          referenceType: "PURCHASE_ORDER",
          referenceId: input.orderId,
          description: `Pago de envío - Pedido de ${order.supplier || "Proveedor"} - Colección ${input.collectionId.slice(0, 8)}`,
          exchangeRate: payment.exchangeRate ?? null,
        });
      }
    }

    return order;
  }
}
