import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdateExpense, UpdateExpenseInput } from "./UpdateExpense";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { Expense } from "../domain/entities/Expense";

describe("UpdateExpense Use Case", () => {
  let updateExpense: UpdateExpense;
  let mockExpenseRepository: IExpenseRepository;
  let mockFinancialRepository: IFinancialRepository;

  beforeEach(() => {
    mockExpenseRepository = {
      update: vi.fn(),
    } as unknown as IExpenseRepository;

    mockFinancialRepository = {
      createTransaction: vi.fn(),
      deleteTransactionByReference: vi.fn(),
    } as unknown as IFinancialRepository;

    updateExpense = new UpdateExpense(mockExpenseRepository, mockFinancialRepository);
  });

  it("debería actualizar un gasto y sincronizar con el módulo financiero", async () => {
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = {
      amount: 150,
      description: "Bolsas Editadas",
      accountId: "acc_1",
      currency: "BOB",
    };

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

    vi.mocked(mockExpenseRepository.update).mockResolvedValue(mockUpdatedExpense);

    const result = await updateExpense.execute(id, updateInput);

    expect(result).toEqual(mockUpdatedExpense);
    // Verificamos que se borró el registro financiero anterior
    expect(mockFinancialRepository.deleteTransactionByReference).toHaveBeenCalledWith("OPEX", id);
    // Verificamos que se creó el nuevo registro financiero actualizado
    expect(mockFinancialRepository.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "acc_1",
        amount: 150,
        description: `Gasto Operativo (Editado): Bolsas Editadas`,
      }),
    );
  });

  it("debería lanzar un error si el monto actualizado es inválido", async () => {
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = { amount: -10 };

    await expect(updateExpense.execute(id, updateInput)).rejects.toThrow(
      "El monto del gasto debe ser mayor a cero.",
    );
    expect(mockExpenseRepository.update).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si la descripción actualizada contiene solo espacios en blanco", async () => {
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = { description: "   " };

    await expect(updateExpense.execute(id, updateInput)).rejects.toThrow(
      "La descripción del gasto es obligatoria.",
    );
    expect(mockExpenseRepository.update).not.toHaveBeenCalled();
  });

  it("no debería sincronizar el módulo financiero si solo se actualiza la nota", async () => {
    // Caso: se edita únicamente el campo `note`, que no es un campo financiero.
    // La condición del use case solo sincroniza si cambian: amount, description, accountId o currency.
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = { note: "Nota actualizada" };

    const mockUpdatedExpense: Expense = {
      id: "expense_1",
      description: "Compra de bolsas",
      amount: 100,
      category: "Insumos",
      date: new Date(),
      note: "Nota actualizada",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockExpenseRepository.update).mockResolvedValue(mockUpdatedExpense);

    const result = await updateExpense.execute(id, updateInput);

    expect(result).toEqual(mockUpdatedExpense);
    expect(mockExpenseRepository.update).toHaveBeenCalledTimes(1);
    // La sincronización financiera NO debe ejecutarse
    expect(mockFinancialRepository.deleteTransactionByReference).not.toHaveBeenCalled();
    expect(mockFinancialRepository.createTransaction).not.toHaveBeenCalled();
  });

  it("debería propagar el error si falla al borrar la transacción financiera anterior", async () => {
    // Si deleteTransactionByReference falla, createTransaction tampoco se ejecuta.
    const id = "expense_1";
    const updateInput: UpdateExpenseInput = {
      amount: 200,
      accountId: "acc_1",
      currency: "BOB",
    };

    const mockUpdatedExpense: Expense = {
      id: "expense_1",
      description: "Compra de bolsas",
      amount: 200,
      category: "Insumos",
      date: new Date(),
      note: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockExpenseRepository.update).mockResolvedValue(mockUpdatedExpense);
    vi.mocked(mockFinancialRepository.deleteTransactionByReference).mockRejectedValue(
      new Error("Error al borrar transacción"),
    );

    await expect(updateExpense.execute(id, updateInput)).rejects.toThrow(
      "Error al borrar transacción",
    );

    // El gasto en BD sí fue actualizado
    expect(mockExpenseRepository.update).toHaveBeenCalledTimes(1);
    // deleteTransactionByReference se intentó
    expect(mockFinancialRepository.deleteTransactionByReference).toHaveBeenCalledTimes(1);
    // Pero createTransaction nunca llegó a ejecutarse
    expect(mockFinancialRepository.createTransaction).not.toHaveBeenCalled();
  });
});
