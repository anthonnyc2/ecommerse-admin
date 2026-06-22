import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

export interface PaymentInput {
  accountId: string;
  amount: number;
  currency: CurrencyType;
  exchangeRate?: number;
}

export interface RegisterPurchaseOrderInput {
  collectionId: string;
  orderDate: string;
  exchangeRate: number;
  items: { variantId: string; quantityOrdered: number; costEur: number }[];
  supplier?: string | null;
  shippingEur?: number | null;
  notes?: string | null;
  payments?: PaymentInput[];
}

export class RegisterPurchaseOrder {
  constructor(
    private collectionRepository: ICollectionRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(input: RegisterPurchaseOrderInput): Promise<PurchaseOrderWithItems> {
    if (!input.items || input.items.length === 0) {
      throw new Error("Debes agregar al menos un producto al pedido.");
    }

    const order = await this.collectionRepository.createPurchaseOrder({
      collectionId: input.collectionId,
      supplier: input.supplier,
      orderDate: input.orderDate,
      exchangeRate: input.exchangeRate,
      shippingEur: input.shippingEur,
      notes: input.notes,
      items: input.items,
    });

    if (input.payments && input.payments.length > 0) {
      try {
        for (const payment of input.payments) {
          await this.financialRepository.createTransaction({
            accountId: payment.accountId,
            type: "EXPENSE",
            amount: payment.amount,
            currency: payment.currency,
            referenceType: "PURCHASE_ORDER",
            referenceId: order.id,
            description: `Pago de productos - Pedido a ${input.supplier || "Proveedor"} - Colección ${input.collectionId.slice(0, 8)}`,
            exchangeRate: payment.exchangeRate ?? null,
          });
        }
      } catch (error) {
        await this.financialRepository.deleteTransactionByReference("PURCHASE_ORDER", order.id);
        await this.collectionRepository.deletePurchaseOrder(order.id);
        throw error;
      }
    }

    return order;
  }
}
