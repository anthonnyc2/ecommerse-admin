import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";
import { PaymentInput } from "./RegisterPurchaseOrder";

export interface UpdatePurchaseOrderInput {
  orderId: string;
  collectionId: string;
  orderDate: string;
  exchangeRate: number;
  items: { variantId: string; quantityOrdered: number; costEur: number }[];
  supplier?: string | null;
  shippingEur?: number | null;
  notes?: string | null;
  payments?: PaymentInput[];
}

export class UpdatePurchaseOrder {
  constructor(
    private collectionRepository: ICollectionRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(input: UpdatePurchaseOrderInput): Promise<PurchaseOrderWithItems> {
    if (!input.items || input.items.length === 0) {
      throw new Error("Debes agregar al menos un producto al pedido.");
    }

    const order = await this.collectionRepository.updatePurchaseOrder(input.orderId, {
      collectionId: input.collectionId,
      supplier: input.supplier,
      orderDate: input.orderDate,
      exchangeRate: input.exchangeRate,
      shippingEur: input.shippingEur,
      notes: input.notes,
      items: input.items,
    });

    if (input.payments && input.payments.length > 0) {
      await this.financialRepository.deleteTransactionByReference("PURCHASE_ORDER", input.orderId);

      try {
        for (const payment of input.payments) {
          await this.financialRepository.createTransaction({
            accountId: payment.accountId,
            type: "EXPENSE",
            amount: payment.amount,
            currency: payment.currency,
            referenceType: "PURCHASE_ORDER",
            referenceId: order.id,
            description: `Pago de productos (Editado) - Pedido a ${input.supplier || "Proveedor"} - Colección ${input.collectionId.slice(0, 8)}`,
            exchangeRate: payment.exchangeRate ?? null,
          });
        }
      } catch (error) {
        throw new Error("Failed to create payment transactions for order update", { cause: error });
      }
    }

    return order;
  }
}
