import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetExpenseStats } from "./GetExpenseStats";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";

const START_DATE = "2026-01-01";
const END_DATE = "2026-01-31";

describe("GetExpenseStats Use Case — Merma de Inventario", () => {
  let mockExpenseRepo: IExpenseRepository;
  let mockSaleRepo: ISaleRepository;
  let mockInventoryRepo: IInventoryRepository;
  let useCase: GetExpenseStats;

  beforeEach(() => {
    mockExpenseRepo = {
      findByDateRange: vi.fn().mockResolvedValue([]),
    } as unknown as IExpenseRepository;
    mockSaleRepo = {
      getSalesMetricsByCategory: vi.fn().mockResolvedValue([]),
      getAllSales: vi.fn().mockResolvedValue([]),
    } as unknown as ISaleRepository;
    mockInventoryRepo = {
      getShrinkageValue: vi.fn().mockResolvedValue({ totalValue: 0, totalUnits: 0 }),
    } as unknown as IInventoryRepository;

    useCase = new GetExpenseStats(mockExpenseRepo, mockSaleRepo, mockInventoryRepo);
  });

  it("no agrega una línea de merma virtual cuando no hay merma en el periodo", async () => {
    const result = await useCase.execute(START_DATE, END_DATE);

    expect(result.expenses.find((e) => e.id === "virtual-shrinkage")).toBeUndefined();
  });

  it("agrega una línea de merma virtual en la categoría 'Merma de Inventario' cuando hay merma", async () => {
    vi.mocked(mockInventoryRepo.getShrinkageValue).mockImplementation(async (start) =>
      start === START_DATE ? { totalValue: 300, totalUnits: 2 } : { totalValue: 0, totalUnits: 0 },
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    const virtual = result.expenses.find((e) => e.id === "virtual-shrinkage");
    expect(virtual).toBeDefined();
    expect(virtual?.category).toBe("Merma de Inventario");
    expect(virtual?.amount).toBe(300);
    expect(result.totalAmount).toBe(300);
  });

  it("incluye la merma del periodo anterior en previousPeriod.totalAmount y en los deltas", async () => {
    vi.mocked(mockInventoryRepo.getShrinkageValue).mockImplementation(async (start) =>
      start === START_DATE ? { totalValue: 0, totalUnits: 0 } : { totalValue: 100, totalUnits: 1 },
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    expect(result.previousPeriod.totalAmount).toBe(100);
    // current (0) vs previous (100) => -100% delta
    expect(result.deltas.totalAmount).toBe(-100);
  });

  it("suma la merma junto con gastos reales y descuentos en el mismo totalAmount", async () => {
    vi.mocked(mockExpenseRepo.findByDateRange).mockImplementation(async (start) =>
      start === START_DATE
        ? [
            {
              id: "exp-1",
              description: "Alquiler",
              amount: 500,
              category: "Alquiler / Servicios",
              date: new Date(START_DATE),
              createdAt: new Date(START_DATE),
              updatedAt: new Date(START_DATE),
            },
          ]
        : [],
    );
    vi.mocked(mockInventoryRepo.getShrinkageValue).mockImplementation(async (start) =>
      start === START_DATE ? { totalValue: 300, totalUnits: 2 } : { totalValue: 0, totalUnits: 0 },
    );

    const result = await useCase.execute(START_DATE, END_DATE);

    expect(result.totalAmount).toBe(800); // 500 gasto real + 300 merma virtual
  });
});
