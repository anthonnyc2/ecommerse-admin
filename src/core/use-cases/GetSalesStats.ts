import { ISaleRepository } from "../domain/repositories/ISaleRepository";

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
  constructor(private saleRepository: ISaleRepository) {}

  async execute(startDate: string, endDate: string): Promise<SalesStatsResult> {
    const { previousStart, previousEnd } = this.computePreviousPeriod(startDate, endDate);

    const [currentMetrics, currentOverview, prevMetrics, prevOverview] = await Promise.all([
      this.saleRepository.getSalesMetricsByCategory(startDate, endDate),
      this.saleRepository.getSalesOverview(startDate, endDate),
      this.saleRepository.getSalesMetricsByCategory(previousStart, previousEnd),
      this.saleRepository.getSalesOverview(previousStart, previousEnd),
    ]);

    const currentTotals = this.computeTotals(currentMetrics, currentOverview);
    const previousTotals = this.computeTotals(prevMetrics, prevOverview);
    const deltas = this.computeDeltas(currentTotals, previousTotals);

    return {
      categoryMetrics: currentMetrics,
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

  private computePreviousPeriod(startDate: string, endDate: string) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const durationMs = end.getTime() - start.getTime();
    const previousEnd = new Date(start.getTime() - 1);
    const previousStart = new Date(previousEnd.getTime() - durationMs);
    return {
      previousStart: this.toISODate(previousStart),
      previousEnd: this.toISODate(previousEnd),
    };
  }

  private toISODate(d: Date): string {
    return d.toISOString().split("T")[0];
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
      revenue: this.delta(current.revenue, previous.revenue),
      profit: this.delta(current.profit, previous.profit),
      quantity: this.delta(current.quantity, previous.quantity),
      transactionCount: this.delta(current.transactionCount, previous.transactionCount),
      totalDiscounts: this.delta(current.totalDiscounts, previous.totalDiscounts),
      averageTicket: this.delta(current.averageTicket, previous.averageTicket),
    };
  }

  private delta(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / Math.abs(previous)) * 100;
  }
}
