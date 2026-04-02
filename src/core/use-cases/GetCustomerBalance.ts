import { ISaleRepository } from "../domain/repositories/ISaleRepository";

/**
 * Calculates the total outstanding balance (debt) for a specific customer.
 * It sums (sale.total - sale.amountPaid) for all non-cancelled sales.
 */
export class GetCustomerBalance {
  constructor(private saleRepository: ISaleRepository) {}

  async execute(customerId: string): Promise<number> {
    if (!customerId) throw new Error("Customer ID is required");
    return this.saleRepository.getCustomerBalance(customerId);
  }
}
