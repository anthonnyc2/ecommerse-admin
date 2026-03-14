import { IExpenseRepository } from "../repositories/IExpenseRepository";
import { Expense } from "../entities/Expense";

export class GetExpenses {
  constructor(private expenseRepository: IExpenseRepository) {}

  async execute(startDate?: Date, endDate?: Date): Promise<Expense[]> {
    if (startDate && endDate) {
      return await this.expenseRepository.findByDateRange(startDate, endDate);
    }
    return await this.expenseRepository.findAll();
  }
}
