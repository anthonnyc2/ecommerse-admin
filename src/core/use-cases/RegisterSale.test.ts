import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RegisterSale, RegisterSaleInput } from './RegisterSale';
import { ISaleRepository } from '../domain/repositories/ISaleRepository';
import { IInventoryRepository } from '../domain/repositories/IInventoryRepository';
import { IFinancialRepository } from '../domain/repositories/IFinancialRepository';
import { SaleWithDetails } from '../domain/entities/Sale';

describe('RegisterSale Use Case', () => {
  let registerSale: RegisterSale;
  let mockSaleRepo: ISaleRepository;
  let mockInventoryRepo: IInventoryRepository;
  let mockFinancialRepo: IFinancialRepository;

  beforeEach(() => {
    mockSaleRepo = {
      createSale: vi.fn(),
      getAllSales: vi.fn(),
      getAllCustomers: vi.fn(),
      createCustomer: vi.fn(),
    } as unknown as ISaleRepository;

    mockInventoryRepo = {
      getStockByVariant: vi.fn(),
    } as unknown as IInventoryRepository;

    mockFinancialRepo = {
      createTransaction: vi.fn(),
      getDefaultAccount: vi.fn(),
    } as unknown as IFinancialRepository;

    registerSale = new RegisterSale(mockSaleRepo, mockInventoryRepo, mockFinancialRepo);
  });

  it('debería lanzar un error si no hay items en la venta', async () => {
    const saleData: RegisterSaleInput = { 
      total: 100, 
      tags: [], 
      paymentMethod: 'Efectivo', 
      paymentStatus: 'PAID', 
      amountPaid: 100,
      accountId: 'acc_1',
      currency: 'BOB'
    };
    await expect(registerSale.execute(saleData, [])).rejects.toThrow('A sale must contain at least one item');
  });

  it('debería lanzar un error si el descuento es mayor al subtotal', async () => {
    const saleData: RegisterSaleInput = { 
      total: 50, 
      discount: 200, 
      tags: [], 
      paymentMethod: 'Efectivo', 
      paymentStatus: 'PAID', 
      amountPaid: 50,
      accountId: 'acc_1',
      currency: 'BOB'
    };
    const items = [{ variantId: 'v1', quantity: 1, price: 100 }];
    
    await expect(registerSale.execute(saleData, items)).rejects.toThrow('El descuento no puede ser mayor al subtotal de los artículos');
  });

  it('debería lanzar un error si el stock es insuficiente', async () => {
    const saleData: RegisterSaleInput = { 
      total: 100, 
      tags: [], 
      paymentMethod: 'Efectivo', 
      paymentStatus: 'PAID', 
      amountPaid: 100,
      accountId: 'acc_1',
      currency: 'BOB'
    };
    const items = [{ variantId: 'v1', quantity: 10, price: 10 }];

    // Mockeamos el inventario para que diga que solo hay 5 unidades
    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({ variantId: 'v1', stock: 5 });

    await expect(registerSale.execute(saleData, items)).rejects.toThrow('Stock insuficiente para el artículo. Solicitado: 10, Disponible: 5');
    expect(mockSaleRepo.createSale).not.toHaveBeenCalled();
  });

  it('debería registrar la venta y crear un pago inicial si no se proporcionan pagos explícitos', async () => {
    const saleData: RegisterSaleInput = { 
      total: 100, 
      paymentMethod: 'ByB', 
      paymentStatus: 'PAID', 
      amountPaid: 100,
      tags: [],
      accountId: 'acc_1',
      currency: 'BOB'
    };
    const items = [{ variantId: 'v1', quantity: 1, price: 100 }];

    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({ variantId: 'v1', stock: 20 });
    
    const mockSaleResponse: SaleWithDetails = {
      id: 'sale_1',
      ...saleData,
      items: [],
      createdAt: new Date().toISOString()
    };
    
    vi.mocked(mockSaleRepo.createSale).mockResolvedValue(mockSaleResponse);

    const result = await registerSale.execute(saleData, items);

    expect(result).toEqual(mockSaleResponse);
    // Verificamos que se creó un pago inicial automáticamente
    expect(mockSaleRepo.createSale).toHaveBeenCalledWith(
      expect.objectContaining(saleData),
      expect.any(Array),
      [{ method: 'ByB', amount: 100, note: 'Pago completo', accountId: 'acc_1', currency: 'BOB' }]
    );
  });
});
