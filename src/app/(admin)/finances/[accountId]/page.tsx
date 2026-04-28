import { Metadata } from "next";
import {
  getAccountByIdAction,
  getPaginatedTransactionsAction,
  getAccountsWithBalancesAction,
} from "../actions";
import AccountDetailClient from "./AccountDetailClient";
import Link from "next/link";
import { TransactionType } from "@/core/domain/entities/Transaction";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detalle de Cuenta - Admin",
};

export default async function AccountDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ accountId: string }>;
  searchParams: Promise<{
    page?: string;
    type?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
  }>;
}) {
  const accountId = (await params).accountId;
  const searchParamsResolved = await searchParams;
  const page = parseInt(searchParamsResolved.page || "1");
  const type = searchParamsResolved.type as TransactionType | undefined;
  const startDate = searchParamsResolved.startDate;
  const endDate = searchParamsResolved.endDate;
  const search = searchParamsResolved.search;
  const limit = 20;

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

  const { data: ledger, total } = await getPaginatedTransactionsAction({
    accountId: account.id,
    type,
    startDate,
    endDate,
    search,
    page,
    limit,
  });
  const allAccounts = await getAccountsWithBalancesAction();

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <AccountDetailClient
        account={account}
        initialLedger={ledger}
        allAccounts={allAccounts}
        totalCount={total}
        currentPage={page}
        pageSize={limit}
      />
    </div>
  );
}
