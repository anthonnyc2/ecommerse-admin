import {
  IFinancialRepository,
  AccountBalance,
} from "@/core/domain/repositories/IFinancialRepository";
import { Account } from "@/core/domain/entities/Account";

export interface AccountWithBalance extends Account {
  balance: number;
}

export class GetAccounts {
  constructor(private readonly financialRepository: IFinancialRepository) {}

  async execute(): Promise<AccountWithBalance[]> {
    // 1. Obtener todas las cuentas base
    const accounts = await this.financialRepository.getAccounts();

    // 2. Obtener los balances totalizados al vuelo por la DB
    const balances = await this.financialRepository.getAccountBalances();

    // 3. Mergear la información
    return accounts.map((account) => {
      const match = balances.find((b) => b.accountId === account.id);
      return {
        ...account,
        balance: match ? match.balance : 0,
      };
    });
  }
}
