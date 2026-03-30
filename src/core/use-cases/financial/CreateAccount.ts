import { IFinancialRepository } from "@/core/domain/repositories/IFinancialRepository";
import { Account, CreateAccountInput } from "@/core/domain/entities/Account";

export class CreateAccount {
  constructor(private readonly financialRepository: IFinancialRepository) {}

  async execute(input: CreateAccountInput): Promise<Account> {
    if (!input.name || input.name.trim() === "") {
      throw new Error("El nombre de la cuenta es requerido");
    }
    if (!input.type) {
      throw new Error("El tipo de cuenta es requerido");
    }
    if (!input.currency) {
      throw new Error("La moneda de la cuenta es requerida");
    }

    // Aquí podríamos agregar una regla que garantice que solo haya 1 cuenta "isDefault" a la vez,
    // o dejar que la base de datos (Unique Index Parcial) lo restrinja, lo cual ya se hizo en SQL.

    return await this.financialRepository.createAccount(input);
  }
}
