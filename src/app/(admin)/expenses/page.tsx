import { createClient } from "@/infrastructure/supabase/server";
import ExpensesClient from "./ExpensesClient";
import { getAccountsWithBalancesAction } from "../finances/actions";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  const supabase = await createClient();

  // Fetch accounts for the selector
  const accounts = await getAccountsWithBalancesAction();

  const { data: expenses, error } = await supabase
    .from("expenses")
    .select("*")
    .order("date", { ascending: false });

  if (error) {
    console.error("Error fetching expenses:", error);
  }

  return (
    <div className="space-y-6">
      <ExpensesClient 
        initialExpenses={expenses || []} 
        accounts={accounts}
      />
    </div>
  );
}
