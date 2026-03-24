import { ISaleRepository } from "../domain/repositories/ISaleRepository";

export class UpdateSaleCustomer {
  constructor(private saleRepository: ISaleRepository) {}

  async execute(saleId: string, customerId: string | null) {
    if (!saleId) throw new Error("Sale ID is required");
    
    // We can add validation here if needed, for example, 
    // check if the sale exists and is not cancelled.
    const sale = await this.saleRepository.getSaleById(saleId);
    if (!sale) throw new Error("Sale not found");
    // if (sale.status === 'CANCELLED') throw new Error("Cannot change customer of a cancelled sale");

    return this.saleRepository.updateSaleCustomer(saleId, customerId);
  }
}
