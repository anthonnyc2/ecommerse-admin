import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { SaleWithDetails } from "../domain/entities/Sale";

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
  ) {}

  async execute(
    startDate: string,
    endDate: string,
    existingSales?: SaleWithDetails[],
  ): Promise<FinancialAnalytics> {
    const [sales, expenses] = await Promise.all([
      existingSales
        ? Promise.resolve(existingSales)
        : this.saleRepository.getAllSales({ startDate, endDate }),
      this.expenseRepository.findByDateRange(new Date(startDate), new Date(endDate)),
    ]);

    // 2. Filter out non-contributing operations
    const activeSales = sales.filter((sale) => sale.status !== "CANCELLED");

    // 3. Billing & Collection Metrics
    const totalBilled = activeSales.reduce((acc, sale) => acc + Number(sale.total), 0);
    const totalCollected = activeSales.reduce((acc, sale) => acc + Number(sale.amountPaid || 0), 0);
    const totalReceivable = activeSales.reduce(
      (acc, sale) => acc + (Number(sale.total) - Number(sale.amountPaid || 0)),
      0,
    );

    // 4. Net Revenue (Subtracting shipping costs as they are non-marginable operational pass-throughs)
    const totalShipping = activeSales.reduce((acc, sale) => acc + Number(sale.shipping || 0), 0);
    const totalCollectedNet = totalCollected - totalShipping;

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
    const totalGrossRevenue = activeSales.reduce((acc, sale) => {
      const subtotal = sale.items.reduce(
        (itemAcc, item) => itemAcc + item.price * item.quantity,
        0,
      );
      return acc + subtotal;
    }, 0);

    const totalDiscounts = activeSales.reduce((acc, sale) => acc + (Number(sale.discount) || 0), 0);

    // 7. Operating Expenses (OPEX)
    const totalOpex = expenses.reduce((acc, exp) => acc + exp.amount, 0);

    // 8. Profitability Metrics
    // Gross Profit: (Item Revenue - Item Costs)
    const totalGrossProfit = totalGrossRevenue - totalCost;
    const grossMarginPercentage =
      totalGrossRevenue > 0 ? (totalGrossProfit / totalGrossRevenue) * 100 : 0;

    // Financial Drains: OPEX + Discounts
    const totalFinancialDrains = totalOpex + totalDiscounts;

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
      totalGrossProfit,
      grossMarginPercentage,
      totalFinancialDrains,
      netUtility,
      netMarginPercentage,
      salesCount: activeSales.length,
    };
  }
}
