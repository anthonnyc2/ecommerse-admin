import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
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
  constructor(private collectionRepository: ICollectionRepository) {}

  async execute(input: UpdatePurchaseOrderInput): Promise<PurchaseOrderWithItems> {
    if (!input.items || input.items.length === 0) {
      throw new Error("Debes agregar al menos un producto al pedido.");
    }

    const description = `Pago de productos (Editado) - Pedido a ${input.supplier || "Proveedor"} - Colección ${input.collectionId.slice(0, 8)}`;

    return this.collectionRepository.updatePurchaseOrderFull(input.orderId, {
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
