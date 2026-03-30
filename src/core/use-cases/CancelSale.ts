import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";

export class CancelSale {
  constructor(
    private saleRepository: ISaleRepository,
    private financialRepository: IFinancialRepository
  ) {}

  async execute(saleId: string) {
    if (!saleId) throw new Error("Sale ID is required");
    
    // 1. Cancel the sale (handles inventory)
    const result = await this.saleRepository.cancelSale(saleId);

    // 2. Clear financial transactions
    await this.financialRepository.deleteTransactionByReference('SALE', saleId);

    return result;
  }
}
