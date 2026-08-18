import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdateExpense, UpdateExpenseInput } from "./UpdateExpense";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { Expense } from "../domain/entities/Expense";

describe("UpdateExpense Use Case", () => {
  let updateExpense: UpdateExpense;
  let mockExpenseRepository: IExpenseRepository;
  let mockFinancialRepository: IFinancialRepository;

  const mockUpdatedExpense: Expense = {
    id: "expense_1",
    description: "Bolsas Editadas",
    amount: 150,
    category: "Insumos",
    date: new Date(),
    note: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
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

    mockFinancialRepository = {
      upsertExpenseTransaction: vi.fn(),
    } as unknown as IFinancialRepository;

    updateExpense = new UpdateExpense(mockExpenseRepository, mockFinancialRepository);
  });

  it("debería actualizar el gasto y sincronizar el libro mayor atómicamente", async () => {
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = {
      amount: 150,
      description: "Bolsas Editadas",
      accountId: "acc_1",
      currency: "BOB",
    };

    vi.mocked(mockExpenseRepository.getById).mockResolvedValue(mockUpdatedExpense);
    vi.mocked(mockExpenseRepository.update).mockResolvedValue(mockUpdatedExpense);

    const result = await updateExpense.execute(id, updateInput);

    expect(result).toEqual(mockUpdatedExpense);
    expect(mockFinancialRepository.upsertExpenseTransaction).toHaveBeenCalledWith({
      expenseId: "expense_1",
      accountId: "acc_1",
      amount: 150,
      currency: "BOB",
      description: "Gasto Operativo (Editado): Bolsas Editadas",
      date: mockUpdatedExpense.date.toISOString(),
    });
  });

  it("debería lanzar error si el gasto no existe", async () => {
    vi.mocked(mockExpenseRepository.getById).mockResolvedValue(null);
    await expect(updateExpense.execute("invalid", {})).rejects.toThrow("Gasto no encontrado");
  });

  it("debería omitir la sincronización financiera si no se proporciona accountId", async () => {
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = {
      description: "Solo cambio descripción",
    };

    vi.mocked(mockExpenseRepository.getById).mockResolvedValue(mockUpdatedExpense);
    vi.mocked(mockExpenseRepository.update).mockResolvedValue(mockUpdatedExpense);

    await updateExpense.execute(id, updateInput);

    expect(mockFinancialRepository.upsertExpenseTransaction).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si el monto actualizado es inválido", async () => {
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = { amount: -10 };

    await expect(updateExpense.execute(id, updateInput)).rejects.toThrow(
      "El monto del gasto debe ser mayor a cero.",
    );
    expect(mockExpenseRepository.update).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si la descripción actualizada está vacía", async () => {
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = { description: "   " };

    await expect(updateExpense.execute(id, updateInput)).rejects.toThrow(
      "La descripción del gasto es obligatoria.",
    );
    expect(mockExpenseRepository.update).not.toHaveBeenCalled();
  });

  it("debería convertir a BOB y enviar el monto nativo + tasa al libro mayor", async () => {
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = {
      amount: 20, // USD
      description: "Suscripción editada",
      accountId: "acc_usd",
      currency: "USD",
      exchangeRate: 6.96,
    };

    const mockConvertedExpense: Expense = {
      ...mockUpdatedExpense,
      amount: 20 * 6.96,
      description: "Suscripción editada",
    };
    vi.mocked(mockExpenseRepository.getById).mockResolvedValue(mockUpdatedExpense);
    vi.mocked(mockExpenseRepository.update).mockResolvedValue(mockConvertedExpense);

    const result = await updateExpense.execute(id, updateInput);

    expect(result.amount).toBeCloseTo(20 * 6.96);
    expect(mockExpenseRepository.update).toHaveBeenCalledWith(
      id,
      expect.objectContaining({ amount: 20 * 6.96 }),
    );
    expect(mockFinancialRepository.upsertExpenseTransaction).toHaveBeenCalledWith({
      expenseId: "expense_1",
      accountId: "acc_usd",
      amount: 20,
      currency: "USD",
      exchangeRate: 6.96,
      description: "Gasto Operativo (Editado): Suscripción editada",
      date: mockConvertedExpense.date.toISOString(),
    });
  });

  it("debería lanzar un error si la cuenta es extranjera y no se envía tasa de cambio", async () => {
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = {
      amount: 20,
      accountId: "acc_usd",
      currency: "USD",
    };

    vi.mocked(mockExpenseRepository.getById).mockResolvedValue(mockUpdatedExpense);

    await expect(updateExpense.execute(id, updateInput)).rejects.toThrow(
      "La tasa de cambio es obligatoria para gastos en moneda extranjera.",
    );
    expect(mockExpenseRepository.update).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si se envía accountId sin amount", async () => {
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = {
      accountId: "acc_bob",
      currency: "BOB",
    };

    await expect(updateExpense.execute(id, updateInput)).rejects.toThrow(
      "El monto es obligatorio al sincronizar la cuenta de un gasto.",
    );
    expect(mockExpenseRepository.update).not.toHaveBeenCalled();
  });
});
