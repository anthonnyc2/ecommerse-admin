import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { Expense } from "../domain/entities/Expense";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";

export interface RegisterExpenseInput extends Omit<Expense, "id" | "createdAt" | "updatedAt"> {
  accountId: string;
  currency: CurrencyType;
  exchangeRate?: number;
}

export class RegisterExpense {
  constructor(
    private expenseRepository: IExpenseRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(expenseInput: RegisterExpenseInput): Promise<Expense> {
    if (expenseInput.amount <= 0) {
      throw new Error("El monto del gasto debe ser mayor a cero.");
    }

    if (!expenseInput.description.trim()) {
      throw new Error("La descripción del gasto es obligatoria.");
    }

    const isForeignCurrency = expenseInput.currency !== "BOB";
    if (isForeignCurrency && (!expenseInput.exchangeRate || expenseInput.exchangeRate <= 0)) {
      throw new Error("La tasa de cambio es obligatoria para gastos en moneda extranjera.");
    }

    const amountBob = isForeignCurrency
      ? expenseInput.amount * expenseInput.exchangeRate!
      : expenseInput.amount;

    // 1. Crear el gasto en la BD (siempre en BOB).
    const createdExpense = await this.expenseRepository.create({
      description: expenseInput.description,
      amount: amountBob,
      category: expenseInput.category,
      date: expenseInput.date,
      note: expenseInput.note,
    });

    try {
      // 2. Registrar la salida de dinero en el módulo financiero (moneda nativa de la cuenta).
      await this.financialRepository.createTransaction({
        accountId: expenseInput.accountId,
        type: "EXPENSE",
        amount: expenseInput.amount,
        currency: expenseInput.currency,
        exchangeRate: isForeignCurrency ? expenseInput.exchangeRate : undefined,
        referenceType: "OPEX",
        referenceId: createdExpense.id,
        description: `Gasto Operativo: ${expenseInput.description}`,
        createdAt: expenseInput.date.toISOString(),
      });
    } catch (error) {
      // ROLLBACK: Si falla la transacción financiera (ej: Fondos insuficientes),
      // borramos el gasto creado para mantener la integridad.
      await this.expenseRepository.delete(createdExpense.id);
      throw error;
    }

    return createdExpense;
  }
}
