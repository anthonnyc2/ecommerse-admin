import { IFinancialRepository } from "../../domain/repositories/IFinancialRepository";

export interface RegisterInternalTransferInput {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  exchangeRate?: number;
  description?: string;
  createdAt?: string;
}

/**
 * RegisterInternalTransfer Use Case
 *
 * Gestiona el movimiento de fondos entre dos cuentas internas.
 * Se encarga de la lógica de conversión de moneda y validaciones.
 */
export class RegisterInternalTransfer {
  constructor(private readonly financialRepository: IFinancialRepository) {}

  async execute(input: RegisterInternalTransferInput): Promise<{ success: boolean }> {
    const { fromAccountId, toAccountId, amount, exchangeRate, description } = input;

    // 1. Validaciones básicas
    if (fromAccountId === toAccountId) {
      throw new Error("No puedes transferir a la misma cuenta.");
    }

    if (amount <= 0) {
      throw new Error("El monto de la transferencia debe ser mayor a cero.");
    }

    // 2. Obtener detalles de las cuentas
    const fromAccount = await this.financialRepository.getAccountById(fromAccountId);
    const toAccount = await this.financialRepository.getAccountById(toAccountId);

    if (!fromAccount || !toAccount) {
      throw new Error("Una o ambas cuentas no existen.");
    }

    // 3. Lógica de conversión de moneda
    const isSameCurrency = fromAccount.currency === toAccount.currency;
    let amountIn = amount; // Monto que entra en la cuenta destino

    if (!isSameCurrency) {
      if (!exchangeRate || exchangeRate <= 0) {
        throw new Error("La tasa de cambio es obligatoria para transferencias multimoneda.");
      }

      // Lógica de conversión (Estándar del sistema):
      // - Si va de BOB a moneda extranjera: Se divide (Bs / Tasa = $)
      // - Si va de moneda extranjera a BOB: Se multiplica ($ * Tasa = Bs)
      if (fromAccount.currency === "BOB") {
        amountIn = amount / exchangeRate;
      } else {
        amountIn = amount * exchangeRate;
      }
    }

    // 4. Ejecución de transacciones (Egreso -> Ingreso)
    // El repositorio se encarga de la validación de fondos en la cuenta origen
    await this.financialRepository.createTransaction({
      accountId: fromAccountId,
      type: "EXPENSE",
      amount: amount,
      currency: fromAccount.currency,
      referenceType: "TRANSFER",
      exchangeRate: !isSameCurrency ? exchangeRate : undefined,
      description: description
        ? `Traspaso a ${toAccount.name}: ${description}`
        : `Traspaso a ${toAccount.name}`,
      createdAt: input.createdAt,
    });

    await this.financialRepository.createTransaction({
      accountId: toAccountId,
      type: "INCOME",
      amount: amountIn,
      currency: toAccount.currency,
      referenceType: "TRANSFER",
      exchangeRate: !isSameCurrency ? exchangeRate : undefined,
      description: description
        ? `Recibido desde ${fromAccount.name}: ${description}`
        : `Recibido desde ${fromAccount.name}`,
      createdAt: input.createdAt,
    });

    return { success: true };
  }
}
