import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetSalesStats } from "./GetSalesStats";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";

const START_DATE = "2026-01-01";
const END_DATE = "2026-01-31";
const MANUAL_INCOME_CATEGORY = "Ingreso Manual";

const EMPTY_OVERVIEW = {
  transactionCount: 0,
  totalDiscounts: 0,
  byPaymentMethod: [],
  byTag: [],
  dailyTrend: [],
};

describe("GetSalesStats Use Case — Ingresos manuales (affects_pnl)", () => {
  let mockSaleRepo: ISaleRepository;
  let mockFinancialRepo: IFinancialRepository;
  let useCase: GetSalesStats;

  beforeEach(() => {
    mockSaleRepo = {
      getSalesMetricsByCategory: vi.fn().mockResolvedValue([]),
      getSalesOverview: vi.fn().mockResolvedValue(EMPTY_OVERVIEW),
    } as unknown as ISaleRepository;
    mockFinancialRepo = {
      getManualPnlTransactions: vi.fn().mockResolvedValue([]),
    } as unknown as IFinancialRepository;

    useCase = new GetSalesStats(mockSaleRepo, mockFinancialRepo);
  });

  it("no agrega la categoría 'Ingreso Manual' cuando no hay transacciones manuales", async () => {
    const result = await useCase.execute(START_DATE, END_DATE);

    expect(
      result.categoryMetrics.find((m) => m.category === MANUAL_INCOME_CATEGORY),
    ).toBeUndefined();
  });

  it("agrega una fila 'Ingreso Manual' (BOB) e incluye su monto en el revenue total", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockImplementation(async (start) =>
      start === START_DATE
        ? [
            {
              id: "tx-1",
              accountId: "acc-1",
              type: "INCOME",
              amount: 500,
              runningBalance: 0,
              currency: "BOB",
              referenceType: "MANUAL",
              description: "Ingreso extra",
              createdAt: START_DATE,
              affectsPnl: true,
            },
          ]
        : [],
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    const manual = result.categoryMetrics.find((m) => m.category === MANUAL_INCOME_CATEGORY);
    expect(manual).toEqual({
      category: MANUAL_INCOME_CATEGORY,
      quantity: 0,
      revenue: 500,
      profit: 500,
    });
    expect(result.previousPeriod.revenue).toBe(0);
  });

  it("convierte una transacción manual en moneda extranjera a Bs usando exchangeRate", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockImplementation(async (start) =>
      start === START_DATE
        ? [
            {
              id: "tx-2",
              accountId: "acc-1",
              type: "INCOME",
              amount: 30,
              runningBalance: 0,
              currency: "USD",
              exchangeRate: 10,
              referenceType: "MANUAL",
              description: "Ingreso extranjero",
              createdAt: START_DATE,
              affectsPnl: true,
            },
          ]
        : [],
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    const manual = result.categoryMetrics.find((m) => m.category === MANUAL_INCOME_CATEGORY);
    expect(manual?.revenue).toBe(300); // 30 USD * 10
  });

  it("ignora transacciones manuales de tipo EXPENSE (no son ingresos de ventas)", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockImplementation(async (start) =>
      start === START_DATE
        ? [
            {
              id: "tx-3",
              accountId: "acc-1",
              type: "EXPENSE",
              amount: 100,
              runningBalance: 0,
              currency: "BOB",
              referenceType: "MANUAL",
              description: "Gasto manual",
              createdAt: START_DATE,
              affectsPnl: true,
            },
          ]
        : [],
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    expect(
      result.categoryMetrics.find((m) => m.category === MANUAL_INCOME_CATEGORY),
    ).toBeUndefined();
  });

  it("refleja el ingreso manual del periodo anterior en previousPeriod.revenue y en deltas", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockImplementation(async (start) =>
      start === START_DATE
        ? []
        : [
            {
              id: "tx-4",
              accountId: "acc-1",
              type: "INCOME",
              amount: 200,
              runningBalance: 0,
              currency: "BOB",
              referenceType: "MANUAL",
              description: "Ingreso extra periodo previo",
              createdAt: "2025-12-01",
              affectsPnl: true,
            },
          ],
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    expect(result.previousPeriod.revenue).toBe(200);
    // current (0) vs previous (200) => -100% delta
    expect(result.deltas.revenue).toBe(-100);
  });
});
