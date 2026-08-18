import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { RegisterExpense } from "../../../../core/use-cases/RegisterExpense";
import { SupabaseExpenseRepository } from "../../../../infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseFinancialRepository } from "../../../../infrastructure/supabase/SupabaseFinancialRepository";

/**
 * TEST DE INTEGRACIÓN: RegisterExpense (Módulo OPEX)
 *
 * Este test valida que al registrar un gasto:
 * 1. El registro se cree en la tabla 'expenses'.
 * 2. Se genere una transacción financiera de egreso ligada al gasto.
 * 3. El saldo de la cuenta disminuya correctamente.
 * 4. El sistema bloquee el gasto si no hay saldo suficiente (Validación Estricta).
 */
describe("RegisterExpense (Integración OPEX)", () => {
  let useCase: RegisterExpense;
  let supabase: ReturnType<typeof createClient>;
  let testAccountId: string;
  const currency = "BOB" as const;

  beforeAll(async () => {
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    const expenseRepo = new SupabaseExpenseRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);

    useCase = new RegisterExpense(expenseRepo, financialRepo);

    // --- AISLAMIENTO: CUENTA ÚNICA PARA ESTE TEST ---
    const newAccount = await financialRepo.createAccount({
      name: `Caja Test Gastos ${Date.now()}`,
      type: "CASH",
      currency,
      initialBalance: 500,
      color: "#FF5733",
    });
    testAccountId = newAccount.id;
  });

  it("debería registrar un gasto y descontar el saldo de la cuenta", async () => {
    // --- PASO 1: CAPTURAR SALDO INICIAL ---
    const { data: initialBalances } = await supabase.rpc("get_account_balances");
    const initialBalance =
      (initialBalances as unknown as { account_id: string; balance: number }[])?.find(
        (a) => a.account_id === testAccountId,
      )?.balance || 0;

    const expenseAmount = 50;

    // --- PASO 2: EJECUTAR EL REGISTRO DEL GASTO ---
    const input = {
      description: "Pago de suscripción Mensual",
      amount: expenseAmount,
      category: "Software",
      date: new Date(),
      accountId: testAccountId,
      currency,
      note: "Test de Integración",
    };

    const result = await useCase.execute(input);

    // --- PASO 3: VERIFICACIONES ---

    // 3.1 Gasto creado
    expect(result.id).toBeDefined();
    expect(result.amount).toBe(expenseAmount);

    // 3.2 Saldo disminuido en la BD
    const { data: finalBalances } = await supabase.rpc("get_account_balances");
    const finalBalance =
      (finalBalances as unknown as { account_id: string; balance: number }[])?.find(
        (a) => a.account_id === testAccountId,
      )?.balance || 0;

    expect(Number(finalBalance)).toBe(Number(initialBalance) - expenseAmount);

    // 3.3 Transacción financiera ligada
    const { data: transaction } = await supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_id", result.id)
      .eq("reference_type", "OPEX")
      .single();

    expect(transaction).not.toBeNull();
    const typedTx = transaction as unknown as { amount: number; type: string; account_id: string };
    expect(typedTx.amount).toBe(expenseAmount);
    expect(typedTx.type).toBe("EXPENSE");
    expect(typedTx.account_id).toBe(testAccountId);
  });

  it("debería fallar si se intenta registrar un gasto sin fondos suficientes", async () => {
    const { data: balances } = await supabase.rpc("get_account_balances");
    const currentBalance =
      (balances as unknown as { account_id: string; balance: number }[])?.find(
        (a) => a.account_id === testAccountId,
      )?.balance || 0;

    const crazyAmount = currentBalance + 1000000;

    const input = {
      description: "Gasto Imposible",
      amount: crazyAmount,
      category: "Fraude",
      date: new Date(),
      accountId: testAccountId,
      currency,
    };

    await expect(useCase.execute(input)).rejects.toThrow(/Fondos insuficientes/);
  });

  it("debería convertir un gasto en USD a BOB y guardar la tasa en el libro mayor", async () => {
    const financialRepo = new SupabaseFinancialRepository(supabase);
    const usdAccount = await financialRepo.createAccount({
      name: `Caja Test USD ${Date.now()}`,
      type: "DIGITAL_WALLET",
      currency: "USD",
      initialBalance: 100,
    });

    const exchangeRate = 6.96;
    const result = await useCase.execute({
      description: "Suscripción en dólares",
      amount: 10,
      category: "Software & Suscripciones",
      date: new Date(),
      accountId: usdAccount.id,
      currency: "USD",
      exchangeRate,
    });

    expect(result.amount).toBeCloseTo(10 * exchangeRate, 2);

    const { data: transaction } = await supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_id", result.id)
      .eq("reference_type", "OPEX")
      .single();

    const typedTx = transaction as unknown as {
      amount: number;
      currency: string;
      exchange_rate: number;
    };
    expect(typedTx.amount).toBe(10);
    expect(typedTx.currency).toBe("USD");
    expect(Number(typedTx.exchange_rate)).toBeCloseTo(exchangeRate, 2);
  });
});
