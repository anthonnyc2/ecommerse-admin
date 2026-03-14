import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { Expense } from "../domain/entities/Expense";

export class RegisterExpense {
  constructor(private expenseRepository: IExpenseRepository) {}

  async execute(expense: Omit<Expense, "id" | "createdAt" | "updatedAt">): Promise<Expense> {
    if (expense.amount <= 0) {
      throw new Error("El monto del gasto debe ser mayor a cero.");
    }

    if (!expense.description.trim()) {
      throw new Error("La descripción del gasto es obligatoria.");
    }

    return await this.expenseRepository.create(expense);
  }
}
