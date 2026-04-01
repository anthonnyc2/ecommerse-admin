import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { RegisterInternalTransfer } from "../../../../core/use-cases/financial/RegisterInternalTransfer";
import { SupabaseFinancialRepository } from "../../../../infrastructure/supabase/SupabaseFinancialRepository";

/**
 * TEST DE INTEGRACIÓN: RegisterInternalTransfer (Traspasos)
 *
 * Este test valida que al transferir dinero entre cuentas:
 * 1. Se descuente de la cuenta origen.
 * 2. Se incremente en la cuenta destino.
 * 3. Se manejen correctamente las conversiones de moneda.
 * 4. Falle si no hay fondos suficientes.
 */
describe("RegisterInternalTransfer (Integración Finanzas)", () => {
  let useCase: RegisterInternalTransfer;
  let financialRepo: SupabaseFinancialRepository;
  let supabase: ReturnType<typeof createClient>;

  let sourceAccountId: string;
  let targetAccountId: string;
  let usdAccountId: string;

  beforeAll(async () => {
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    financialRepo = new SupabaseFinancialRepository(supabase);
    useCase = new RegisterInternalTransfer(financialRepo);

    // --- PREPARACIÓN DE CUENTAS (AISLAMIENTO) ---

    // Cuenta Origen BOB (con fondo de 1000)
    const sourceAcc = await financialRepo.createAccount({
      name: `Origen BOB ${Date.now()}`,
      type: "CASH",
      currency: "BOB",
      initialBalance: 1000,
    });
    sourceAccountId = sourceAcc.id;

    // Cuenta Destino BOB (vacía)
    const targetAcc = await financialRepo.createAccount({
      name: `Destino BOB ${Date.now()}`,
      type: "BANK",
      currency: "BOB",
      initialBalance: 0,
    });
    targetAccountId = targetAcc.id;

    // Cuenta Destino USD (vacía)
    const usdAcc = await financialRepo.createAccount({
      name: `Billetera USD ${Date.now()}`,
      type: "DIGITAL_WALLET",
      currency: "USD",
      initialBalance: 0,
    });
    usdAccountId = usdAcc.id;
  });

  it("debería transferir fondos entre cuentas de la misma moneda (BOB -> BOB)", async () => {
    const transferAmount = 200;

    await useCase.execute({
      fromAccountId: sourceAccountId,
      toAccountId: targetAccountId,
      amount: transferAmount,
      description: "Traspaso de prueba",
    });

    // Verificar Balances
    const balances = await financialRepo.getAccountBalances();
    const sourceBalance = balances.find((b) => b.accountId === sourceAccountId)?.balance;
    const targetBalance = balances.find((b) => b.accountId === targetAccountId)?.balance;

    expect(Number(sourceBalance)).toBe(800); // 1000 - 200
    expect(Number(targetBalance)).toBe(200); // 0 + 200

    // Verificar transacciones generadas
    const txs = await financialRepo.getTransactions(sourceAccountId, 10);
    const lastTx = txs[0];
    expect(lastTx.type).toBe("EXPENSE");
    expect(lastTx.amount).toBe(transferAmount);
    expect(lastTx.referenceType).toBe("TRANSFER");
  });

  it("debería realizar conversión de moneda (BOB -> USD) usando Exchange Rate", async () => {
    const amountInBob = 700;
    const rate = 7.0; // 1 USD = 7 BOB

    // Situación: De la cuenta origen (le quedan 800) pasamos 700 BOB a la cuenta USD
    await useCase.execute({
      fromAccountId: sourceAccountId,
      toAccountId: usdAccountId,
      amount: amountInBob,
      exchangeRate: rate,
      description: "Compra de dólares",
    });

    const balances = await financialRepo.getAccountBalances();
    const sourceBalance = balances.find((b) => b.accountId === sourceAccountId)?.balance;
    const usdBalance = balances.find((b) => b.accountId === usdAccountId)?.balance;

    expect(Number(sourceBalance)).toBe(100); // 800 - 700
    expect(Number(usdBalance)).toBe(100); // 700 / 7.0 = 100 USD
  });

  it("debería fallar si la cuenta origen tiene fondos insuficientes", async () => {
    // Intentar transferir 500 pero solo quedan 100
    const failureInput = {
      fromAccountId: sourceAccountId,
      toAccountId: targetAccountId,
      amount: 500,
    };

    await expect(useCase.execute(failureInput)).rejects.toThrow(/Fondos insuficientes/);
  });

  it("debería prohibir la transferencia a la misma cuenta", async () => {
    const failureInput = {
      fromAccountId: sourceAccountId,
      toAccountId: sourceAccountId,
      amount: 10,
    };

    await expect(useCase.execute(failureInput)).rejects.toThrow(
      /No puedes transferir a la misma cuenta/,
    );
  });
});
