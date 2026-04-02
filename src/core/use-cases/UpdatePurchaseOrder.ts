import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

export interface UpdatePurchaseOrderInput {
  orderId: string;
  collectionId: string;
  orderDate: string;
  exchangeRate: number;
  items: { variantId: string; quantityOrdered: number; costEur: number }[];
  supplier?: string | null;
  shippingEur?: number | null;
  notes?: string | null;
  // Info financiera
  registrarPago?: boolean;
  accountId?: string;
  accountCurrency?: CurrencyType;
  customRate?: number;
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

    // 1. Actualizar el pedido en el repositorio
    const order = await this.collectionRepository.updatePurchaseOrder(input.orderId, {
      collectionId: input.collectionId,
      supplier: input.supplier,
      orderDate: input.orderDate,
      exchangeRate: input.exchangeRate,
      shippingEur: input.shippingEur,
      notes: input.notes,
      items: input.items,
    });

    // 2. Registro financiero si se solicita
    if (input.registrarPago && input.accountId && input.accountId !== "none") {
      const totalItemsEur = input.items.reduce(
        (sum, item) => sum + item.quantityOrdered * item.costEur,
        0,
      );

      if (totalItemsEur > 0) {
        // Lógica de Reemplazo: Eliminar transacciones previas de este pedido antes de crear la nueva
        await this.financialRepository.deleteTransactionByReference(
          "PURCHASE_ORDER",
          input.orderId,
        );

        const rateToUse = input.customRate || input.exchangeRate;
        const amount = input.accountCurrency === "EUR" ? totalItemsEur : totalItemsEur * rateToUse;

        await this.financialRepository.createTransaction({
          accountId: input.accountId,
          type: "EXPENSE",
          amount,
          currency: input.accountCurrency || "BOB",
          referenceType: "PURCHASE_ORDER",
          referenceId: order.id,
          description: `Pago de productos (Editado) - Pedido a ${
            input.supplier || "Proveedor"
          } - Colección ${input.collectionId.slice(0, 8)}`,
          exchangeRate: input.accountCurrency === "EUR" ? undefined : rateToUse,
        });
      }
    }

    return order;
  }
}
