'use server';

import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { RegisterPayment } from "@/core/use-cases/RegisterPayment";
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
    const useCase = new RegisterPayment(repository);
    
    await useCase.execute({
      saleId,
      amount,
      method,
      note
    });

    revalidatePath(`/sales/${saleId}`);
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al registrar el pago';
    return { error: message };
  }
}
