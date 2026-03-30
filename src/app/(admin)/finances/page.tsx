import { Metadata } from "next";
import { getAccountsWithBalancesAction, getLedgerTransactionsAction } from "./actions";
import FinancesClient from "./FinancesClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Finanzas y Libro Mayor - Admin",
};

export default async function FinancesPage() {
  const accounts = await getAccountsWithBalancesAction();
  const ledger = await getLedgerTransactionsAction();

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <FinancesClient initialAccounts={accounts} initialLedger={ledger} />
    </div>
  );
}
