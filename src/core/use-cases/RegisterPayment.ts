import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";

export interface RegisterPaymentInput {
  saleId: string;
  amount: number;
  method: string;
  note?: string | null;
  accountId: string; // NEW: Financial account
  currency: CurrencyType; // NEW: Payment currency
}

export class RegisterPayment {
  constructor(
    private saleRepository: ISaleRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(paymentData: RegisterPaymentInput) {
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
        `El monto del abono (${paymentData.amount}) supera el saldo pendiente (${pending}).`,
      );
    }

    if (sale.currency && paymentData.currency !== sale.currency) {
      throw new Error(
        `La moneda del abono (${paymentData.currency}) no coincide con la moneda de la venta (${sale.currency}).`,
      );
    }

    // 1. Guardar el pago en las tablas de ventas (sale_payments, actualliza sales)
    const payment = await this.saleRepository.registerPayment(paymentData);

    // 2. Insertar el cobro en el sistema financiero
    await this.financialRepository.createTransaction({
      accountId: paymentData.accountId,
      type: "INCOME",
      amount: paymentData.amount,
      currency: paymentData.currency,
      referenceType: "SALE",
      referenceId: paymentData.saleId, // registerPayment returns boolean, we link the transaction directly to the Sale ID.
      description: `Abono de Venta (Método: ${paymentData.method})`,
    });

    return payment;
  }
}
