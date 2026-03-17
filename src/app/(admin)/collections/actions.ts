"use server";

import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";

function getRepo(supabase: Awaited<ReturnType<typeof createClient>>) {
  return new SupabaseCollectionRepository(supabase);
}

export async function createCollectionAction(formData: FormData) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  const name = formData.get("name") as string;
  const season = (formData.get("season") as string) || null;
  const notes = (formData.get("notes") as string) || null;

  try {
    await repo.create({ name, season, notes });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido" };
  }

  revalidatePath("/collections");
  return { success: true };
}

export async function updateCollectionStatusAction(id: string, status: "OPEN" | "CLOSED") {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  try {
    await repo.update(id, { status });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido" };
  }

  revalidatePath("/collections");
  return { success: true };
}

export async function deleteCollectionAction(id: string) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  try {
    await repo.delete(id);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido" };
  }

  revalidatePath("/collections");
  return { success: true };
}
