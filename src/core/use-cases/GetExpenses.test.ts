import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetExpenses } from "./GetExpenses";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { Expense } from "../domain/entities/Expense";

describe("GetExpenses Use Case", () => {
  let getExpenses: GetExpenses;
  let mockExpenseRepository: IExpenseRepository;

  const START_DATE_STR = "2024-03-01";

  const mockExpenses: Expense[] = [
    {
      id: "1",
      description: "Gasto 1",
      amount: 100,
      category: "Otros",
      date: new Date(START_DATE_STR),
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  beforeEach(() => {
    mockExpenseRepository = {
      create: vi.fn(),
      findAll: vi.fn(),
      findByDateRange: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      getTotalAmount: vi.fn(),
      getPaginatedExpenses: vi.fn(),
    } as unknown as IExpenseRepository;

    getExpenses = new GetExpenses(mockExpenseRepository);
  });

  it("debería devolver todos los gastos si no se proporcionan filtros", async () => {
    vi.mocked(mockExpenseRepository.findAll).mockResolvedValue(mockExpenses);

    const result = await getExpenses.execute();

    expect(result).toEqual(mockExpenses);
    expect(mockExpenseRepository.findAll).toHaveBeenCalled();
  });

  it("debería llamar a findByDateRange si se proporcionan fechas correctas", async () => {
    const start = new Date(START_DATE_STR);
    const end = new Date("2024-03-31");
    vi.mocked(mockExpenseRepository.findByDateRange).mockResolvedValue(mockExpenses);

    await getExpenses.execute(start, end);

    expect(mockExpenseRepository.findByDateRange).toHaveBeenCalledWith(start, end);
  });

  it("debería lanzar un error si la fecha de inicio es mayor a la de fin", async () => {
    const start = new Date("2024-03-31");
    const end = new Date(START_DATE_STR);

    await expect(getExpenses.execute(start, end)).rejects.toThrow(
      "La fecha de inicio no puede ser posterior a la fecha de fin.",
    );

    // Verificamos que NI SIQUIERA se llamó al repositorio
    expect(mockExpenseRepository.findByDateRange).not.toHaveBeenCalled();
    expect(mockExpenseRepository.findAll).not.toHaveBeenCalled();
  });

  it("debería manejar una lista vacía de resultados", async () => {
    vi.mocked(mockExpenseRepository.findAll).mockResolvedValue([]);

    const result = await getExpenses.execute();

    expect(result).toEqual([]);
    expect(result.length).toBe(0);
  });
});
