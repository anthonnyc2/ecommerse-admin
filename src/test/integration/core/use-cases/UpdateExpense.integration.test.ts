import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { RegisterExpense } from "../../../../core/use-cases/RegisterExpense";
import { UpdateExpense } from "../../../../core/use-cases/UpdateExpense";
import { SupabaseExpenseRepository } from "../../../../infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseFinancialRepository } from "../../../../infrastructure/supabase/SupabaseFinancialRepository";

/**
 * TEST DE INTEGRACIÓN: UpdateExpense (Módulo OPEX)
 *
 * Este test valida que al EDITAR un gasto:
 * 1. El registro se actualice en la tabla 'expenses'.
 * 2. La transacción financiera existente se borre y se recree (atómico vía RPC).
 * 3. El saldo de la cuenta se ajuste dinámicamente según la diferencia de montos.
 */
describe("UpdateExpense (Integración OPEX)", () => {
  let registerUseCase: RegisterExpense;
  let updateUseCase: UpdateExpense;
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

    registerUseCase = new RegisterExpense(expenseRepo, financialRepo);
    updateUseCase = new UpdateExpense(expenseRepo, financialRepo);

    // --- AISLAMIENTO: CUENTA ÚNICA ---
    const newAccount = await financialRepo.createAccount({
      name: `Caja Test Update ${Date.now()}`,
      type: "BANK",
      currency,
      initialBalance: 500,
    });
    testAccountId = newAccount.id;
  });

  it("debería actualizar el monto de un gasto y sincronizar el balance financiero", async () => {
    // --- PASO 1: CREAR UN GASTO INICIAL (100 BOB) ---
    const expense = await registerUseCase.execute({
      description: "Gasto de prueba edición",
      amount: 100,
      category: "Varios",
      date: new Date(),
      accountId: testAccountId,
      currency,
    });

    const { data: initialBalances } = await supabase.rpc("get_account_balances");
    const balanceAfterCreate =
      (initialBalances as unknown as { account_id: string; balance: number }[])?.find(
        (a) => a.account_id === testAccountId,
      )?.balance || 0;

    // --- PASO 2: EDITAR EL MONTO (De 100 BOB a 150 BOB) ---
    // El sistema debería restar 50 BOB adicionales del balance
    await updateUseCase.execute(expense.id, {
      amount: 150,
      accountId: testAccountId,
      currency,
    });

    // --- PASO 3: VERIFICACIONES ---

    // 3.1 Registro en tabla Expenses actualizado
    const { data: dbExpense } = await supabase
      .from("expenses")
      .select("*")
      .eq("id", expense.id)
      .single();
    const typedDbExpense = dbExpense as unknown as { amount: number };
    expect(typedDbExpense.amount).toBe(150);

    // 3.2 Saldo ajustado
    const { data: finalBalances } = await supabase.rpc("get_account_balances");
    const finalBalance =
      (finalBalances as unknown as { account_id: string; balance: number }[])?.find(
        (a) => a.account_id === testAccountId,
      )?.balance || 0;

    expect(Number(finalBalance)).toBe(Number(balanceAfterCreate) - 50);

    // 3.3 Solo debe existir UNA transacción financiera para este gasto
    const { data: txs } = await supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_id", expense.id)
      .eq("reference_type", "OPEX");

    const typedTxs = txs as unknown as { amount: number; account_id: string }[] | null;
    expect(typedTxs).toHaveLength(1);
    expect(typedTxs?.[0].amount).toBe(150);
    expect(typedTxs?.[0].account_id).toBe(testAccountId);
  });

  it("debería actualizar un gasto en USD recalculando el BOB equivalente", async () => {
    const financialRepo = new SupabaseFinancialRepository(supabase);
    const usdAccount = await financialRepo.createAccount({
      name: `Caja Test Update USD ${Date.now()}`,
      type: "DIGITAL_WALLET",
      currency: "USD",
      initialBalance: 100,
    });

    const expense = await registerUseCase.execute({
      description: "Gasto USD para editar",
      amount: 10,
      category: "Software & Suscripciones",
      date: new Date(),
      accountId: usdAccount.id,
      currency: "USD",
      exchangeRate: 6.96,
    });

    await updateUseCase.execute(expense.id, {
      amount: 20,
      accountId: usdAccount.id,
      currency: "USD",
      exchangeRate: 7.0,
    });

    const { data: dbExpense } = await supabase
      .from("expenses")
      .select("*")
      .eq("id", expense.id)
      .single();
    expect((dbExpense as unknown as { amount: number }).amount).toBeCloseTo(20 * 7.0, 2);

    const { data: tx } = await supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_id", expense.id)
      .eq("reference_type", "OPEX")
      .single();
    const typedTx = tx as unknown as { amount: number; exchange_rate: number };
    expect(typedTx.amount).toBe(20);
    expect(Number(typedTx.exchange_rate)).toBeCloseTo(7.0, 2);
  });
});
