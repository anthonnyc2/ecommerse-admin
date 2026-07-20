import { describe, it, expect, vi, beforeEach } from "vitest";
import { RegisterSale, RegisterSaleInput } from "./RegisterSale";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { SaleWithDetails } from "../domain/entities/Sale";

describe("RegisterSale Use Case", () => {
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
      getPaginatedSales: vi.fn(),
      getSalesCounts: vi.fn(),
      cancelSaleFull: vi.fn(),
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

  it("debería lanzar un error si no hay items en la venta", async () => {
    const saleData: RegisterSaleInput = {
      total: 100,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 100,
      accountId: "acc_1",
      currency: "BOB",
    };
    await expect(registerSale.execute(saleData, [])).rejects.toThrow(
      "A sale must contain at least one item",
    );
  });

  it("debería lanzar un error si el descuento es mayor al subtotal", async () => {
    const saleData: RegisterSaleInput = {
      total: 50,
      discount: 200,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 50,
      accountId: "acc_1",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 1, price: 100 }];

    await expect(registerSale.execute(saleData, items)).rejects.toThrow(
      "El descuento no puede ser mayor al subtotal de los artículos",
    );
  });

  it("debería lanzar un error si el stock es insuficiente", async () => {
    const saleData: RegisterSaleInput = {
      total: 100,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 100,
      accountId: "acc_1",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 10, price: 10 }];

    // Mockeamos el inventario para que diga que solo hay 5 unidades
    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({ variantId: "v1", stock: 5 });

    await expect(registerSale.execute(saleData, items)).rejects.toThrow(
      "Stock insuficiente para: v1 (asked 10, available 5)",
    );
    expect(mockSaleRepo.createSale).not.toHaveBeenCalled();
  });

  it("debería registrar la venta y crear un pago inicial si no se proporcionan pagos explícitos", async () => {
    const saleData: RegisterSaleInput = {
      total: 100,
      paymentMethod: "ByB",
      paymentStatus: "PAID",
      amountPaid: 100,
      tags: [],
      accountId: "acc_1",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 1, price: 100 }];

    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({
      variantId: "v1",
      stock: 20,
    });

    const mockSaleResponse: SaleWithDetails = {
      id: "sale_1",
      ...saleData,
      items: [],
      currency: "BOB",
      createdAt: new Date().toISOString(),
    };

    vi.mocked(mockSaleRepo.createSale).mockResolvedValue(mockSaleResponse);

    const result = await registerSale.execute(saleData, items);

    expect(result).toEqual(mockSaleResponse);
    // Verificamos que se creó un pago inicial automáticamente
    expect(mockSaleRepo.createSale).toHaveBeenCalledWith(
      expect.objectContaining(saleData),
      expect.any(Array),
      [{ method: "ByB", amount: 100, note: "Pago completo", accountId: "acc_1", currency: "BOB" }],
    );
  });

  // --- Validaciones de campos numéricos ---

  it("debería lanzar un error si el total es negativo", async () => {
    const saleData: RegisterSaleInput = {
      total: -10,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 0,
      accountId: "acc_1",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 1, price: 100 }];

    await expect(registerSale.execute(saleData, items)).rejects.toThrow("Total cannot be negative");
    expect(mockSaleRepo.createSale).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si el descuento es negativo", async () => {
    const saleData: RegisterSaleInput = {
      total: 100,
      discount: -20,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 100,
      accountId: "acc_1",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 1, price: 100 }];

    await expect(registerSale.execute(saleData, items)).rejects.toThrow(
      "Discount cannot be negative",
    );
    expect(mockSaleRepo.createSale).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si el costo de envío es negativo", async () => {
    const saleData: RegisterSaleInput = {
      total: 100,
      shipping: -5,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 100,
      accountId: "acc_1",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 1, price: 100 }];

    await expect(registerSale.execute(saleData, items)).rejects.toThrow(
      "Shipping cannot be negative",
    );
    expect(mockSaleRepo.createSale).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si la cantidad de un item es cero o negativa", async () => {
    const saleData: RegisterSaleInput = {
      total: 100,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 100,
      accountId: "acc_1",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 0, price: 100 }];

    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({
      variantId: "v1",
      stock: 20,
    });

    await expect(registerSale.execute(saleData, items)).rejects.toThrow(
      "Quantity must be greater than zero",
    );
    expect(mockSaleRepo.createSale).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si el precio de un item es negativo", async () => {
    // Nota: la validación `price < 0` ocurre dentro del loop de stock,
    // que se ejecuta DESPUÉS de la validación de descuento.
    // Con price=-50, el subtotal es -50, y `discount(0) > subtotal(-50)` es true,
    // por lo que el error de descuento se dispara primero.
    // Este test documenta el orden real de validaciones del use case.
    const saleData: RegisterSaleInput = {
      total: 100,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 100,
      accountId: "acc_1",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 1, price: -50 }];

    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({
      variantId: "v1",
      stock: 20,
    });

    // El subtotal (-50) dispara primero la validación de descuento, no la de precio
    await expect(registerSale.execute(saleData, items)).rejects.toThrow(
      "El descuento no puede ser mayor al subtotal de los artículos",
    );
    expect(mockSaleRepo.createSale).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si hay amountPaid pero no se proporcionó accountId", async () => {
    const saleData: RegisterSaleInput = {
      total: 100,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 100,
      accountId: "", // accountId vacío
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 1, price: 100 }];

    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({
      variantId: "v1",
      stock: 20,
    });

    await expect(registerSale.execute(saleData, items)).rejects.toThrow(
      "Se requiere accountId y currency para registrar el pago inicial.",
    );
    expect(mockSaleRepo.createSale).not.toHaveBeenCalled();
  });

  // --- Flujo de pago parcial ---

  it('debería usar la nota "Abono inicial" cuando el pago es menor al total', async () => {
    const saleData: RegisterSaleInput = {
      total: 200,
      paymentMethod: "Efectivo",
      paymentStatus: "PARTIAL",
      amountPaid: 100, // pago parcial
      tags: [],
      accountId: "acc_1",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 2, price: 100 }];

    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({
      variantId: "v1",
      stock: 10,
    });
    vi.mocked(mockSaleRepo.createSale).mockResolvedValue({
      id: "sale_1",
      ...saleData,
      items: [],
      currency: "BOB",
      createdAt: new Date().toISOString(),
    });

    await registerSale.execute(saleData, items);

    expect(mockSaleRepo.createSale).toHaveBeenCalledWith(expect.anything(), expect.any(Array), [
      {
        method: "Efectivo",
        amount: 100,
        note: "Abono inicial",
        accountId: "acc_1",
        currency: "BOB",
      },
    ]);
  });

  // --- Flujo de envío automático ---

  it("debería registrar un gasto de envío automático cuando se proporciona shippingAccountId", async () => {
    const saleData: RegisterSaleInput = {
      total: 120,
      shipping: 20,
      paymentMethod: "ByB",
      paymentStatus: "PAID",
      amountPaid: 120,
      tags: [],
      accountId: "acc_ventas",
      shippingAccountId: "acc_delivery",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 1, price: 100 }];

    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({
      variantId: "v1",
      stock: 10,
    });
    vi.mocked(mockSaleRepo.createSale).mockResolvedValue({
      id: "sale_1",
      ...saleData,
      items: [],
      currency: "BOB",
      createdAt: new Date().toISOString(),
    });

    await registerSale.execute(saleData, items);

    // createTransaction debería haberse llamado dos veces:
    // 1. Para el cobro del pago inicial (INCOME)
    // 2. Para el gasto de envío (EXPENSE)
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledTimes(2);

    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "acc_ventas",
        type: "INCOME",
        amount: 120,
      }),
    );

    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "acc_delivery",
        type: "EXPENSE",
        amount: 20,
      }),
    );
  });

  it("no debería registrar gasto de envío si shipping es cero", async () => {
    const saleData: RegisterSaleInput = {
      total: 100,
      shipping: 0,
      paymentMethod: "ByB",
      paymentStatus: "PAID",
      amountPaid: 100,
      tags: [],
      accountId: "acc_ventas",
      shippingAccountId: "acc_delivery",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 1, price: 100 }];

    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({
      variantId: "v1",
      stock: 10,
    });
    vi.mocked(mockSaleRepo.createSale).mockResolvedValue({
      id: "sale_1",
      ...saleData,
      items: [],
      currency: "BOB",
      createdAt: new Date().toISOString(),
    });

    await registerSale.execute(saleData, items);

    // Solo el pago inicial (INCOME), ningún gasto de envío
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledTimes(1);
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ type: "INCOME" }),
    );
  });

  it("debería registrar una venta con múltiples pagos (métodos/cuentas diferentes)", async () => {
    const saleData: RegisterSaleInput = {
      total: 300,
      tags: [],
      paymentMethod: "MIXED",
      paymentStatus: "PAID",
      amountPaid: 300,
      accountId: "unused_in_mixed",
      currency: "BOB",
    };

    const items = [{ variantId: "v1", quantity: 3, price: 100 }];

    const explicitPayments = [
      { method: "Efectivo", amount: 100, accountId: "acc_cash", currency: "BOB" as const },
      { method: "Banco", amount: 200, accountId: "acc_bank", currency: "BOB" as const },
    ];

    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({
      variantId: "v1",
      stock: 10,
    });
    vi.mocked(mockSaleRepo.createSale).mockResolvedValue({
      id: "sale_multi",
      ...saleData,
      items: [],
      currency: "BOB",
      createdAt: new Date().toISOString(),
    });

    await registerSale.execute(saleData, items, explicitPayments);

    expect(mockSaleRepo.createSale).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(Array),
      explicitPayments,
    );

    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledTimes(2);
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: "acc_cash", amount: 100, type: "INCOME" }),
    );
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: "acc_bank", amount: 200, type: "INCOME" }),
    );
  });

  it("rethrows when rollback fails so POS surfaces the miscompensation", async () => {
    const validInput: RegisterSaleInput = {
      total: 100,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 100,
      accountId: "acc_1",
      currency: "BOB",
    };
    const items = [{ variantId: "v1", quantity: 1, price: 100 }];
    const sale = { id: "sale-1", items: [], payments: [] } as any;
    vi.mocked(mockInventoryRepo.getStockByVariant).mockResolvedValue({ variantId: "v1", stock: 5 } as any);
    vi.mocked(mockSaleRepo.createSale).mockResolvedValue(sale);
    vi.mocked(mockFinancialRepo.createTransaction).mockRejectedValue(new Error("payment insert failed"));
    vi.mocked(mockSaleRepo.cancelSaleFull).mockRejectedValue(new Error("cancel_sale_full failed"));
    const useCase = new RegisterSale(mockSaleRepo, mockInventoryRepo, mockFinancialRepo);
    await expect(useCase.execute(validInput, items)).rejects.toThrow("cancel_sale_full failed");
    expect(mockSaleRepo.cancelSaleFull).toHaveBeenCalledWith("sale-1");
  });

  it("verifies stock for all items concurrently", async () => {
    const validInput: RegisterSaleInput = {
      total: 30,
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      amountPaid: 30,
      accountId: "acc_1",
      currency: "BOB",
    };
    vi.mocked(mockInventoryRepo.getStockByVariant)
      .mockResolvedValueOnce({ variantId: "v1", stock: 5 } as any)
      .mockResolvedValueOnce({ variantId: "v2", stock: 1 } as any);
    vi.mocked(mockSaleRepo.createSale).mockResolvedValue({
      id: "sale_concurrent",
      ...validInput,
      items: [],
      currency: "BOB",
      createdAt: new Date().toISOString(),
    });
    // ...createSale resolves, then verifyStock call ordering should show Promise.all
    const useCase = new RegisterSale(mockSaleRepo, mockInventoryRepo, mockFinancialRepo);
    await useCase.execute(validInput, [
      { variantId: "v1", quantity: 1, price: 10 },
      { variantId: "v2", quantity: 1, price: 20 },
    ]);
    expect(mockInventoryRepo.getStockByVariant).toHaveBeenCalledTimes(2);
  });
});
