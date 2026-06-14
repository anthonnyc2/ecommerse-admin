import { type SupabaseClient } from "@supabase/supabase-js";
import { IExpenseRepository } from "@/core/domain/repositories/IExpenseRepository";
import { Expense } from "@/core/domain/entities/Expense";
import { formatToZonedISODate } from "@/lib/utils/date";

export class SupabaseExpenseRepository implements IExpenseRepository {
  constructor(private supabase: SupabaseClient) {}

  async create(expense: Omit<Expense, "id" | "createdAt" | "updatedAt">): Promise<Expense> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("expenses")
      .insert({
        description: expense.description,
        amount: expense.amount,
        category: expense.category,
        date: formatToZonedISODate(expense.date),
        note: expense.note,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return this.mapToDomain(data);
  }

  async getById(id: string): Promise<Expense | null> {
    const supabase = this.supabase;
    const { data, error } = await supabase.from("expenses").select("*").eq("id", id).single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw new Error(error.message);
    }

    return this.mapToDomain(data);
  }

  async findAll(): Promise<Expense[]> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .order("date", { ascending: false });

    if (error) throw new Error(error.message);

    return data.map(this.mapToDomain);
  }

  async getPaginatedExpenses(options: {
    page: number;
    limit: number;
    category?: string | null;
  }): Promise<{ expenses: Expense[]; total: number }> {
    const from = (options.page - 1) * options.limit;
    const to = from + options.limit - 1;

    let query = this.supabase.from("expenses").select("*", { count: "exact" });

    if (options.category) {
      query = query.eq("category", options.category);
    }

    const { data, error, count } = await query
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) throw new Error(error.message);

    return {
      expenses: data.map(this.mapToDomain),
      total: count || 0,
    };
  }

  async findByDateRange(startDate: string, endDate: string): Promise<Expense[]> {
    const supabase = this.supabase;
    const start = startDate.length === 10 ? `${startDate}T00:00:00-04:00` : startDate;
    const end = endDate.length === 10 ? `${endDate}T23:59:59.999-04:00` : endDate;

    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .gte("date", start)
      .lte("date", end)
      .order("date", { ascending: false });

    if (error) throw new Error(error.message);

    return data.map(this.mapToDomain);
  }

  async update(
    id: string,
    expense: Partial<Omit<Expense, "id" | "createdAt" | "updatedAt">>,
  ): Promise<Expense> {
    const supabase = this.supabase;
    const updateData: {
      description?: string;
      amount?: number;
      category?: string;
      date?: string;
      note?: string | null;
    } = {};
    if (expense.description) updateData.description = expense.description;
    if (expense.amount !== undefined) updateData.amount = expense.amount;
    if (expense.category) updateData.category = expense.category;
    if (expense.date) updateData.date = formatToZonedISODate(expense.date);
    if (expense.note !== undefined) updateData.note = expense.note;

    const { data, error } = await supabase
      .from("expenses")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return this.mapToDomain(data);
  }

  async delete(id: string): Promise<void> {
    const supabase = this.supabase;
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async getTotalAmount(startDate?: string, endDate?: string): Promise<number> {
    const supabase = this.supabase;
    const start = startDate?.length === 10 ? `${startDate}T00:00:00-04:00` : startDate;
    const end = endDate?.length === 10 ? `${endDate}T23:59:59.999-04:00` : endDate;

    let query = supabase.from("expenses").select("amount", { count: "exact" });

    if (start) {
      query = query.gte("date", start);
    }
    if (end) {
      query = query.lte("date", end);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return data.reduce((acc, curr) => acc + Number(curr.amount), 0);
  }

  private mapToDomain(dbExpense: {
    id: string;
    description: string;
    amount: number;
    category: string;
    date: string;
    note: string | null;
    created_at: string;
    updated_at: string;
  }): Expense {
    return {
      id: dbExpense.id,
      description: dbExpense.description,
      amount: Number(dbExpense.amount),
      category: dbExpense.category,
      date: new Date(`${dbExpense.date}T12:00:00`),
      note: dbExpense.note,
      createdAt: new Date(dbExpense.created_at),
      updatedAt: new Date(dbExpense.updated_at),
    };
  }
}
