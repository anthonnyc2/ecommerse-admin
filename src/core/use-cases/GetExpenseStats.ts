import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";

export interface ExpenseStatsResult {
  expenses: {
    id: string;
    description: string;
    amount: number;
    category: string;
    date: Date;
    note?: string | null;
  }[];
  totalAmount: number;
  totalRevenue: number;
  expenseToRevenueRatio: number;
  previousPeriod: {
    totalAmount: number;
    totalRevenue: number;
  };
  deltas: {
    totalAmount: number;
    totalRevenue: number;
    expenseToRevenueRatio: number;
  };
}

export class GetExpenseStats {
  constructor(
    private expenseRepository: IExpenseRepository,
    private saleRepository: ISaleRepository,
  ) {}

  async execute(startDate: string, endDate: string): Promise<ExpenseStatsResult> {
    const { previousStart, previousEnd } = this.computePreviousPeriod(startDate, endDate);

    const [currentExpenses, currentCategoryMetrics, prevExpenses, prevCategoryMetrics] =
      await Promise.all([
        this.expenseRepository.findByDateRange(startDate, endDate),
        this.saleRepository.getSalesMetricsByCategory(startDate, endDate),
        this.expenseRepository.findByDateRange(previousStart, previousEnd),
        this.saleRepository.getSalesMetricsByCategory(previousStart, previousEnd),
      ]);

    const currentSales = await this.saleRepository.getAllSales({ startDate, endDate });
    const prevSales = await this.saleRepository.getAllSales({
      startDate: previousStart,
      endDate: previousEnd,
    });

    const currentTotalDiscounts = currentSales
      .filter((s) => s.status !== "CANCELLED")
      .reduce((acc, s) => acc + (Number(s.discount) || 0), 0);
    const prevTotalDiscounts = prevSales
      .filter((s) => s.status !== "CANCELLED")
      .reduce((acc, s) => acc + (Number(s.discount) || 0), 0);

    const currentExpensesWithDiscount = this.addVirtualDiscount(
      currentExpenses,
      currentTotalDiscounts,
    );
    const prevExpensesWithDiscount = this.addVirtualDiscount(prevExpenses, prevTotalDiscounts);

    const currentTotalAmount = currentExpensesWithDiscount.reduce((sum, e) => sum + e.amount, 0);
    const prevTotalAmount = prevExpensesWithDiscount.reduce((sum, e) => sum + e.amount, 0);

    const currentRevenue = currentCategoryMetrics.reduce((s, m) => s + m.revenue, 0);
    const prevRevenue = prevCategoryMetrics.reduce((s, m) => s + m.revenue, 0);

    const currentRatio = currentRevenue > 0 ? (currentTotalAmount / currentRevenue) * 100 : 0;
    const prevRatio = prevRevenue > 0 ? (prevTotalAmount / prevRevenue) * 100 : 0;

    return {
      expenses: currentExpensesWithDiscount,
      totalAmount: currentTotalAmount,
      totalRevenue: currentRevenue,
      expenseToRevenueRatio: currentRatio,
      previousPeriod: {
        totalAmount: prevTotalAmount,
        totalRevenue: prevRevenue,
      },
      deltas: {
        totalAmount: this.delta(currentTotalAmount, prevTotalAmount),
        totalRevenue: this.delta(currentRevenue, prevRevenue),
        expenseToRevenueRatio: this.ratioDelta(currentRatio, prevRatio),
      },
    };
  }

  private addVirtualDiscount(
    expenses: {
      id: string;
      description: string;
      amount: number;
      category: string;
      date: Date;
      note?: string | null;
    }[],
    totalDiscounts: number,
  ) {
    const result = [...expenses];
    if (totalDiscounts > 0) {
      result.push({
        id: "virtual-discount",
        description: "Sumatoria de descuentos otorgados en ventas",
        amount: totalDiscounts,
        category: "Descuento en Ventas",
        date: new Date(),
        note: "Gasto virtual generado automáticamente desde las ventas del periodo",
      });
    }
    return result;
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

  private delta(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / Math.abs(previous)) * 100;
  }

  private ratioDelta(current: number, previous: number): number {
    return current - previous;
  }
}
