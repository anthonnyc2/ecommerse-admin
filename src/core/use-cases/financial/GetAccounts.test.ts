import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetAccounts } from "./GetAccounts";
import {
  IFinancialRepository,
  AccountBalance,
} from "@/core/domain/repositories/IFinancialRepository";
import { Account } from "@/core/domain/entities/Account";

describe("GetAccounts Use Case", () => {
  let getAccounts: GetAccounts;
  let mockFinancialRepo: IFinancialRepository;

  beforeEach(() => {
    mockFinancialRepo = {
      getAccounts: vi.fn(),
      getAccountBalances: vi.fn(),
    } as unknown as IFinancialRepository;

    getAccounts = new GetAccounts(mockFinancialRepo);
  });

  it("debería devolver las cuentas con sus balances correctamente", async () => {
    const mockAccounts: Account[] = [
      {
        id: "acc_1",
        name: "Caja Principal",
        type: "CASH",
        currency: "BOB",
        isDefault: true,
        createdAt: "",
        updatedAt: "",
      },
      {
        id: "acc_2",
        name: "Banco Unión",
        type: "BANK",
        currency: "BOB",
        isDefault: false,
        createdAt: "",
        updatedAt: "",
      },
    ];

    const mockBalances: AccountBalance[] = [
      { accountId: "acc_1", balance: 1500, accountName: "Caja Principal", currency: "BOB" },
      // No mandamos balance para acc_2 para probar el default a 0
    ];

    vi.mocked(mockFinancialRepo.getAccounts).mockResolvedValue(mockAccounts);
    vi.mocked(mockFinancialRepo.getAccountBalances).mockResolvedValue(mockBalances);

    const result = await getAccounts.execute();

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ ...mockAccounts[0], balance: 1500 });
    expect(result[1]).toEqual({ ...mockAccounts[1], balance: 0 });

    expect(mockFinancialRepo.getAccounts).toHaveBeenCalledTimes(1);
    expect(mockFinancialRepo.getAccountBalances).toHaveBeenCalledTimes(1);
  });

  it("debería devolver una lista vacía si no hay cuentas", async () => {
    vi.mocked(mockFinancialRepo.getAccounts).mockResolvedValue([]);
    vi.mocked(mockFinancialRepo.getAccountBalances).mockResolvedValue([]);

    const result = await getAccounts.execute();

    expect(result).toEqual([]);
  });
});
