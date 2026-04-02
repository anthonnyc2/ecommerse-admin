import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

export interface RegisterPurchaseOrderInput {
  collectionId: string;
  orderDate: string;
  exchangeRate: number;
  items: { variantId: string; quantityOrdered: number; costEur: number }[];
  supplier?: string | null;
  shippingEur?: number | null;
  notes?: string | null;
  // Info financiera opcional
  registrarPago?: boolean;
  accountId?: string;
  accountCurrency?: CurrencyType;
  customRate?: number;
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

    // 1. Crear el pedido en el repositorio
    const order = await this.collectionRepository.createPurchaseOrder({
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
      try {
        const totalItemsEur = input.items.reduce(
          (sum, item) => sum + item.quantityOrdered * item.costEur,
          0,
        );

        if (totalItemsEur > 0) {
          const rateToUse = input.customRate || input.exchangeRate;
          const amount =
            input.accountCurrency === "EUR" ? totalItemsEur : totalItemsEur * rateToUse;

          await this.financialRepository.createTransaction({
            accountId: input.accountId,
            type: "EXPENSE",
            amount,
            currency: input.accountCurrency || "BOB",
            referenceType: "PURCHASE_ORDER",
            referenceId: order.id,
            description: `Pago de productos - Pedido a ${
              input.supplier || "Proveedor"
            } - Colección ${input.collectionId.slice(0, 8)}`,
            exchangeRate: input.accountCurrency === "EUR" ? undefined : rateToUse,
          });
        }
      } catch (error) {
        // ROLLBACK: Si falla la parte financiera, eliminamos el pedido recién creado
        await this.collectionRepository.deletePurchaseOrder(order.id);
        throw error;
      }
    }

    return order;
  }
}
