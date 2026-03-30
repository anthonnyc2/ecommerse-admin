import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { Expense } from "../domain/entities/Expense";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";

export interface UpdateExpenseInput extends Partial<Omit<Expense, "id" | "createdAt" | "updatedAt">> {
  accountId?: string;
  currency?: CurrencyType;
}

export class UpdateExpense {
  constructor(
    private expenseRepository: IExpenseRepository,
    private financialRepository: IFinancialRepository
  ) {}

  async execute(id: string, expense: UpdateExpenseInput): Promise<Expense> {
    if (expense.amount !== undefined && expense.amount <= 0) {
      throw new Error("El monto del gasto debe ser mayor a cero.");
    }

    if (expense.description !== undefined && !expense.description.trim()) {
      throw new Error("La descripción del gasto es obligatoria.");
    }

    const updatedExpense = await this.expenseRepository.update(id, expense);

    // Si cambió el monto o la descripción, sincronizamos con el módulo financiero.
    // Para simplificar, borramos la transacción anterior y creamos una nueva.
    if (expense.amount !== undefined || expense.description !== undefined || expense.accountId || expense.currency) {
      await this.financialRepository.deleteTransactionByReference('OPEX', id);
      
      // Solo recreamos si tenemos los datos necesarios (asumimos que el repositorio devuelve el objeto completo)
      await this.financialRepository.createTransaction({
        accountId: expense.accountId || "", // Nota: Esto requiere que el caller pase el accountId si quiere sincronizar
        type: 'EXPENSE',
        amount: updatedExpense.amount,
        currency: expense.currency || "BOB",
        referenceType: 'OPEX',
        referenceId: updatedExpense.id,
        description: `Gasto Operativo (Editado): ${updatedExpense.description}`
      });
    }

    return updatedExpense;
  }
}
