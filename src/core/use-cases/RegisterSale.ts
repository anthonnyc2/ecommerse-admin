import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";

export class RegisterSale {
  constructor(
    private saleRepository: ISaleRepository,
    private inventoryRepository: IInventoryRepository
  ) {}

  async execute(
    saleData: { customerId?: string | null, total: number, discount?: number, shipping?: number, tags: string[], paymentMethod: string, note?: string | null },
    items: { variantId: string, quantity: number, price: number }[]
  ) {
    if (items.length === 0) throw new Error("A sale must contain at least one item");
    if (saleData.total < 0) throw new Error("Total cannot be negative");
    if ((saleData.discount || 0) < 0) throw new Error("Discount cannot be negative");
    if ((saleData.shipping || 0) < 0) throw new Error("Shipping cannot be negative");

    const subtotal = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    if ((saleData.discount || 0) > subtotal) {
      throw new Error("El descuento no puede ser mayor al subtotal de los artículos");
    }

    for (const item of items) {
      if (item.quantity <= 0) throw new Error("Quantity must be greater than zero");
      if (item.price < 0) throw new Error("Price cannot be negative");
      
      const stockItem = await this.inventoryRepository.getStockByVariant(item.variantId);
      const currentStock = stockItem ? stockItem.stock : 0;
      
      if (currentStock < item.quantity) {
        throw new Error(`Stock insuficiente para el artículo. Solicitado: ${item.quantity}, Disponible: ${currentStock}`);
      }
    }

    return this.saleRepository.createSale(saleData, items);
  }
}
