import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RegisterExpense } from './RegisterExpense';
import { IExpenseRepository } from '../domain/repositories/IExpenseRepository';
import { Expense } from '../domain/entities/Expense';

describe('RegisterExpense Use Case', () => {
  let registerExpense: RegisterExpense;
  let mockExpenseRepository: IExpenseRepository;

  beforeEach(() => {
    // Creamos un Mock del repositorio
    mockExpenseRepository = {
      create: vi.fn(),
      findAll: vi.fn(),
      findByDateRange: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      getTotalAmount: vi.fn(),
    } as unknown as IExpenseRepository;

    registerExpense = new RegisterExpense(mockExpenseRepository);
  });

  it('debería registrar un gasto correctamente cuando los datos son válidos', async () => {
    const expenseData = {
      description: 'Compra de bolsas',
      amount: 100,
      category: 'Insumos / Bolsas',
      date: new Date(),
      note: '50 unidades',
    };

    const mockSavedExpense: Expense = {
      id: '1',
      ...expenseData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Configuramos el mock para que devuelva el gasto guardado
    vi.mocked(mockExpenseRepository.create).mockResolvedValue(mockSavedExpense);

    const result = await registerExpense.execute(expenseData);

    expect(result).toEqual(mockSavedExpense);
    expect(mockExpenseRepository.create).toHaveBeenCalledWith(expenseData);
  });

  it('debería lanzar un error si el monto es cero o negativo', async () => {
    const expenseData = {
      description: 'Gasto inválido',
      amount: 0,
      category: 'Otros',
      date: new Date(),
      note: null,
    };

    await expect(registerExpense.execute(expenseData)).rejects.toThrow(
      'El monto del gasto debe ser mayor a cero.'
    );
    expect(mockExpenseRepository.create).not.toHaveBeenCalled();
  });

  it('debería lanzar un error si la descripción está vacía', async () => {
    const expenseData = {
      description: '',
      amount: 50,
      category: 'Otros',
      date: new Date(),
      note: null,
    };

    await expect(registerExpense.execute(expenseData)).rejects.toThrow(
      'La descripción del gasto es obligatoria.'
    );
    expect(mockExpenseRepository.create).not.toHaveBeenCalled();
  });
});
