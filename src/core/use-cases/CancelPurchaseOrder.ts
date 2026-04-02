import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";

export class CancelPurchaseOrder {
  constructor(
    private collectionRepository: ICollectionRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(orderId: string): Promise<boolean> {
    // 1. Cancelar el pedido en el repositorio
    const result = await this.collectionRepository.cancelPurchaseOrder(orderId);

    // 2. Reversión financiera: Eliminar transacciones vinculadas a este pedido
    await this.financialRepository.deleteTransactionByReference("PURCHASE_ORDER", orderId);

    return result;
  }
}
