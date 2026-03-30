'use server';

import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { RegisterPayment } from "@/core/use-cases/RegisterPayment";
import { CurrencyType } from "@/core/domain/entities/Account";
import { revalidatePath } from "next/cache";

export async function addPaymentAction(prevState: { error?: string, success?: boolean } | null, formData: FormData) {
  const saleId = formData.get('saleId') as string;
  const amount = parseFloat(formData.get('amount') as string);
  const method = formData.get('method') as string;
  const note = formData.get('note') as string;

  if (!saleId || isNaN(amount) || amount <= 0 || !method) {
    return { error: 'Datos de pago inválidos' };
  }

  try {
    const supabase = await createClient();
    const repository = new SupabaseSaleRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);
    
    // Lookup the correct financial account
    const accounts = await financialRepo.getAccounts();
    const targetAccountName = method === 'Efectivo' ? 'Efectivo' : 'BCP';
    const foundAccount = accounts.find(a => a.name.toLowerCase().includes(targetAccountName.toLowerCase()));
    
    let accountId = "";
    if (foundAccount) {
      accountId = foundAccount.id;
    } else {
      const defaultAccount = accounts.find(a => a.isDefault) || accounts[0];
      accountId = defaultAccount?.id || "";
    }

    const useCase = new RegisterPayment(repository, financialRepo);
    
    await useCase.execute({
      saleId,
      amount,
      method,
      note,
      accountId,
      currency: "BOB" as CurrencyType
    });

    revalidatePath(`/sales/${saleId}`);
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al registrar el pago';
    return { error: message };
  }
}
