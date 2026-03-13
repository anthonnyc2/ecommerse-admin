import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { Customer } from "../domain/entities/Sale";

export class CreateCustomer {
  constructor(private saleRepository: ISaleRepository) {}

  async execute(customerData: Omit<Customer, 'id' | 'createdAt'>) {
    if (!customerData.name || customerData.name.trim() === '') {
      throw new Error("Customer name is required");
    }

    return this.saleRepository.createCustomer(customerData);
  }
}
