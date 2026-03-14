import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { Expense } from "../domain/entities/Expense";

export class UpdateExpense {
  constructor(private expenseRepository: IExpenseRepository) {}

  async execute(id: string, expense: Partial<Omit<Expense, "id" | "createdAt" | "updatedAt">>): Promise<Expense> {
    if (expense.amount !== undefined && expense.amount <= 0) {
      throw new Error("El monto del gasto debe ser mayor a cero.");
    }

    if (expense.description !== undefined && !expense.description.trim()) {
      throw new Error("La descripción del gasto es obligatoria.");
    }

    return await this.expenseRepository.update(id, expense);
  }
}
