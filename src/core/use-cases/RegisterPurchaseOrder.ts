import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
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
  constructor(private collectionRepository: ICollectionRepository) {}

  async execute(input: RegisterPurchaseOrderInput): Promise<PurchaseOrderWithItems> {
    if (!input.items || input.items.length === 0) {
      throw new Error("Debes agregar al menos un producto al pedido.");
    }

    const description = `Pago de productos - Pedido a ${input.supplier || "Proveedor"} - Colección ${input.collectionId.slice(0, 8)}`;

    return this.collectionRepository.createPurchaseOrderFull({
      collectionId: input.collectionId,
      supplier: input.supplier,
      orderDate: input.orderDate,
      exchangeRate: input.exchangeRate,
      shippingEur: input.shippingEur,
      notes: input.notes,
      items: input.items,
      payments: input.payments?.map((payment) => ({ ...payment, description })),
    });
  }
}
