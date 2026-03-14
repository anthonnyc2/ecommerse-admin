import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";

export class RegisterSale {
  constructor(
    private saleRepository: ISaleRepository,
    private inventoryRepository: IInventoryRepository,
  ) {}

  async execute(
    saleData: {
      customerId?: string | null;
      total: number;
      discount?: number;
      shipping?: number;
      tags: string[];
      paymentMethod: string;
      paymentStatus: "PAID" | "PARTIAL" | "PENDING";
      amountPaid: number;
      note?: string | null;
    },
    items: { variantId: string; quantity: number; price: number }[],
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

    // Create the sale initially with 0 paid and PENDING status
    // The actual payment will be registered in the next step to avoid double counting
    const sale = await this.saleRepository.createSale(
      {
        ...saleData,
        amountPaid: 0,
        paymentStatus: "PENDING",
        items: items.map((i) => ({ ...i, id: "", saleId: "", costPrice: 0 })), // Temporarily empty IDs for the entity before creation
      },
      items.map((i) => ({ ...i, costPrice: 0 })),
    );

    // If there's an initial payment, register it in the payments table
    // RegisterPayment will update the sales table's amount_paid and payment_status
    const fullPayment = saleData.amountPaid >= saleData.total;
    if (saleData.amountPaid > 0) {
      await this.saleRepository.registerPayment({
        saleId: sale.id,
        amount: saleData.amountPaid,
        method: saleData.paymentMethod,
        note: fullPayment
          ? "Pago completo"
          : "Abono inicial en el momento de la venta",
      });

      // Update the local object we return to reflect the payment just made
      sale.amountPaid = saleData.amountPaid;
      sale.paymentStatus = fullPayment ? "PAID" : "PARTIAL";
    }

    return sale;
  }
}
