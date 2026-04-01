import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { Expense } from "../domain/entities/Expense";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";

export interface UpdateExpenseInput extends Partial<
  Omit<Expense, "id" | "createdAt" | "updatedAt">
> {
  accountId?: string;
  currency?: CurrencyType;
}

/**
 * UpdateExpense Use Case — Opción C (Atomicidad Real)
 *
 * Al editar un gasto, es necesario sincronizar la entrada del libro mayor financiero.
 * El enfoque anterior hacía dos llamadas separadas:
 *   1. deleteTransactionByReference(...)  ← podía quedar sin par si el paso 2 fallaba
 *   2. createTransaction(...)
 *
 * Ahora delegamos a la función PostgreSQL `upsert_expense_transaction`, que ejecuta
 * ambos pasos dentro de la misma transacción implícita. Si cualquier paso falla,
 * ningún cambio queda en la BD.
 */
export class UpdateExpense {
  constructor(
    private expenseRepository: IExpenseRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(id: string, expense: UpdateExpenseInput): Promise<Expense> {
    if (expense.amount !== undefined && expense.amount <= 0) {
      throw new Error("El monto del gasto debe ser mayor a cero.");
    }

    if (expense.description !== undefined && !expense.description.trim()) {
      throw new Error("La descripción del gasto es obligatoria.");
    }

    // 1. Actualizar el registro del gasto en la tabla expenses.
    const updatedExpense = await this.expenseRepository.update(id, expense);

    // 2. Sincronizar el libro mayor de forma atómica (si aplica).
    //    upsert_expense_transaction = DELETE old + INSERT new, en una sola transacción DB.
    if (expense.accountId) {
      await this.financialRepository.upsertExpenseTransaction({
        expenseId: updatedExpense.id,
        accountId: expense.accountId,
        amount: updatedExpense.amount,
        currency: expense.currency || "BOB",
        description: `Gasto Operativo (Editado): ${updatedExpense.description}`,
      });
    }

    return updatedExpense;
  }
}
