import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";
import { SaleWithDetails } from "../domain/entities/Sale";
import { CurrencyType } from "../domain/entities/Account";
import { FinancialTransaction } from "../domain/entities/Transaction";
import { Expense } from "../domain/entities/Expense";
import { PnLBucket, PNL_BUCKETS, BUCKET_OTROS, getPnLBucket } from "@/lib/expense-constants";

export interface FinancialAnalytics {
  totalBilled: number;
  totalCollected: number;
  totalReceivable: number;
  totalShipping: number;
  totalCollectedNet: number;
  totalCost: number;
  totalGrossRevenue: number;
  totalDiscounts: number;
  totalOpex: number;
  opexByBucket: Record<PnLBucket, number>;
  totalShrinkage: number;
  totalGrossProfit: number;
  grossMarginPercentage: number;
  totalFinancialDrains: number;
  netUtility: number;
  netMarginPercentage: number;
  salesCount: number;
}

/**
 * Consolidates business analytics and profit calculations for a specific date range.
 * Logic extracted and centralized from DashboardContent for better testability and reuse.
 */
export class GetFinancialAnalytics {
  constructor(
    private saleRepository: ISaleRepository,
    private expenseRepository: IExpenseRepository,
    private financialRepository: IFinancialRepository,
    private inventoryRepository: IInventoryRepository,
  ) {}

  private convertToBob(
    amount: number,
    currency: CurrencyType,
    exchangeRate?: number | null,
  ): number {
    if (currency === "BOB") return amount;
    return amount * (exchangeRate ?? 0);
  }

  // Manual transactions marked affects_pnl=true fold directly into Sales
  // (income) or OPEX (expense) — no separate "Otros Ingresos/Gastos" bucket,
  // per the approved design (docs/superpowers/specs/2026-08-18-manual-transactions-pnl-design.md).
  private computeManualPnlTotals(manualTransactions: FinancialTransaction[]): {
    manualIncomeBob: number;
    manualExpenseBob: number;
  } {
    const manualIncomeBob = manualTransactions
      .filter((tx) => tx.type === "INCOME")
      .reduce((acc, tx) => acc + this.convertToBob(tx.amount, tx.currency, tx.exchangeRate), 0);
    const manualExpenseBob = manualTransactions
      .filter((tx) => tx.type === "EXPENSE")
      .reduce((acc, tx) => acc + this.convertToBob(tx.amount, tx.currency, tx.exchangeRate), 0);
    return { manualIncomeBob, manualExpenseBob };
  }

  // Manual expense transactions have no `category` to map, so they land in
  // BUCKET_OTROS — the sum of all buckets must always reconcile to totalOpex.
  private computeOpexByBucket(
    expenses: Expense[],
    manualExpenseBob: number,
  ): Record<PnLBucket, number> {
    const byBucket = Object.fromEntries(PNL_BUCKETS.map((bucket) => [bucket, 0])) as Record<
      PnLBucket,
      number
    >;

    for (const expense of expenses) {
      const bucket = getPnLBucket(expense.category);
      byBucket[bucket] += expense.amount;
    }
    byBucket[BUCKET_OTROS] += manualExpenseBob;

    return byBucket;
  }

  async execute(
    startDate: string,
    endDate: string,
    existingSales?: SaleWithDetails[],
  ): Promise<FinancialAnalytics> {
    const [sales, expenses, manualTransactions, shrinkage] = await Promise.all([
      existingSales
        ? Promise.resolve(existingSales)
        : this.saleRepository.getAllSales({ startDate, endDate }),
      this.expenseRepository.findByDateRange(startDate, endDate),
      this.financialRepository.getManualPnlTransactions(startDate, endDate),
      this.inventoryRepository.getShrinkageValue(startDate, endDate),
    ]);

    // 2. Filter out non-contributing operations
    const activeSales = sales.filter((sale) => sale.status !== "CANCELLED");

    // 3. Billing & Collection Metrics
    let totalBilled = activeSales.reduce((acc, sale) => acc + Number(sale.total), 0);
    let totalCollected = activeSales.reduce((acc, sale) => acc + Number(sale.amountPaid || 0), 0);
    const totalReceivable = activeSales.reduce(
      (acc, sale) => acc + (Number(sale.total) - Number(sale.amountPaid || 0)),
      0,
    );

    // 4. Shipping (non-marginable operational pass-through)
    const totalShipping = activeSales.reduce((acc, sale) => acc + Number(sale.shipping || 0), 0);

    // 5. Cost of Goods Sold (COGS)
    // Calculated from historical cost_price stored at the moment of sale
    const totalCost = activeSales.reduce((acc, sale) => {
      const saleCost = sale.items.reduce(
        (itemAcc, item) => itemAcc + Number(item.costPrice || 0) * item.quantity,
        0,
      );
      return acc + saleCost;
    }, 0);

    // 6. Gross Revenue calculation (Original item prices before sale-level discounts)
    let totalGrossRevenue = activeSales.reduce((acc, sale) => {
      const subtotal = sale.items.reduce(
        (itemAcc, item) => itemAcc + item.price * item.quantity,
        0,
      );
      return acc + subtotal;
    }, 0);

    const totalDiscounts = activeSales.reduce((acc, sale) => acc + (Number(sale.discount) || 0), 0);

    // 7. Operating Expenses (OPEX)
    let totalOpex = expenses.reduce((acc, exp) => acc + exp.amount, 0);

    // 7b. Manual transactions flagged as P&L-relevant
    const { manualIncomeBob, manualExpenseBob } = this.computeManualPnlTotals(manualTransactions);
    totalBilled += manualIncomeBob;
    totalCollected += manualIncomeBob;
    totalGrossRevenue += manualIncomeBob;
    totalOpex += manualExpenseBob;

    // 7c. OPEX broken down by accounting bucket (Ventas/Admin/Financiero/Impuestos/Otros)
    const opexByBucket = this.computeOpexByBucket(expenses, manualExpenseBob);

    // 7d. Inventory shrinkage (confirmed LOSS/DAMAGE/THEFT) — never part of a
    // sale, so it can't already be inside totalCost; kept as its own field
    // for visibility, and folded into financial drains below.
    const totalShrinkage = shrinkage.totalValue;

    // Net Revenue (after manual income is folded in above)
    const totalCollectedNet = totalCollected - totalShipping;

    // 8. Profitability Metrics
    // Gross Profit: (Item Revenue - Item Costs)
    const totalGrossProfit = totalGrossRevenue - totalCost;
    const grossMarginPercentage =
      totalGrossRevenue > 0 ? (totalGrossProfit / totalGrossRevenue) * 100 : 0;

    // Financial Drains: OPEX + Discounts + Shrinkage
    const totalFinancialDrains = totalOpex + totalDiscounts + totalShrinkage;

    // Net Utility: (Gross Profit - Drains)
    const netUtility = totalGrossProfit - totalFinancialDrains;
    const netMarginPercentage = totalGrossRevenue > 0 ? (netUtility / totalGrossRevenue) * 100 : 0;

    return {
      totalBilled,
      totalCollected,
      totalReceivable,
      totalShipping,
      totalCollectedNet,
      totalCost,
      totalGrossRevenue,
      totalDiscounts,
      totalOpex,
      opexByBucket,
      totalShrinkage,
      totalGrossProfit,
      grossMarginPercentage,
      totalFinancialDrains,
      netUtility,
      netMarginPercentage,
      salesCount: activeSales.length,
    };
  }
}
