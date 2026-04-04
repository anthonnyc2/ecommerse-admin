import { describe, it, expect, vi, beforeEach } from "vitest";
import { RegisterPayment, RegisterPaymentInput } from "./RegisterPayment";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { SaleWithDetails } from "../domain/entities/Sale";

describe("RegisterPayment Use Case", () => {
  let registerPayment: RegisterPayment;
  let mockSaleRepo: ISaleRepository;
  let mockFinancialRepo: IFinancialRepository;

  beforeEach(() => {
    mockSaleRepo = {
      getSaleById: vi.fn(),
      registerPayment: vi.fn(),
      getPaginatedSales: vi.fn(),
      getSalesCounts: vi.fn(),
    } as unknown as ISaleRepository;

    mockFinancialRepo = {
      createTransaction: vi.fn(),
      getDefaultAccount: vi.fn(),
    } as unknown as IFinancialRepository;

    registerPayment = new RegisterPayment(mockSaleRepo, mockFinancialRepo);
  });

  it("debería registrar un pago correctamente cuando el monto es válido", async () => {
    const paymentData: RegisterPaymentInput = {
      saleId: "sale_1",
      amount: 50,
      method: "ByB",
      accountId: "acc_1",
      currency: "BOB",
    };

    const mockSale: SaleWithDetails = {
      id: "sale_1",
      total: 100,
      amountPaid: 20,
      currency: "BOB",
      tags: [],
      paymentMethod: "ByB",
      paymentStatus: "PARTIAL",
      items: [],
    };
    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);
    vi.mocked(mockSaleRepo.registerPayment).mockResolvedValue(true);

    const result = await registerPayment.execute(paymentData);

    expect(result).toBe(true);
    expect(mockSaleRepo.registerPayment).toHaveBeenCalledWith(paymentData);
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "acc_1",
        type: "INCOME",
        amount: 50,
        currency: "BOB",
      }),
    );
  });

  it("debería lanzar un error si el monto supera el saldo pendiente", async () => {
    const paymentData: RegisterPaymentInput = {
      saleId: "sale_1",
      amount: 100,
      method: "Efectivo",
      accountId: "acc_1",
      currency: "BOB",
    };

    const mockSale: SaleWithDetails = {
      id: "sale_1",
      total: 100,
      amountPaid: 20,
      currency: "BOB",
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PARTIAL",
      items: [],
    }; // Saldo pendiente: 80
    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);

    await expect(registerPayment.execute(paymentData)).rejects.toThrow(
      "El monto del abono (100) supera el saldo pendiente (80).",
    );
    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si el monto del abono es cero", async () => {
    const paymentData: RegisterPaymentInput = {
      saleId: "sale_1",
      amount: 0,
      method: "Efectivo",
      accountId: "acc_1",
      currency: "BOB",
    };

    await expect(registerPayment.execute(paymentData)).rejects.toThrow(
      "El monto del abono debe ser mayor a cero.",
    );
    // La validación ocurre antes de consultar la venta
    expect(mockSaleRepo.getSaleById).not.toHaveBeenCalled();
    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si el monto del abono es negativo", async () => {
    const paymentData: RegisterPaymentInput = {
      saleId: "sale_1",
      amount: -25,
      method: "Efectivo",
      accountId: "acc_1",
      currency: "BOB",
    };

    await expect(registerPayment.execute(paymentData)).rejects.toThrow(
      "El monto del abono debe ser mayor a cero.",
    );
    expect(mockSaleRepo.getSaleById).not.toHaveBeenCalled();
    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si la venta no existe", async () => {
    const paymentData: RegisterPaymentInput = {
      saleId: "sale_inexistente",
      amount: 50,
      method: "Efectivo",
      accountId: "acc_1",
      currency: "BOB",
    };

    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(null);

    await expect(registerPayment.execute(paymentData)).rejects.toThrow(
      "La venta especificada no existe.",
    );
    expect(mockSaleRepo.registerPayment).not.toHaveBeenCalled();
    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
  });

  it("debería aceptar un pago exactamente igual al saldo pendiente", async () => {
    // Caso borde: pagar exactamente lo que queda pendiente debe ser válido
    const paymentData: RegisterPaymentInput = {
      saleId: "sale_1",
      amount: 80, // exactamente el saldo pendiente
      method: "Efectivo",
      accountId: "acc_1",
      currency: "BOB",
    };

    const mockSale: SaleWithDetails = {
      id: "sale_1",
      total: 100,
      amountPaid: 20, // saldo pendiente: 80
      tags: [],
      currency: "BOB",
      paymentMethod: "Efectivo",
      paymentStatus: "PARTIAL",
      items: [],
    };

    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);
    vi.mocked(mockSaleRepo.registerPayment).mockResolvedValue(true);

    const result = await registerPayment.execute(paymentData);

    expect(result).toBe(true);
    expect(mockSaleRepo.registerPayment).toHaveBeenCalledWith(paymentData);
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ type: "INCOME", amount: 80 }),
    );
  });

  it("debería propagar el error si falla al guardar el pago en ventas, sin registrar la transacción financiera", async () => {
    const paymentData: RegisterPaymentInput = {
      saleId: "sale_1",
      amount: 50,
      method: "ByB",
      accountId: "acc_1",
      currency: "BOB",
    };

    const mockSale: SaleWithDetails = {
      id: "sale_1",
      total: 100,
      amountPaid: 20,
      currency: "BOB",
      tags: [],
      paymentMethod: "ByB",
      paymentStatus: "PARTIAL",
      items: [],
    };

    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);
    vi.mocked(mockSaleRepo.registerPayment).mockRejectedValue(
      new Error("Error al guardar el pago"),
    );

    await expect(registerPayment.execute(paymentData)).rejects.toThrow("Error al guardar el pago");

    // El pago no se guardó, así que la transacción financiera tampoco debe registrarse
    expect(mockSaleRepo.registerPayment).toHaveBeenCalledTimes(1);
    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si la moneda del abono no coincide con la moneda de la venta", async () => {
    const paymentData: RegisterPaymentInput = {
      saleId: "sale_1",
      amount: 50,
      method: "Efectivo",
      accountId: "acc_1",
      currency: "USD", // Pago en USD
    };

    const mockSale: SaleWithDetails = {
      id: "sale_1",
      total: 100,
      amountPaid: 0,
      currency: "BOB", // Venta en BOB
      tags: [],
      paymentMethod: "Efectivo",
      paymentStatus: "PENDING",
      items: [],
    };

    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);

    await expect(registerPayment.execute(paymentData)).rejects.toThrow(
      "La moneda del abono (USD) no coincide con la moneda de la venta (BOB).",
    );
    expect(mockFinancialRepo.createTransaction).not.toHaveBeenCalled();
    expect(mockSaleRepo.registerPayment).not.toHaveBeenCalled();
  });
});
