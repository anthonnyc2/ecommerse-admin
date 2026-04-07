"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";

function getRepo(supabase: Awaited<ReturnType<typeof createClient>>) {
  return new SupabaseCollectionRepository(supabase);
}

const COLLECTIONS_PATH = "/collections";
const ERR_UNKNOWN = "Error desconocido";

export async function createCollectionAction(formData: FormData) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  const name = formData.get("name") as string;
  const season = (formData.get("season") as string) || null;
  const notes = (formData.get("notes") as string) || null;

  try {
    await repo.create({ name, season, notes });
  } catch (error) {
    Sentry.captureException(error);
    return { error: error instanceof Error ? error.message : ERR_UNKNOWN };
  }

  revalidatePath(COLLECTIONS_PATH);
  return { success: true };
}

export async function updateCollectionStatusAction(id: string, status: "OPEN" | "CLOSED") {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  try {
    await repo.update(id, { status });
  } catch (error) {
    Sentry.captureException(error);
    return { error: error instanceof Error ? error.message : ERR_UNKNOWN };
  }

  revalidatePath(COLLECTIONS_PATH);
  return { success: true };
}

export async function deleteCollectionAction(id: string) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  try {
    await repo.delete(id);
  } catch (error) {
    Sentry.captureException(error);
    return { error: error instanceof Error ? error.message : ERR_UNKNOWN };
  }

  revalidatePath(COLLECTIONS_PATH);
  return { success: true };
}
