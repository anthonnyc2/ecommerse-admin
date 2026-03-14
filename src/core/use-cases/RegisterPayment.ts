import { ISaleRepository } from "../domain/repositories/ISaleRepository";

export class RegisterPayment {
  constructor(private saleRepository: ISaleRepository) {}

  async execute(paymentData: { 
    saleId: string, 
    amount: number, 
    method: string, 
    note?: string | null 
  }) {
    if (paymentData.amount <= 0) {
      throw new Error("El monto del abono debe ser mayor a cero.");
    }

    const sale = await this.saleRepository.getSaleById(paymentData.saleId);
    if (!sale) {
      throw new Error("La venta especificada no existe.");
    }

    const pending = sale.total - sale.amountPaid;
    if (paymentData.amount > pending) {
      throw new Error(
        `El monto del abono (${paymentData.amount}) supera el saldo pendiente (${pending}).`
      );
    }

    return this.saleRepository.registerPayment(paymentData);
  }
}
