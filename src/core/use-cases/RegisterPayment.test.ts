import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RegisterPayment } from './RegisterPayment';
import { ISaleRepository } from '../domain/repositories/ISaleRepository';
import { SaleWithDetails } from '../domain/entities/Sale';

describe('RegisterPayment Use Case', () => {
  let registerPayment: RegisterPayment;
  let mockSaleRepo: ISaleRepository;

  beforeEach(() => {
    mockSaleRepo = {
      getSaleById: vi.fn(),
      registerPayment: vi.fn(),
    } as unknown as ISaleRepository;

    registerPayment = new RegisterPayment(mockSaleRepo);
  });

  it('debería registrar un abono correctamente si el monto es válido y no supera la deuda', async () => {
    const paymentData = {
      saleId: 'sale_1',
      amount: 50,
      method: 'Efectivo',
    };

    const mockSale: SaleWithDetails = {
      id: 'sale_1',
      total: 100,
      amountPaid: 20,
      items: [],
      tags: [],
      paymentMethod: 'Efectivo',
      paymentStatus: 'PARTIAL',
    } as unknown as SaleWithDetails;

    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);
    vi.mocked(mockSaleRepo.registerPayment).mockResolvedValue(true);

    const result = await registerPayment.execute(paymentData);

    expect(result).toBe(true);
    expect(mockSaleRepo.registerPayment).toHaveBeenCalledWith(paymentData);
  });

  it('debería lanzar un error si el monto es cero o negativo', async () => {
    const paymentData = {
      saleId: 'sale_1',
      amount: 0,
      method: 'Efectivo',
    };

    await expect(registerPayment.execute(paymentData)).rejects.toThrow(
      'El monto del abono debe ser mayor a cero.'
    );
    expect(mockSaleRepo.registerPayment).not.toHaveBeenCalled();
  });

  it('debería lanzar un error si el monto supera el saldo pendiente', async () => {
    const paymentData = {
      saleId: 'sale_1',
      amount: 90, // Deuda es 100 - 20 = 80
      method: 'Efectivo',
    };

    const mockSale: SaleWithDetails = {
      id: 'sale_1',
      total: 100,
      amountPaid: 20,
    } as unknown as SaleWithDetails;

    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);

    await expect(registerPayment.execute(paymentData)).rejects.toThrow(
      'El monto del abono (90) supera el saldo pendiente (80).'
    );
    expect(mockSaleRepo.registerPayment).not.toHaveBeenCalled();
  });

  it('debería lanzar un error si la venta no existe', async () => {
    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(null);

    await expect(registerPayment.execute({ saleId: 'none', amount: 10, method: 'x' }))
      .rejects.toThrow('La venta especificada no existe.');
  });
});
