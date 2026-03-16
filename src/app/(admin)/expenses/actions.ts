"use server";

import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";

import { RegisterExpense } from "@/core/use-cases/RegisterExpense";
import { UpdateExpense } from "@/core/use-cases/UpdateExpense";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";

export async function createExpenseAction(formData: FormData) {
  const supabase = await createClient();
  const repository = new SupabaseExpenseRepository(supabase);
  const useCase = new RegisterExpense(repository);
  
  const description = formData.get("description") as string;
  const amount = parseFloat(formData.get("amount") as string);
  const category = formData.get("category") as string;
  const date = formData.get("date") as string;
  const note = formData.get("note") as string;

  try {
    await useCase.execute({
      description,
      amount,
      category,
      date: new Date(date),
      note: note || null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    return { error: message };
  }

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  revalidatePath("/");

  return { success: true };
}

export async function updateExpenseAction(id: string, formData: FormData) {
  const supabase = await createClient();
  const repository = new SupabaseExpenseRepository(supabase);
  const useCase = new UpdateExpense(repository);
  
  const description = formData.get("description") as string;
  const amount = parseFloat(formData.get("amount") as string);
  const category = formData.get("category") as string;
  const date = formData.get("date") as string;
  const note = formData.get("note") as string;

  try {
    await useCase.execute(id, {
      description,
      amount,
      category,
      date: new Date(date),
      note: note || null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    return { error: message };
  }

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  revalidatePath("/");

  return { success: true };
}

export async function deleteExpenseAction(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  revalidatePath("/");

  return { success: true };
}
