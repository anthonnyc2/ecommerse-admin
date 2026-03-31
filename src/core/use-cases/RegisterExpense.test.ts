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
      findAll: vi.fn(),
      findByDateRange: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      getTotalAmount: vi.fn(),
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
    // Verificamos que se creó el registro del gasto
    expect(mockExpenseRepository.create).toHaveBeenCalled();
    // Verificamos que se registró la transacción financiera (egreso)
    expect(mockFinancialRepository.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "acc_1",
        type: "EXPENSE",
        amount: 100,
      }),
    );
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

  it("debería lanzar un error si el monto es negativo", async () => {
    const expenseData: RegisterExpenseInput = {
      description: "Gasto inválido",
      amount: -50,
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

  it("debería lanzar un error si la descripción contiene solo espacios en blanco", async () => {
    const expenseData: RegisterExpenseInput = {
      description: "   ",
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

  it("debería lanzar un error si el módulo financiero falla, aunque el gasto ya fue guardado", async () => {
    // Este test documenta un comportamiento importante:
    // si createTransaction falla, el gasto quedó guardado en BD
    // pero sin su transacción financiera correspondiente.
    const expenseData: RegisterExpenseInput = {
      description: "Compra de bolsas",
      amount: 100,
      category: "Insumos / Bolsas",
      date: new Date(),
      note: null,
      accountId: "acc_1",
      currency: "BOB",
    };

    const mockSavedExpense: Expense = {
      id: "1",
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
      new Error("Error de conexión financiera"),
    );

    // El use case propaga el error del módulo financiero
    await expect(registerExpense.execute(expenseData)).rejects.toThrow(
      "Error de conexión financiera",
    );

    // El gasto SÍ fue guardado en la tabla de gastos antes de fallar
    expect(mockExpenseRepository.create).toHaveBeenCalledTimes(1);
    // Pero la transacción financiera falló
    expect(mockFinancialRepository.createTransaction).toHaveBeenCalledTimes(1);
  });
});
