"use server";

import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";

export async function createExpenseAction(formData: FormData) {
  const supabase = await createClient();
  
  const description = formData.get("description") as string;
  const amount = parseFloat(formData.get("amount") as string);
  const category = formData.get("category") as string;
  const date = formData.get("date") as string;
  const note = formData.get("note") as string;

  if (!description || isNaN(amount) || !category || !date) {
    return { error: "Todos los campos obligatorios deben estar llenos." };
  }

  const { error } = await supabase.from("expenses").insert({
    description,
    amount,
    category,
    date,
    note: note || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  revalidatePath("/");

  return { success: true };
}

export async function updateExpenseAction(id: string, formData: FormData) {
  const supabase = await createClient();
  
  const description = formData.get("description") as string;
  const amount = parseFloat(formData.get("amount") as string);
  const category = formData.get("category") as string;
  const date = formData.get("date") as string;
  const note = formData.get("note") as string;

  if (!description || isNaN(amount) || !category || !date) {
    return { error: "Todos los campos obligatorios deben estar llenos." };
  }

  const { error } = await supabase
    .from("expenses")
    .update({
      description,
      amount,
      category,
      date,
      note: note || null,
    })
    .eq("id", id);

  if (error) {
    return { error: error.message };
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
