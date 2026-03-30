import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UpdateExpense, UpdateExpenseInput } from './UpdateExpense';
import { IExpenseRepository } from '../domain/repositories/IExpenseRepository';
import { IFinancialRepository } from '../domain/repositories/IFinancialRepository';
import { Expense } from '../domain/entities/Expense';

describe('UpdateExpense Use Case', () => {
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

  it('debería actualizar un gasto y sincronizar con el módulo financiero', async () => {
    const id = 'expense_1';
    const updateInput: UpdateExpenseInput = {
      amount: 150,
      description: 'Bolsas Editadas',
      accountId: 'acc_1',
      currency: 'BOB'
    };

    const mockUpdatedExpense: Expense = {
      id: 'expense_1',
      description: 'Bolsas Editadas',
      amount: 150,
      category: 'Insumos',
      date: new Date(),
      note: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockExpenseRepository.update).mockResolvedValue(mockUpdatedExpense);

    const result = await updateExpense.execute(id, updateInput);

    expect(result).toEqual(mockUpdatedExpense);
    // Verificamos que se borró el registro financiero anterior
    expect(mockFinancialRepository.deleteTransactionByReference).toHaveBeenCalledWith('OPEX', id);
    // Verificamos que se creó el nuevo registro financiero actualizado
    expect(mockFinancialRepository.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: 'acc_1',
        amount: 150,
        description: `Gasto Operativo (Editado): Bolsas Editadas`
      })
    );
  });

  it('debería lanzar un error si el monto actualizado es inválido', async () => {
    const id = 'expense_1';
    const updateInput: UpdateExpenseInput = { amount: -10 };

    await expect(updateExpense.execute(id, updateInput)).rejects.toThrow(
      'El monto del gasto debe ser mayor a cero.'
    );
    expect(mockExpenseRepository.update).not.toHaveBeenCalled();
  });
});
