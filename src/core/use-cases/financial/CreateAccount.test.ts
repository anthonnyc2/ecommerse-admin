import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateAccount } from "./CreateAccount";
import { IFinancialRepository } from "@/core/domain/repositories/IFinancialRepository";
import {
  Account,
  CreateAccountInput,
  AccountType,
  CurrencyType,
} from "@/core/domain/entities/Account";

describe("CreateAccount Use Case", () => {
  let createAccount: CreateAccount;
  let mockFinancialRepo: IFinancialRepository;

  beforeEach(() => {
    mockFinancialRepo = {
      createAccount: vi.fn(),
    } as unknown as IFinancialRepository;

    createAccount = new CreateAccount(mockFinancialRepo);
  });

  const validInput: CreateAccountInput = {
    name: "Caja Principal",
    type: "CASH",
    currency: "BOB",
    isDefault: true,
  };

  it("debería lanzar un error si el nombre está vacío", async () => {
    await expect(createAccount.execute({ ...validInput, name: "" })).rejects.toThrow(
      "El nombre de la cuenta es requerido",
    );
  });

  it("debería lanzar un error si el tipo está ausente", async () => {
    await expect(
      createAccount.execute({ ...validInput, type: undefined as unknown as AccountType }),
    ).rejects.toThrow("El tipo de cuenta es requerido");
  });

  it("debería lanzar un error si la moneda está ausente", async () => {
    await expect(
      createAccount.execute({ ...validInput, currency: undefined as unknown as CurrencyType }),
    ).rejects.toThrow("La moneda de la cuenta es requerida");
  });

  it("debería crear la cuenta correctamente", async () => {
    const mockAccount: Account = {
      id: "acc_1",
      ...validInput,
      isDefault: validInput.isDefault ?? false, // Ensure it's boolean
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    vi.mocked(mockFinancialRepo.createAccount).mockResolvedValue(mockAccount);

    const result = await createAccount.execute(validInput);

    expect(result).toEqual(mockAccount);
    expect(mockFinancialRepo.createAccount).toHaveBeenCalledWith(validInput);
  });
});
