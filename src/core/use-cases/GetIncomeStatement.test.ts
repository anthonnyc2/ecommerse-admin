import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetIncomeStatement } from "./GetIncomeStatement";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { SaleWithDetails } from "../domain/entities/Sale";

const START_DATE = "2026-01-01";
const END_DATE = "2026-01-31";

function buildSale(overrides: Partial<SaleWithDetails> = {}): SaleWithDetails {
  return {
    id: "sale-1",
    total: 100,
    discount: 0,
    shipping: 0,
    status: "COMPLETED",
    tags: [],
    paymentMethod: "CASH",
    paymentStatus: "PAID",
    amountPaid: 100,
    items: [
      {
        id: "item-1",
        saleId: "sale-1",
        variantId: "var-1",
        quantity: 1,
        price: 100,
        costPrice: 40,
      },
    ],
    ...overrides,
  };
}

describe("GetIncomeStatement Use Case", () => {
  let mockSaleRepo: ISaleRepository;
  let mockExpenseRepo: IExpenseRepository;
  let mockInventoryRepo: IInventoryRepository;
  let mockFinancialRepo: IFinancialRepository;
  let useCase: GetIncomeStatement;

  beforeEach(() => {
    mockSaleRepo = {
      getAllSales: vi.fn().mockResolvedValue([]),
    } as unknown as ISaleRepository;
    mockExpenseRepo = {
      findByDateRange: vi.fn().mockResolvedValue([]),
    } as unknown as IExpenseRepository;
    mockInventoryRepo = {
      getShrinkageValue: vi.fn().mockResolvedValue({ totalValue: 0, totalUnits: 0 }),
    } as unknown as IInventoryRepository;
    mockFinancialRepo = {
      getManualPnlTransactions: vi.fn().mockResolvedValue([]),
    } as unknown as IFinancialRepository;

    useCase = new GetIncomeStatement(
      mockSaleRepo,
      mockExpenseRepo,
      mockInventoryRepo,
      mockFinancialRepo,
    );
  });

  it("calcula la cascada básica con ventas, gastos y merma", async () => {
    vi.mocked(mockSaleRepo.getAllSales).mockImplementation(async ({ startDate } = {}) =>
      startDate === START_DATE
        ? [
            buildSale({
              discount: 10,
              items: [
                {
                  id: "item-1",
                  saleId: "sale-1",
                  variantId: "var-1",
                  quantity: 2,
                  price: 100,
                  costPrice: 40,
                },
              ],
            }),
          ]
        : [],
    );
    vi.mocked(mockExpenseRepo.findByDateRange).mockImplementation(async (start) =>
      start === START_DATE
        ? [
            {
              id: "exp-1",
              description: "Alquiler",
              amount: 50,
              category: "Alquiler / Servicios",
              date: new Date(START_DATE),
              createdAt: new Date(START_DATE),
              updatedAt: new Date(START_DATE),
            },
          ]
        : [],
    );
    vi.mocked(mockInventoryRepo.getShrinkageValue).mockImplementation(async (start) =>
      start === START_DATE ? { totalValue: 15, totalUnits: 1 } : { totalValue: 0, totalUnits: 0 },
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    expect(result.ingresosBrutos).toBe(200); // 2 * 100
    expect(result.descuentos).toBe(10);
    expect(result.ingresosNetos).toBe(190);
    expect(result.costoVentas).toBe(80); // 2 * 40
    expect(result.utilidadBruta).toBe(110); // 190 - 80
    expect(result.gastosOperativos).toBe(50);
    expect(result.gastosOperativosPorBucket["Gastos Administrativos"]).toBe(50);
    expect(result.merma).toBe(15);
    expect(result.utilidadNeta).toBe(45); // 110 - 50 - 15
  });

  it("excluye ventas canceladas de la cascada", async () => {
    vi.mocked(mockSaleRepo.getAllSales).mockImplementation(async ({ startDate } = {}) =>
      startDate === START_DATE ? [buildSale({ status: "CANCELLED" })] : [],
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    expect(result.ingresosBrutos).toBe(0);
    expect(result.salesCount).toBe(0);
  });

  it("suma una transacción manual INCOME (BOB) en otrosIngresos, no en ingresosBrutos", async () => {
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

    expect(result.otrosIngresos).toBe(500);
    expect(result.ingresosBrutos).toBe(0);
    expect(result.utilidadNeta).toBe(500);
  });

  it("convierte una transacción manual EXPENSE en USD a otrosEgresos, sin afectar gastosOperativosPorBucket", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockImplementation(async (start) =>
      start === START_DATE
        ? [
            {
              id: "tx-2",
              accountId: "acc-1",
              type: "EXPENSE",
              amount: 30,
              runningBalance: 0,
              currency: "USD",
              exchangeRate: 10,
              referenceType: "MANUAL",
              description: "Pago proveedor extranjero",
              createdAt: START_DATE,
              affectsPnl: true,
            },
          ]
        : [],
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    expect(result.otrosEgresos).toBe(300); // 30 USD * 10
    expect(result.gastosOperativos).toBe(0);
    const bucketSum = Object.values(result.gastosOperativosPorBucket).reduce((a, b) => a + b, 0);
    expect(bucketSum).toBe(0);
    expect(result.utilidadNeta).toBe(-300);
  });

  it("reconcilia gastosOperativosPorBucket con gastosOperativos", async () => {
    vi.mocked(mockExpenseRepo.findByDateRange).mockImplementation(async (start) =>
      start === START_DATE
        ? [
            {
              id: "exp-1",
              description: "Marketing",
              amount: 100,
              category: "Marketing & Publicidad",
              date: new Date(START_DATE),
              createdAt: new Date(START_DATE),
              updatedAt: new Date(START_DATE),
            },
            {
              id: "exp-2",
              description: "Impuestos",
              amount: 50,
              category: "Impuestos & Tasas",
              date: new Date(START_DATE),
              createdAt: new Date(START_DATE),
              updatedAt: new Date(START_DATE),
            },
          ]
        : [],
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    const bucketSum = Object.values(result.gastosOperativosPorBucket).reduce((a, b) => a + b, 0);
    expect(bucketSum).toBe(result.gastosOperativos);
    expect(result.gastosOperativosPorBucket["Gastos de Venta"]).toBe(100);
    expect(result.gastosOperativosPorBucket["Impuestos"]).toBe(50);
  });

  it("refleja el periodo anterior en previousPeriod y calcula deltas", async () => {
    vi.mocked(mockSaleRepo.getAllSales).mockImplementation(async ({ startDate } = {}) =>
      startDate === START_DATE ? [] : [buildSale({ discount: 0 })],
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    expect(result.ingresosBrutos).toBe(0);
    expect(result.previousPeriod.ingresosBrutos).toBe(100);
    expect(result.deltas.ingresosBrutos).toBe(-100);
  });
});
