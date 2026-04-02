import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";

export interface ConfirmPurchaseReceiptInput {
  orderId: string;
  collectionId: string;
  shippingEur: number;
  receivedItems: { itemId: string; quantityReceived: number }[];
  // Info financiera opcional
  registrarEnvio?: boolean;
  accountId?: string;
  accountCurrency?: CurrencyType;
  customRate?: number;
}

export class ConfirmPurchaseReceipt {
  constructor(
    private collectionRepository: ICollectionRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(input: ConfirmPurchaseReceiptInput): Promise<PurchaseOrderWithItems> {
    // 1. Marcar el pedido como recibido en el repositorio
    // Esto activa el trigger de la DB que sube stock y calcula costos finales.
    const order = await this.collectionRepository.receivePurchaseOrder(input.orderId, {
      shippingEur: input.shippingEur,
      receivedItems: input.receivedItems,
    });

    // 2. Registro financiero del envío si se solicita
    if (input.registrarEnvio && input.accountId && input.accountId !== "none") {
      if (input.shippingEur > 0) {
        const rateToUse = input.customRate || order.exchangeRate || 1;
        const amount =
          input.accountCurrency === "EUR" ? input.shippingEur : input.shippingEur * rateToUse;

        await this.financialRepository.createTransaction({
          accountId: input.accountId,
          type: "EXPENSE",
          amount,
          currency: input.accountCurrency || "BOB",
          referenceType: "PURCHASE_ORDER",
          referenceId: input.orderId,
          description: `Pago de envío - Pedido de ${
            order.supplier || "Proveedor"
          } - Colección ${input.collectionId.slice(0, 8)}`,
          exchangeRate: input.accountCurrency === "EUR" ? undefined : rateToUse,
        });
      }
    }

    return order;
  }
}
