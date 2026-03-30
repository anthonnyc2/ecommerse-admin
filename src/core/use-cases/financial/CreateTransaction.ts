import { IFinancialRepository } from "@/core/domain/repositories/IFinancialRepository";
import { CreateTransactionInput, FinancialTransaction } from "@/core/domain/entities/Transaction";

export class CreateTransaction {
  constructor(private readonly financialRepository: IFinancialRepository) {}

  async execute(input: CreateTransactionInput): Promise<FinancialTransaction> {
    if (input.amount <= 0) {
      throw new Error("El monto de la transacción debe ser mayor a cero");
    }
    if (!input.accountId || !input.currency || !input.type || !input.referenceType) {
      throw new Error("Hacen falta datos obligatorios para crear la transacción");
    }

    // 1. Validar que la cuenta existe
    const account = await this.financialRepository.getAccountById(input.accountId);
    if (!account) {
      throw new Error(`La cuenta con ID ${input.accountId} no existe`);
    }

    // 2. Validar que la moneda de la transacción coincide empíricamente con la cuenta.
    if (account.currency !== input.currency) {
      throw new Error(
        `Inconsistencia: Estás intentando registrar ${input.currency} en la cuenta '${account.name}' que solo permite ${account.currency}`,
      );
    }

    // 3. Crear el registro en la DB
    return await this.financialRepository.createTransaction(input);
  }
}
