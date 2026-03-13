import { ISaleRepository } from "../domain/repositories/ISaleRepository";

export class RegisterPayment {
  constructor(private saleRepository: ISaleRepository) {}

  async execute(paymentData: { 
    saleId: string, 
    amount: number, 
    method: string, 
    note?: string | null 
  }) {
    if (paymentData.amount <= 0) throw new Error("Amount must be greater than zero");

    return this.saleRepository.registerPayment(paymentData);
  }
}
