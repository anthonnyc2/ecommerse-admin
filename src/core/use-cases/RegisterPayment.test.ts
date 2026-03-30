import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RegisterPayment, RegisterPaymentInput } from './RegisterPayment';
import { ISaleRepository } from '../domain/repositories/ISaleRepository';
import { IFinancialRepository } from '../domain/repositories/IFinancialRepository';
import { SaleWithDetails } from '../domain/entities/Sale';

describe('RegisterPayment Use Case', () => {
  let registerPayment: RegisterPayment;
  let mockSaleRepo: ISaleRepository;
  let mockFinancialRepo: IFinancialRepository;

  beforeEach(() => {
    mockSaleRepo = {
      getSaleById: vi.fn(),
      registerPayment: vi.fn(),
    } as unknown as ISaleRepository;

    mockFinancialRepo = {
      createTransaction: vi.fn(),
      getDefaultAccount: vi.fn(),
    } as unknown as IFinancialRepository;

    registerPayment = new RegisterPayment(mockSaleRepo, mockFinancialRepo);
  });

  it('debería registrar un pago correctamente cuando el monto es válido', async () => {
    const paymentData: RegisterPaymentInput = {
      saleId: 'sale_1',
      amount: 50,
      method: 'ByB',
      accountId: 'acc_1',
      currency: 'BOB'
    };

    const mockSale: SaleWithDetails = { 
      id: 'sale_1', 
      total: 100, 
      amountPaid: 20,
      tags: [],
      paymentMethod: 'ByB',
      paymentStatus: 'PARTIAL',
      items: []
    };
    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);
    vi.mocked(mockSaleRepo.registerPayment).mockResolvedValue(true);

    const result = await registerPayment.execute(paymentData);

    expect(result).toBe(true);
    expect(mockSaleRepo.registerPayment).toHaveBeenCalledWith(paymentData);
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: 'acc_1',
        type: 'INCOME',
        amount: 50,
        currency: 'BOB'
      })
    );
  });

  it('debería lanzar un error si el monto supera el saldo pendiente', async () => {
    const paymentData: RegisterPaymentInput = {
      saleId: 'sale_1',
      amount: 100,
      method: 'Efectivo',
      accountId: 'acc_1',
      currency: 'BOB'
    };

    const mockSale: SaleWithDetails = { 
      id: 'sale_1', 
      total: 100, 
      amountPaid: 20,
      tags: [],
      paymentMethod: 'Efectivo',
      paymentStatus: 'PARTIAL',
      items: []
    }; // Saldo pendiente: 80
    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);

    await expect(registerPayment.execute(paymentData)).rejects.toThrow(
      'El monto del abono (100) supera el saldo pendiente (80).'
    );
    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
  });
});
