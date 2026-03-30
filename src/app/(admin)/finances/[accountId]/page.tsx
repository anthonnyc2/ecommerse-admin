import { Metadata } from "next";
import { getAccountByIdAction, getLedgerTransactionsAction, getAccountsWithBalancesAction } from "../actions";
import AccountDetailClient from "./AccountDetailClient";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detalle de Cuenta - Admin",
};

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ accountId: string }>;
}) {
  const accountId = (await params).accountId;
  const account = await getAccountByIdAction(accountId);

  if (!account) {
    return (
      <div className="max-w-7xl mx-auto p-8 text-center bg-card rounded-2xl border border-card-border/50 shadow-sm mt-8">
        <h1 className="text-2xl font-bold mb-4">Cuenta no encontrada</h1>
        <Link href="/finances" className="text-amber-500 hover:underline">
          Volver a finanzas
        </Link>
      </div>
    );
  }

  const ledger = await getLedgerTransactionsAction(account.id);
  const allAccounts = await getAccountsWithBalancesAction();

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <AccountDetailClient 
        account={account} 
        initialLedger={ledger} 
        allAccounts={allAccounts}
      />
    </div>
  );
}
