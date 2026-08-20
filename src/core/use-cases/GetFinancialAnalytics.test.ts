import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetFinancialAnalytics } from "./GetFinancialAnalytics";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";
import { FinancialTransaction } from "../domain/entities/Transaction";
import { Expense } from "../domain/entities/Expense";
import { PNL_BUCKETS } from "@/lib/expense-constants";

const START_DATE = "2026-01-01";
const END_DATE = "2026-01-31";

function buildManualTransaction(overrides: Partial<FinancialTransaction>): FinancialTransaction {
  return {
    id: "tx-1",
    accountId: "acc-1",
    type: "INCOME",
    amount: 0,
    runningBalance: 0,
    currency: "BOB",
    referenceType: "MANUAL",
    affectsPnl: true,
    createdAt: `${START_DATE}T00:00:00Z`,
    ...overrides,
  };
}

function buildExpense(overrides: Partial<Expense>): Expense {
  const defaultDate = new Date(START_DATE);
  return {
    id: "exp-1",
    description: "Gasto de prueba",
    amount: 0,
    category: "Otros",
    date: defaultDate,
    createdAt: defaultDate,
    updatedAt: defaultDate,
    ...overrides,
  };
}

describe("GetFinancialAnalytics Use Case — Manual Transactions", () => {
  let mockSaleRepo: ISaleRepository;
  let mockExpenseRepo: IExpenseRepository;
  let mockFinancialRepo: IFinancialRepository;
  let mockInventoryRepo: IInventoryRepository;
  let useCase: GetFinancialAnalytics;

  beforeEach(() => {
    mockSaleRepo = { getAllSales: vi.fn().mockResolvedValue([]) } as unknown as ISaleRepository;
    mockExpenseRepo = {
      findByDateRange: vi.fn().mockResolvedValue([]),
    } as unknown as IExpenseRepository;
    mockFinancialRepo = {
      getManualPnlTransactions: vi.fn().mockResolvedValue([]),
    } as unknown as IFinancialRepository;
    mockInventoryRepo = {
      getShrinkageValue: vi.fn().mockResolvedValue({ totalValue: 0, totalUnits: 0 }),
    } as unknown as IInventoryRepository;

    useCase = new GetFinancialAnalytics(
      mockSaleRepo,
      mockExpenseRepo,
      mockFinancialRepo,
      mockInventoryRepo,
    );
  });

  it("suma un ingreso manual en BOB a totalBilled, totalCollected y totalGrossRevenue", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockResolvedValue([
      buildManualTransaction({ type: "INCOME", amount: 200, currency: "BOB" }),
    ]);

    const result = await useCase.execute(START_DATE, END_DATE, []);

    expect(result.totalBilled).toBe(200);
    expect(result.totalCollected).toBe(200);
    expect(result.totalGrossRevenue).toBe(200);
    expect(result.totalOpex).toBe(0);
  });

  it("suma un egreso manual en BOB a totalOpex y reduce netUtility", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockResolvedValue([
      buildManualTransaction({ type: "EXPENSE", amount: 80, currency: "BOB" }),
    ]);

    const result = await useCase.execute(START_DATE, END_DATE, []);

    expect(result.totalOpex).toBe(80);
    expect(result.totalFinancialDrains).toBe(80);
    expect(result.netUtility).toBe(-80);
  });

  it("convierte a BOB un ingreso y un egreso manual en USD usando la tasa de cambio", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockResolvedValue([
      buildManualTransaction({
        id: "tx-income",
        type: "INCOME",
        amount: 10,
        currency: "USD",
        exchangeRate: 7,
      }),
      buildManualTransaction({
        id: "tx-expense",
        type: "EXPENSE",
        amount: 5,
        currency: "USD",
        exchangeRate: 7,
      }),
    ]);

    const result = await useCase.execute(START_DATE, END_DATE, []);

    expect(result.totalGrossRevenue).toBe(70); // 10 USD * 7
    expect(result.totalOpex).toBe(35); // 5 USD * 7
  });

  it("no altera los totales si el repositorio no devuelve transacciones (affects_pnl=false ya filtrado en el repo)", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockResolvedValue([]);

    const result = await useCase.execute(START_DATE, END_DATE, []);

    expect(result.totalBilled).toBe(0);
    expect(result.totalOpex).toBe(0);
    expect(result.netUtility).toBe(0);
  });

  it("delega el rango de fechas exacto a getManualPnlTransactions", async () => {
    await useCase.execute("2026-02-01", "2026-02-28", []);

    expect(mockFinancialRepo.getManualPnlTransactions).toHaveBeenCalledWith(
      "2026-02-01",
      "2026-02-28",
    );
  });
});

describe("GetFinancialAnalytics Use Case — OPEX buckets & merma de inventario", () => {
  let mockSaleRepo: ISaleRepository;
  let mockExpenseRepo: IExpenseRepository;
  let mockFinancialRepo: IFinancialRepository;
  let mockInventoryRepo: IInventoryRepository;
  let useCase: GetFinancialAnalytics;

  beforeEach(() => {
    mockSaleRepo = { getAllSales: vi.fn().mockResolvedValue([]) } as unknown as ISaleRepository;
    mockExpenseRepo = {
      findByDateRange: vi.fn().mockResolvedValue([]),
    } as unknown as IExpenseRepository;
    mockFinancialRepo = {
      getManualPnlTransactions: vi.fn().mockResolvedValue([]),
    } as unknown as IFinancialRepository;
    mockInventoryRepo = {
      getShrinkageValue: vi.fn().mockResolvedValue({ totalValue: 0, totalUnits: 0 }),
    } as unknown as IInventoryRepository;

    useCase = new GetFinancialAnalytics(
      mockSaleRepo,
      mockExpenseRepo,
      mockFinancialRepo,
      mockInventoryRepo,
    );
  });

  it("suma la merma a totalFinancialDrains y reduce netUtility en el mismo monto", async () => {
    vi.mocked(mockInventoryRepo.getShrinkageValue).mockResolvedValue({
      totalValue: 45,
      totalUnits: 3,
    });

    const result = await useCase.execute(START_DATE, END_DATE, []);

    expect(result.totalShrinkage).toBe(45);
    expect(result.totalFinancialDrains).toBe(45);
    expect(result.netUtility).toBe(-45);
  });

  it("expone totalShrinkage como passthrough directo del repositorio", async () => {
    vi.mocked(mockInventoryRepo.getShrinkageValue).mockResolvedValue({
      totalValue: 12.5,
      totalUnits: 1,
    });

    const result = await useCase.execute(START_DATE, END_DATE, []);

    expect(result.totalShrinkage).toBe(12.5);
  });

  it("mapea gastos de categorías conocidas a su bucket contable", async () => {
    vi.mocked(mockExpenseRepo.findByDateRange).mockResolvedValue([
      buildExpense({ id: "exp-marketing", category: "Marketing & Publicidad", amount: 100 }),
      buildExpense({ id: "exp-impuestos", category: "Impuestos & Tasas", amount: 50 }),
    ]);

    const result = await useCase.execute(START_DATE, END_DATE, []);

    expect(result.opexByBucket["Gastos de Venta"]).toBe(100);
    expect(result.opexByBucket["Impuestos"]).toBe(50);
    expect(result.totalOpex).toBe(150);
  });

  it("mapea una categoría desconocida al bucket Otros", async () => {
    vi.mocked(mockExpenseRepo.findByDateRange).mockResolvedValue([
      buildExpense({ category: "Descuento en Ventas", amount: 30 }),
    ]);

    const result = await useCase.execute(START_DATE, END_DATE, []);

    expect(result.opexByBucket["Otros"]).toBe(30);
  });

  it("suma los egresos manuales al bucket Otros y reconcilia opexByBucket con totalOpex", async () => {
    vi.mocked(mockExpenseRepo.findByDateRange).mockResolvedValue([
      buildExpense({ category: "Alquiler / Servicios", amount: 200 }),
    ]);
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockResolvedValue([
      buildManualTransaction({ type: "EXPENSE", amount: 40, currency: "BOB" }),
    ]);

    const result = await useCase.execute(START_DATE, END_DATE, []);

    expect(result.opexByBucket["Gastos Administrativos"]).toBe(200);
    expect(result.opexByBucket["Otros"]).toBe(40);

    const bucketSum = Object.values(result.opexByBucket).reduce((acc, v) => acc + v, 0);
    expect(bucketSum).toBe(result.totalOpex);
  });

  it("devuelve las 5 keys de opexByBucket en 0 cuando no hay gastos ni egresos manuales", async () => {
    const result = await useCase.execute(START_DATE, END_DATE, []);

    expect(Object.keys(result.opexByBucket).sort()).toEqual([...PNL_BUCKETS].sort());
    for (const bucket of PNL_BUCKETS) {
      expect(result.opexByBucket[bucket]).toBe(0);
    }
  });
});
