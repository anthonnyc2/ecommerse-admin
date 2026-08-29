"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { CancelSale } from "@/core/use-cases/CancelSale";
import { UpdateSaleCustomer } from "@/core/use-cases/UpdateSaleCustomer";
import { revalidatePath } from "next/cache";
import { getCurrentRole, isAdmin } from "@/lib/auth/role";

export async function cancelSaleAction(saleId: string) {
  try {
    const supabase = await createClient();
    const role = await getCurrentRole(supabase);
    if (!isAdmin(role)) {
      return { error: "No autorizado" };
    }

    const repository = new SupabaseSaleRepository(supabase);
    const useCase = new CancelSale(repository);

    await useCase.execute(saleId);
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message };
  }

  // Update lists and receipt views
  revalidatePath("/sales");
  revalidatePath("/inventory");
  revalidatePath(`/sales/${saleId}`);

  return { success: true };
}

export async function updateSaleCustomerAction(saleId: string, customerId: string | null) {
  try {
    const supabase = await createClient();
    const repository = new SupabaseSaleRepository(supabase);
    const useCase = new UpdateSaleCustomer(repository);

    await useCase.execute(saleId, customerId);
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message };
  }

  // Update lists and receipt views
  revalidatePath("/sales");
  revalidatePath(`/sales/${saleId}`);

  return { success: true };
}

export async function getCustomersAction() {
  try {
    const supabase = await createClient();
    const repository = new SupabaseSaleRepository(supabase);
    const customers = await repository.getAllCustomers();
    return customers.map((c) => ({ id: c.id, name: c.name, phone: c.phone }));
  } catch (error: unknown) {
    Sentry.captureException(error);
    return [];
  }
}
