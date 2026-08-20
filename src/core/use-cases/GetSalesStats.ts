import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { FinancialTransaction } from "../domain/entities/Transaction";
import { convertToBob, computePreviousPeriod, delta } from "@/lib/financial-calculations";

const MANUAL_INCOME_CATEGORY = "Ingreso Manual";

export interface SalesOverviewData {
  transactionCount: number;
  totalDiscounts: number;
  byPaymentMethod: { method: string; count: number; revenue: number }[];
  byTag: { tag: string; count: number; revenue: number }[];
  dailyTrend: { date: string; revenue: number; transactions: number }[];
}

export interface ComputedOverview extends SalesOverviewData {
  averageTicket: number;
}

export interface SalesStatsResult {
  categoryMetrics: { category: string; quantity: number; revenue: number; profit: number }[];
  overview: ComputedOverview;
  previousPeriod: {
    revenue: number;
    profit: number;
    quantity: number;
    transactionCount: number;
    totalDiscounts: number;
    averageTicket: number;
  };
  deltas: {
    revenue: number;
    profit: number;
    quantity: number;
    transactionCount: number;
    totalDiscounts: number;
    averageTicket: number;
  };
}

export class GetSalesStats {
  constructor(
    private saleRepository: ISaleRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(startDate: string, endDate: string): Promise<SalesStatsResult> {
    const { previousStart, previousEnd } = computePreviousPeriod(startDate, endDate);

    const [
      currentMetrics,
      currentOverview,
      prevMetrics,
      prevOverview,
      currentManualTransactions,
      prevManualTransactions,
    ] = await Promise.all([
      this.saleRepository.getSalesMetricsByCategory(startDate, endDate),
      this.saleRepository.getSalesOverview(startDate, endDate),
      this.saleRepository.getSalesMetricsByCategory(previousStart, previousEnd),
      this.saleRepository.getSalesOverview(previousStart, previousEnd),
      this.financialRepository.getManualPnlTransactions(startDate, endDate),
      this.financialRepository.getManualPnlTransactions(previousStart, previousEnd),
    ]);

    const currentMetricsWithManual = this.withManualIncomeCategory(
      currentMetrics,
      currentManualTransactions,
    );
    const prevMetricsWithManual = this.withManualIncomeCategory(
      prevMetrics,
      prevManualTransactions,
    );

    const currentTotals = this.computeTotals(currentMetricsWithManual, currentOverview);
    const previousTotals = this.computeTotals(prevMetricsWithManual, prevOverview);
    const deltas = this.computeDeltas(currentTotals, previousTotals);

    return {
      categoryMetrics: currentMetricsWithManual,
      overview: {
        transactionCount: currentOverview.transactionCount,
        totalDiscounts: currentOverview.totalDiscounts,
        averageTicket:
          currentOverview.transactionCount > 0
            ? currentTotals.revenue / currentOverview.transactionCount
            : 0,
        byPaymentMethod: currentOverview.byPaymentMethod,
        byTag: currentOverview.byTag,
        dailyTrend: currentOverview.dailyTrend,
      },
      previousPeriod: previousTotals,
      deltas,
    };
  }

  // Manual transactions marked affects_pnl=true, type INCOME, folded into a
  // single virtual category row — categoryMetrics has no per-row id, and the
  // UI keys the ranking table/pie chart by `category`, so one aggregated row
  // (not one per transaction) is what fits this shape.
  private withManualIncomeCategory(
    metrics: { category: string; quantity: number; revenue: number; profit: number }[],
    manualTransactions: FinancialTransaction[],
  ) {
    const manualIncomeBob = manualTransactions
      .filter((tx) => tx.type === "INCOME")
      .reduce((acc, tx) => acc + convertToBob(tx.amount, tx.currency, tx.exchangeRate), 0);

    if (manualIncomeBob <= 0) return metrics;

    return [
      ...metrics,
      {
        category: MANUAL_INCOME_CATEGORY,
        quantity: 0,
        revenue: manualIncomeBob,
        profit: manualIncomeBob,
      },
    ];
  }

  private computeTotals(
    metrics: { revenue: number; profit: number; quantity: number }[],
    overview: { transactionCount: number; totalDiscounts: number },
  ) {
    const revenue = metrics.reduce((s, m) => s + m.revenue, 0);
    const profit = metrics.reduce((s, m) => s + m.profit, 0);
    const quantity = metrics.reduce((s, m) => s + m.quantity, 0);
    const averageTicket = overview.transactionCount > 0 ? revenue / overview.transactionCount : 0;
    return {
      revenue,
      profit,
      quantity,
      transactionCount: overview.transactionCount,
      totalDiscounts: overview.totalDiscounts,
      averageTicket,
    };
  }

  private computeDeltas(
    current: {
      revenue: number;
      profit: number;
      quantity: number;
      transactionCount: number;
      totalDiscounts: number;
      averageTicket: number;
    },
    previous: {
      revenue: number;
      profit: number;
      quantity: number;
      transactionCount: number;
      totalDiscounts: number;
      averageTicket: number;
    },
  ) {
    return {
      revenue: delta(current.revenue, previous.revenue),
      profit: delta(current.profit, previous.profit),
      quantity: delta(current.quantity, previous.quantity),
      transactionCount: delta(current.transactionCount, previous.transactionCount),
      totalDiscounts: delta(current.totalDiscounts, previous.totalDiscounts),
      averageTicket: delta(current.averageTicket, previous.averageTicket),
    };
  }
}
