import { createClient } from "@/infrastructure/supabase/server";
import ExpensesClient from "./ExpensesClient";
import { getAccountsWithBalancesAction } from "../finances/actions";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { Expense } from "@/core/domain/entities/Expense";
import { AccountWithBalance } from "@/core/use-cases/financial/GetAccounts";

export const dynamic = "force-dynamic";

const ITEMS_PER_PAGE = 15;

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const resolvedSearch = await searchParams;
  const currentPage = Number(resolvedSearch.page) || 1;

  const supabase = await createClient();
  const repository = new SupabaseExpenseRepository(supabase);

  // Fetch data in parallel with proper error handling
  let accounts: AccountWithBalance[] = [];
  let paginatedResult: { expenses: Expense[]; total: number } = { expenses: [], total: 0 };
  let totalAmount = 0;

  try {
    const now = new Date();
    // Start and end of current month
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const results = await Promise.all([
      getAccountsWithBalancesAction(),
      repository.getPaginatedExpenses({
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      }),
      repository.getTotalAmount(startOfMonth, endOfMonth),
    ]);

    accounts = results[0];
    paginatedResult = results[1];
    totalAmount = results[2];
  } catch (error) {
    console.error("Error loading expenses page data:", error);
  }

  const { expenses, total } = paginatedResult;
  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <ExpensesClient
        initialExpenses={expenses || []}
        accounts={accounts}
        totalCount={total}
        totalPages={totalPages}
        currentPage={currentPage}
        totalAmount={totalAmount as number}
      />
    </div>
  );
}
