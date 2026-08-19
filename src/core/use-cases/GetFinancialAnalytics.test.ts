import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetFinancialAnalytics } from "./GetFinancialAnalytics";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { FinancialTransaction } from "../domain/entities/Transaction";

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
    createdAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("GetFinancialAnalytics Use Case — Manual Transactions", () => {
  let mockSaleRepo: ISaleRepository;
  let mockExpenseRepo: IExpenseRepository;
  let mockFinancialRepo: IFinancialRepository;
  let useCase: GetFinancialAnalytics;

  beforeEach(() => {
    mockSaleRepo = { getAllSales: vi.fn().mockResolvedValue([]) } as unknown as ISaleRepository;
    mockExpenseRepo = {
      findByDateRange: vi.fn().mockResolvedValue([]),
    } as unknown as IExpenseRepository;
    mockFinancialRepo = {
      getManualPnlTransactions: vi.fn().mockResolvedValue([]),
    } as unknown as IFinancialRepository;

    useCase = new GetFinancialAnalytics(mockSaleRepo, mockExpenseRepo, mockFinancialRepo);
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
