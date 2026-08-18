import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { Expense } from "../domain/entities/Expense";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";

export interface UpdateExpenseInput extends Partial<
  Omit<Expense, "id" | "createdAt" | "updatedAt">
> {
  accountId?: string;
  currency?: CurrencyType;
  exchangeRate?: number;
}

/**
 * UpdateExpense Use Case
 *
 * Al editar un gasto, es necesario sincronizar la entrada del libro mayor financiero.
 * Implementa un rollback manual restaurando el estado anterior si la parte financiera falla.
 */
export class UpdateExpense {
  constructor(
    private expenseRepository: IExpenseRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  private convertToBobAmount(
    amount: number | undefined,
    currency: CurrencyType | undefined,
    exchangeRate: number | undefined,
  ): number | undefined {
    if (amount === undefined) {
      return undefined;
    }

    const isForeignCurrency = !!currency && currency !== "BOB";
    if (isForeignCurrency) {
      return amount * exchangeRate!;
    }

    return amount;
  }

  async execute(id: string, expense: UpdateExpenseInput): Promise<Expense> {
    if (expense.amount !== undefined && expense.amount <= 0) {
      throw new Error("El monto del gasto debe ser mayor a cero.");
    }

    if (expense.description !== undefined && !expense.description.trim()) {
      throw new Error("La descripción del gasto es obligatoria.");
    }

    if (expense.accountId && expense.amount === undefined) {
      throw new Error("El monto es obligatorio al sincronizar la cuenta de un gasto.");
    }

    const isForeignCurrency = !!expense.currency && expense.currency !== "BOB";
    if (isForeignCurrency && (!expense.exchangeRate || expense.exchangeRate <= 0)) {
      throw new Error("La tasa de cambio es obligatoria para gastos en moneda extranjera.");
    }

    // 1. Guardamos el estado anterior por si necesitamos hacer rollback
    const oldExpense = await this.expenseRepository.getById(id);
    if (!oldExpense) throw new Error("Gasto no encontrado");

    const amountBob = this.convertToBobAmount(
      expense.amount,
      expense.currency,
      expense.exchangeRate,
    );

    // 2. Actualizar el registro del gasto en la tabla expenses (siempre en BOB).
    const updatedExpense = await this.expenseRepository.update(id, {
      ...expense,
      amount: amountBob,
    });

    // 3. Sincronizar el libro mayor de forma atómica (si aplica).
    if (expense.accountId) {
      try {
        await this.financialRepository.upsertExpenseTransaction({
          expenseId: updatedExpense.id,
          accountId: expense.accountId,
          amount: expense.amount!,
          currency: expense.currency || "BOB",
          exchangeRate: isForeignCurrency ? expense.exchangeRate : undefined,
          description: `Gasto Operativo (Editado): ${updatedExpense.description}`,
          date: updatedExpense.date.toISOString(),
        });
      } catch (error) {
        // ROLLBACK: Restauramos el gasto a su estado original si falla la parte financiera
        await this.expenseRepository.update(id, {
          description: oldExpense.description,
          amount: oldExpense.amount,
          category: oldExpense.category,
          date: oldExpense.date,
          note: oldExpense.note,
        });
        throw error;
      }
    }

    return updatedExpense;
  }
}
