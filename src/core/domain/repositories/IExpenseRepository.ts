import { Expense } from "../entities/Expense";

export interface IExpenseRepository {
  create(expense: Omit<Expense, "id" | "createdAt" | "updatedAt">): Promise<Expense>;
  getById(id: string): Promise<Expense | null>;
  findAll(): Promise<Expense[]>;
  findByDateRange(startDate: Date, endDate: Date): Promise<Expense[]>;
  update(
    id: string,
    expense: Partial<Omit<Expense, "id" | "createdAt" | "updatedAt">>,
  ): Promise<Expense>;
  delete(id: string): Promise<void>;
  getTotalAmount(startDate?: Date, endDate?: Date): Promise<number>;
}
