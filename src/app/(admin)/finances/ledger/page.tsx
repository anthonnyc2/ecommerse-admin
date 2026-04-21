import { Metadata } from "next";
import { getAccountsWithBalancesAction, getPaginatedTransactionsAction } from "../actions";
import LedgerClient from "./LedgerClient";
import { TIMEZONE, formatToZonedISODate } from "@/lib/utils/date";
import { toZonedTime } from "date-fns-tz";
import { subDays } from "date-fns";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Historial Completo - Libro Mayor",
};

export default async function LedgerPage() {
  const accounts = await getAccountsWithBalancesAction();

  // Deault range: Last 30 days
  const zonedNow = toZonedTime(new Date(), TIMEZONE);
  const thirtyDaysAgo = subDays(zonedNow, 30);

  const startDate = formatToZonedISODate(thirtyDaysAgo);
  const endDate = formatToZonedISODate(zonedNow);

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
