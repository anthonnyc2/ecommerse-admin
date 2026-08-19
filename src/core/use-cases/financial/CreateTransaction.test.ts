import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateTransaction } from "./CreateTransaction";
import { IFinancialRepository } from "@/core/domain/repositories/IFinancialRepository";
import { CreateTransactionInput, FinancialTransaction } from "@/core/domain/entities/Transaction";
import { Account } from "@/core/domain/entities/Account";

describe("CreateTransaction Use Case", () => {
  let createTransaction: CreateTransaction;
  let mockFinancialRepo: IFinancialRepository;

  beforeEach(() => {
    mockFinancialRepo = {
      createTransaction: vi.fn(),
      getAccountById: vi.fn(),
    } as unknown as IFinancialRepository;

    createTransaction = new CreateTransaction(mockFinancialRepo);
  });

  const validInput: CreateTransactionInput = {
    accountId: "acc_1",
    description: "Venta de prueba",
    amount: 100,
    currency: "BOB",
    type: "INCOME",
    referenceType: "SALE",
    referenceId: "sale_1",
  };

  const mockAccount: Account = {
    id: "acc_1",
    name: "Caja Principal",
    type: "CASH",
    currency: "BOB",
    isDefault: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it("debería lanzar un error si el monto es cero o negativo", async () => {
    await expect(createTransaction.execute({ ...validInput, amount: 0 })).rejects.toThrow(
      "El monto de la transacción debe ser mayor a cero",
    );
    await expect(createTransaction.execute({ ...validInput, amount: -10 })).rejects.toThrow(
      "El monto de la transacción debe ser mayor a cero",
    );
  });

  it("debería lanzar un error si faltan campos obligatorios", async () => {
    await expect(createTransaction.execute({ ...validInput, accountId: "" })).rejects.toThrow(
      "Hacen falta datos obligatorios para crear la transacción",
    );
  });

  it("debería lanzar un error si la cuenta no existe", async () => {
    vi.mocked(mockFinancialRepo.getAccountById).mockResolvedValue(null);

    await expect(createTransaction.execute(validInput)).rejects.toThrow(
      "La cuenta con ID acc_1 no existe",
    );
  });

  it("debería lanzar un error si la moneda de la transacción no coincide con la cuenta", async () => {
    vi.mocked(mockFinancialRepo.getAccountById).mockResolvedValue({
      ...mockAccount,
      currency: "EUR",
    });

    await expect(createTransaction.execute(validInput)).rejects.toThrow(
      "Inconsistencia: Estás intentando registrar BOB en la cuenta 'Caja Principal' que solo permite EUR",
    );
  });

  it("debería crear la transacción correctamente si todo es válido", async () => {
    const mockCreatedTransaction: FinancialTransaction = {
      id: "tx_1",
      ...validInput,
      runningBalance: 100,
      createdAt: new Date().toISOString(),
      affectsPnl: true,
    };

    vi.mocked(mockFinancialRepo.getAccountById).mockResolvedValue(mockAccount);
    vi.mocked(mockFinancialRepo.createTransaction).mockResolvedValue(mockCreatedTransaction);

    const result = await createTransaction.execute(validInput);

    expect(result).toEqual(mockCreatedTransaction);
    expect(mockFinancialRepo.getAccountById).toHaveBeenCalledWith("acc_1");
    expect(mockFinancialRepo.createTransaction).toHaveBeenCalledWith(validInput);
  });
});
