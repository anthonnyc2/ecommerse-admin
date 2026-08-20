import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { SaleWithDetails } from "../domain/entities/Sale";
import { Expense } from "../domain/entities/Expense";
import { FinancialTransaction } from "../domain/entities/Transaction";
import { PnLBucket, PNL_BUCKETS, getPnLBucket } from "@/lib/expense-constants";
import { convertToBob, computePreviousPeriod, delta } from "@/lib/financial-calculations";

interface PeriodTotals {
  ingresosBrutos: number;
  descuentos: number;
  ingresosNetos: number;
  costoVentas: number;
  utilidadBruta: number;
  margenBrutoPercentage: number;
  gastosOperativos: number;
  gastosOperativosPorBucket: Record<PnLBucket, number>;
  merma: number;
  otrosIngresos: number;
  otrosEgresos: number;
  utilidadNeta: number;
  margenNetoPercentage: number;
  salesCount: number;
}

export interface IncomeStatementResult extends PeriodTotals {
  previousPeriod: PeriodTotals;
  deltas: Record<keyof Omit<PeriodTotals, "gastosOperativosPorBucket">, number>;
}

export class GetIncomeStatement {
  constructor(
    private saleRepository: ISaleRepository,
    private expenseRepository: IExpenseRepository,
    private inventoryRepository: IInventoryRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(startDate: string, endDate: string): Promise<IncomeStatementResult> {
    const { previousStart, previousEnd } = computePreviousPeriod(startDate, endDate);

    const [current, previous] = await Promise.all([
      this.computePeriodTotals(startDate, endDate),
      this.computePeriodTotals(previousStart, previousEnd),
    ]);

    return {
      ...current,
      previousPeriod: previous,
      deltas: this.computeDeltas(current, previous),
    };
  }

  private async computePeriodTotals(startDate: string, endDate: string): Promise<PeriodTotals> {
    const [sales, expenses, shrinkage, manualTransactions] = await Promise.all([
      this.saleRepository.getAllSales({ startDate, endDate }),
      this.expenseRepository.findByDateRange(startDate, endDate),
      this.inventoryRepository.getShrinkageValue(startDate, endDate),
      this.financialRepository.getManualPnlTransactions(startDate, endDate),
    ]);

    const activeSales = sales.filter((sale) => sale.status !== "CANCELLED");

    const { ingresosBrutos, descuentos, costoVentas } = this.computeSalesTotals(activeSales);
    const ingresosNetos = ingresosBrutos - descuentos;
    const utilidadBruta = ingresosNetos - costoVentas;
    const margenBrutoPercentage = ingresosNetos > 0 ? (utilidadBruta / ingresosNetos) * 100 : 0;

    const gastosOperativos = expenses.reduce((acc, exp) => acc + exp.amount, 0);
    const gastosOperativosPorBucket = this.computeOpexByBucket(expenses);
    const merma = shrinkage.totalValue;

    const { otrosIngresos, otrosEgresos } = this.computeOtrosTotals(manualTransactions);

    const utilidadNeta = utilidadBruta - gastosOperativos - merma + otrosIngresos - otrosEgresos;
    const margenNetoPercentage = ingresosNetos > 0 ? (utilidadNeta / ingresosNetos) * 100 : 0;

    return {
      ingresosBrutos,
      descuentos,
      ingresosNetos,
      costoVentas,
      utilidadBruta,
      margenBrutoPercentage,
      gastosOperativos,
      gastosOperativosPorBucket,
      merma,
      otrosIngresos,
      otrosEgresos,
      utilidadNeta,
      margenNetoPercentage,
      salesCount: activeSales.length,
    };
  }

  private computeSalesTotals(activeSales: SaleWithDetails[]): {
    ingresosBrutos: number;
    descuentos: number;
    costoVentas: number;
  } {
    const ingresosBrutos = activeSales.reduce((acc, sale) => {
      const subtotal = sale.items.reduce(
        (itemAcc, item) => itemAcc + item.price * item.quantity,
        0,
      );
      return acc + subtotal;
    }, 0);

    const descuentos = activeSales.reduce((acc, sale) => acc + (Number(sale.discount) || 0), 0);

    const costoVentas = activeSales.reduce((acc, sale) => {
      const saleCost = sale.items.reduce(
        (itemAcc, item) => itemAcc + Number(item.costPrice || 0) * item.quantity,
        0,
      );
      return acc + saleCost;
    }, 0);

    return { ingresosBrutos, descuentos, costoVentas };
  }

  // A diferencia de GetFinancialAnalytics, las transacciones manuales NO se
  // fusionan aquí — se exponen como secciones propias "Otros Ingresos/Egresos".
  private computeOpexByBucket(expenses: Expense[]): Record<PnLBucket, number> {
    const byBucket = Object.fromEntries(PNL_BUCKETS.map((bucket) => [bucket, 0])) as Record<
      PnLBucket,
      number
    >;

    for (const expense of expenses) {
      const bucket = getPnLBucket(expense.category);
      byBucket[bucket] += expense.amount;
    }

    return byBucket;
  }

  private computeOtrosTotals(manualTransactions: FinancialTransaction[]): {
    otrosIngresos: number;
    otrosEgresos: number;
  } {
    const otrosIngresos = manualTransactions
      .filter((tx) => tx.type === "INCOME")
      .reduce((acc, tx) => acc + convertToBob(tx.amount, tx.currency, tx.exchangeRate), 0);
    const otrosEgresos = manualTransactions
      .filter((tx) => tx.type === "EXPENSE")
      .reduce((acc, tx) => acc + convertToBob(tx.amount, tx.currency, tx.exchangeRate), 0);
    return { otrosIngresos, otrosEgresos };
  }

  private computeDeltas(
    current: PeriodTotals,
    previous: PeriodTotals,
  ): IncomeStatementResult["deltas"] {
    return {
      ingresosBrutos: delta(current.ingresosBrutos, previous.ingresosBrutos),
      descuentos: delta(current.descuentos, previous.descuentos),
      ingresosNetos: delta(current.ingresosNetos, previous.ingresosNetos),
      costoVentas: delta(current.costoVentas, previous.costoVentas),
      utilidadBruta: delta(current.utilidadBruta, previous.utilidadBruta),
      margenBrutoPercentage: delta(current.margenBrutoPercentage, previous.margenBrutoPercentage),
      gastosOperativos: delta(current.gastosOperativos, previous.gastosOperativos),
      merma: delta(current.merma, previous.merma),
      otrosIngresos: delta(current.otrosIngresos, previous.otrosIngresos),
      otrosEgresos: delta(current.otrosEgresos, previous.otrosEgresos),
      utilidadNeta: delta(current.utilidadNeta, previous.utilidadNeta),
      margenNetoPercentage: delta(current.margenNetoPercentage, previous.margenNetoPercentage),
      salesCount: delta(current.salesCount, previous.salesCount),
    };
  }
}
