import { describe, it, expect, vi, beforeEach } from "vitest";
import { RegisterExpense, RegisterExpenseInput } from "./RegisterExpense";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { Expense } from "../domain/entities/Expense";

describe("RegisterExpense Use Case", () => {
  let registerExpense: RegisterExpense;
  let mockExpenseRepository: IExpenseRepository;
  let mockFinancialRepository: IFinancialRepository;

  beforeEach(() => {
    // Creamos un Mock del repositorio de gastos
    mockExpenseRepository = {
      create: vi.fn(),
      getById: vi.fn(),
      findAll: vi.fn(),
      findByDateRange: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      getTotalAmount: vi.fn(),
      getPaginatedExpenses: vi.fn(),
    } as unknown as IExpenseRepository;

    // Creamos un Mock del repositorio financiero
    mockFinancialRepository = {
      createTransaction: vi.fn(),
    } as unknown as IFinancialRepository;

    registerExpense = new RegisterExpense(mockExpenseRepository, mockFinancialRepository);
  });

  it("debería registrar un gasto correctamente cuando los datos son válidos", async () => {
    const expenseData: RegisterExpenseInput = {
      description: "Compra de bolsas",
      amount: 100,
      category: "Insumos / Bolsas",
      date: new Date(),
      note: "50 unidades",
      accountId: "acc_1",
      currency: "BOB",
    };

    const mockSavedExpense: Expense = {
      id: "1",
      description: expenseData.description,
      amount: expenseData.amount,
      category: expenseData.category,
      date: expenseData.date,
      note: expenseData.note || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockExpenseRepository.create).mockResolvedValue(mockSavedExpense);

    const result = await registerExpense.execute(expenseData);

    expect(result).toEqual(mockSavedExpense);
    expect(mockExpenseRepository.create).toHaveBeenCalled();
    expect(mockFinancialRepository.createTransaction).toHaveBeenCalled();
  });

  it("debería lanzar un error si el monto es cero o negativo", async () => {
    const expenseData: RegisterExpenseInput = {
      description: "Gasto inválido",
      amount: 0,
      category: "Otros",
      date: new Date(),
      note: null,
      accountId: "acc_1",
      currency: "BOB",
    };

    await expect(registerExpense.execute(expenseData)).rejects.toThrow(
      "El monto del gasto debe ser mayor a cero.",
    );
    expect(mockExpenseRepository.create).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si la descripción está vacía", async () => {
    const expenseData: RegisterExpenseInput = {
      description: "",
      amount: 50,
      category: "Otros",
      date: new Date(),
      note: null,
      accountId: "acc_1",
      currency: "BOB",
    };

    await expect(registerExpense.execute(expenseData)).rejects.toThrow(
      "La descripción del gasto es obligatoria.",
    );
    expect(mockExpenseRepository.create).not.toHaveBeenCalled();
  });

  it("debería realizar un rollback (borrar el gasto) si el módulo financiero falla", async () => {
    // Escenario: El gasto se guarda en la tabla 'expenses' pero falla la validación financiera
    const expenseData: RegisterExpenseInput = {
      description: "Gasto con error financiero",
      amount: 100,
      category: "Test",
      date: new Date(),
      note: null,
      accountId: "acc_1",
      currency: "BOB",
    };

    const mockSavedExpense: Expense = {
      id: "expense_id_123",
      description: expenseData.description,
      amount: expenseData.amount,
      category: expenseData.category,
      date: expenseData.date,
      note: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockExpenseRepository.create).mockResolvedValue(mockSavedExpense);
    vi.mocked(mockFinancialRepository.createTransaction).mockRejectedValue(
      new Error("Fondos insuficientes"),
    );

    // El use case debe propagar el error
    await expect(registerExpense.execute(expenseData)).rejects.toThrow("Fondos insuficientes");

    // VERIFICACIÓN CLAVE: Se llamó al delete para limpiar el gasto huérfano
    expect(mockExpenseRepository.create).toHaveBeenCalledTimes(1);
    expect(mockExpenseRepository.delete).toHaveBeenCalledWith("expense_id_123");
  });

  it("debería convertir a BOB usando la tasa de cambio cuando la cuenta es extranjera", async () => {
    const expenseData: RegisterExpenseInput = {
      description: "Suscripción Figma",
      amount: 15, // USD
      category: "Software & Suscripciones",
      date: new Date(),
      note: null,
      accountId: "acc_usd",
      currency: "USD",
      exchangeRate: 6.96,
    };

    const mockSavedExpense: Expense = {
      id: "2",
      description: expenseData.description,
      amount: 15 * 6.96,
      category: expenseData.category,
      date: expenseData.date,
      note: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockExpenseRepository.create).mockResolvedValue(mockSavedExpense);

    const result = await registerExpense.execute(expenseData);

    expect(result.amount).toBeCloseTo(15 * 6.96);
    expect(mockExpenseRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: expect.closeTo(15 * 6.96) }),
    );
    expect(mockFinancialRepository.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 15, currency: "USD", exchangeRate: 6.96 }),
    );
  });

  it("debería lanzar un error si la cuenta es extranjera y no se envía tasa de cambio", async () => {
    const expenseData: RegisterExpenseInput = {
      description: "Sin tasa",
      amount: 15,
      category: "Otros",
      date: new Date(),
      note: null,
      accountId: "acc_usd",
      currency: "USD",
    };

    await expect(registerExpense.execute(expenseData)).rejects.toThrow(
      "La tasa de cambio es obligatoria para gastos en moneda extranjera.",
    );
    expect(mockExpenseRepository.create).not.toHaveBeenCalled();
  });

  it("no debería requerir tasa de cambio cuando la cuenta es BOB", async () => {
    const expenseData: RegisterExpenseInput = {
      description: "Gasto BOB normal",
      amount: 100,
      category: "Otros",
      date: new Date(),
      note: null,
      accountId: "acc_bob",
      currency: "BOB",
    };

    const mockSavedExpense: Expense = {
      id: "3",
      description: expenseData.description,
      amount: 100,
      category: expenseData.category,
      date: expenseData.date,
      note: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockExpenseRepository.create).mockResolvedValue(mockSavedExpense);

    const result = await registerExpense.execute(expenseData);

    expect(result.amount).toBe(100);
    expect(mockFinancialRepository.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 100, currency: "BOB", exchangeRate: undefined }),
    );
  });
});
