import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UpdateExpense } from './UpdateExpense';
import { IExpenseRepository } from '../domain/repositories/IExpenseRepository';
import { Expense } from '../domain/entities/Expense';

describe('UpdateExpense Use Case', () => {
  let updateExpense: UpdateExpense;
  let mockExpenseRepository: IExpenseRepository;

  beforeEach(() => {
    mockExpenseRepository = {
      update: vi.fn(),
    } as unknown as IExpenseRepository;

    updateExpense = new UpdateExpense(mockExpenseRepository);
  });

  it('debería actualizar un gasto correctamente con datos válidos', async () => {
    const id = 'exp_1';
    const updateData = { description: 'Nueva descripción', amount: 150 };
    const mockUpdatedExpense: Expense = {
      id,
      description: 'Nueva descripción',
      amount: 150,
      category: 'Otros',
      date: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(mockExpenseRepository.update).mockResolvedValue(mockUpdatedExpense);

    const result = await updateExpense.execute(id, updateData);

    expect(result).toEqual(mockUpdatedExpense);
    expect(mockExpenseRepository.update).toHaveBeenCalledWith(id, updateData);
  });

  it('debería lanzar un error si el monto actualizado es cero o negativo', async () => {
    const id = 'exp_1';
    const updateData = { amount: -10 };

    await expect(updateExpense.execute(id, updateData)).rejects.toThrow(
      'El monto del gasto debe ser mayor a cero.'
    );
    expect(mockExpenseRepository.update).not.toHaveBeenCalled();
  });

  it('debería lanzar un error si la descripción actualizada está vacía', async () => {
    const id = 'exp_1';
    const updateData = { description: '   ' };

    await expect(updateExpense.execute(id, updateData)).rejects.toThrow(
      'La descripción del gasto es obligatoria.'
    );
  });
});
