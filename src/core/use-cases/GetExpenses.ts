import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { Expense } from "../domain/entities/Expense";

export class GetExpenses {
  constructor(private expenseRepository: IExpenseRepository) {}

  async execute(startDate?: string, endDate?: string): Promise<Expense[]> {
    if (startDate && endDate) {
      if (startDate > endDate) {
        throw new Error("La fecha de inicio no puede ser posterior a la fecha de fin.");
      }
      return await this.expenseRepository.findByDateRange(startDate, endDate);
    }
    return await this.expenseRepository.findAll();
  }
}
