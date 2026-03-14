import { createClient } from "@/infrastructure/supabase/server";
import ExpensesClient from "./ExpensesClient";

export default async function ExpensesPage() {
  const supabase = await createClient();

  const { data: expenses, error } = await supabase
    .from("expenses")
    .select("*")
    .order("date", { ascending: false });

  if (error) {
    console.error("Error fetching expenses:", error);
  }

  return (
    <div className="space-y-6">
      <ExpensesClient initialExpenses={expenses || []} />
    </div>
  );
}
