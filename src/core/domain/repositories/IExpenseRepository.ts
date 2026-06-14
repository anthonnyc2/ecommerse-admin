import { Expense } from "../entities/Expense";

export interface IExpenseRepository {
  create(expense: Omit<Expense, "id" | "createdAt" | "updatedAt">): Promise<Expense>;
  getById(id: string): Promise<Expense | null>;
  findAll(): Promise<Expense[]>;
  getPaginatedExpenses(options: {
    page: number;
    limit: number;
    category?: string | null;
  }): Promise<{ expenses: Expense[]; total: number }>;
  findByDateRange(startDate: string, endDate: string): Promise<Expense[]>;
  update(
    id: string,
    expense: Partial<Omit<Expense, "id" | "createdAt" | "updatedAt">>,
  ): Promise<Expense>;
  delete(id: string): Promise<void>;
  getTotalAmount(startDate?: string, endDate?: string): Promise<number>;
}
