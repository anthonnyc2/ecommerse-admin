import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { Customer } from "../domain/entities/Sale";

export class CreateCustomer {
  constructor(private saleRepository: ISaleRepository) {}

  async execute(customerData: Omit<Customer, 'id' | 'createdAt'>) {
    if (!customerData.name || customerData.name.trim() === '') {
      throw new Error("Customer name is required");
    }

    if (!customerData.phone || customerData.phone.trim() === '') {
      throw new Error("El número de teléfono es obligatorio.");
    }

    return this.saleRepository.createCustomer(customerData);
  }
}
