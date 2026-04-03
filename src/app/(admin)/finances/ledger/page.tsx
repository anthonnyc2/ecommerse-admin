import { Metadata } from "next";
import { getAccountsWithBalancesAction, getPaginatedTransactionsAction } from "../actions";
import LedgerClient from "./LedgerClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Historial Completo - Libro Mayor",
};

export default async function LedgerPage() {
  const accounts = await getAccountsWithBalancesAction();

  // Deault range: Last 30 days
  const today = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(today.getDate() - 30);

  const startDate = thirtyDaysAgo.toISOString().split("T")[0];
  const endDate = today.toISOString().split("T")[0];

  const initialData = await getPaginatedTransactionsAction({
    page: 1,
    limit: 15,
    startDate,
    endDate,
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <LedgerClient
        accounts={accounts}
        initialTransactions={initialData.data}
        initialTotal={initialData.total}
        initialStartDate={startDate}
        initialEndDate={endDate}
      />
    </div>
  );
}
