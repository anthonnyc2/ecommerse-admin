import { ISaleRepository } from "../domain/repositories/ISaleRepository";

export class CancelSale {
  constructor(private saleRepository: ISaleRepository) {}

  async execute(saleId: string) {
    if (!saleId) throw new Error("Sale ID is required");
    
    // We check if it is already cancelled initially or let the DB function handle it.
    // The RPC already raises an exception if cancelled or not found, so we can pass it directly.
    return this.saleRepository.cancelSale(saleId);
  }
}
