import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";

export interface RegisterSaleInput {
  customerId?: string | null;
  total: number;
  discount?: number;
  shipping?: number;
  tags: string[];
  paymentMethod: string;
  paymentStatus: "PAID" | "PARTIAL" | "PENDING";
  amountPaid: number;
  note?: string | null;
}

export class RegisterSale {
  constructor(
    private saleRepository: ISaleRepository,
    private inventoryRepository: IInventoryRepository,
  ) {}

  async execute(
    saleData: RegisterSaleInput,
    items: { variantId: string; quantity: number; price: number }[],
    payments?: { method: string, amount: number, note?: string | null }[]
  ) {
    if (items.length === 0)
      throw new Error("A sale must contain at least one item");
    if (saleData.total < 0) throw new Error("Total cannot be negative");
    if ((saleData.discount || 0) < 0)
      throw new Error("Discount cannot be negative");
    if ((saleData.shipping || 0) < 0)
      throw new Error("Shipping cannot be negative");

    const subtotal = items.reduce(
      (acc, item) => acc + item.price * item.quantity,
      0,
    );
    if ((saleData.discount || 0) > subtotal) {
      throw new Error(
        "El descuento no puede ser mayor al subtotal de los artículos",
      );
    }

    for (const item of items) {
      if (item.quantity <= 0)
        throw new Error("Quantity must be greater than zero");
      if (item.price < 0) throw new Error("Price cannot be negative");

      const stockItem = await this.inventoryRepository.getStockByVariant(
        item.variantId,
      );
      const currentStock = stockItem ? stockItem.stock : 0;

      if (currentStock < item.quantity) {
        throw new Error(
          `Stock insuficiente para el artículo. Solicitado: ${item.quantity}, Disponible: ${currentStock}`,
        );
      }
    }

    // Prepare payments
    // If no explicit payments array provided, but amountPaid > 0, create a default one
    let initialPayments = payments || [];
    if (initialPayments.length === 0 && saleData.amountPaid > 0) {
      initialPayments = [{
        method: saleData.paymentMethod,
        amount: saleData.amountPaid,
        note: saleData.amountPaid >= saleData.total ? "Pago completo" : "Abono inicial"
      }];
    }

    // Create the sale with items and initial payments in one go
    const sale = await this.saleRepository.createSale(
      {
        ...saleData,
        items: items.map((i) => ({ ...i, id: "", saleId: "", costPrice: 0 })),
      },
      items.map((i) => ({ ...i, costPrice: 0 })),
      initialPayments
    );

    return sale;
  }
}
