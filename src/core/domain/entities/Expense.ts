export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: Date;
  note?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
