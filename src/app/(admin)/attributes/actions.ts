"use server";

import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { revalidatePath } from "next/cache";

// --- Category Actions ---

export async function createCategoryAction(prevState: unknown, formData: FormData) {
  try {
    const name = formData.get("name") as string;
    const slug = formData.get("slug") as string;
    const code = formData.get("code") as string;

    if (!name || !slug) throw new Error("Nombre y Slug son requeridos");

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.createCategory({ name, slug, code: code || null });

    revalidatePath("/attributes");
    return { success: true };
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }
}

export async function updateCategoryAction(prevState: unknown, formData: FormData) {
  try {
    const id = formData.get("id") as string;
    const name = formData.get("name") as string;
    const slug = formData.get("slug") as string;
    const code = formData.get("code") as string;

    if (!id || !name || !slug) throw new Error("ID, Nombre y Slug son requeridos");

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.updateCategory(id, { name, slug, code: code || null });

    revalidatePath("/attributes");
    return { success: true };
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }
}

export async function deleteCategoryAction(id: string) {
  try {
    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.deleteCategory(id);

    revalidatePath("/attributes");
    return { success: true };
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }
}

// --- Color Actions ---

export async function createColorAction(prevState: unknown, formData: FormData) {
  try {
    const name = (formData.get("name") as string)?.toUpperCase();
    const hexCode = formData.get("hexCode") as string;

    if (!name) throw new Error("El nombre es requerido");

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.createColor({ name, hexCode: hexCode || null });

    revalidatePath("/attributes");
    return { success: true };
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }
}

export async function updateColorAction(prevState: unknown, formData: FormData) {
  try {
    const id = formData.get("id") as string;
    const name = (formData.get("name") as string)?.toUpperCase();
    const hexCode = formData.get("hexCode") as string;

    if (!id || !name) throw new Error("ID y Nombre son requeridos");

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.updateColor(id, { name, hexCode: hexCode || null });

    revalidatePath("/attributes");
    return { success: true };
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }
}

export async function deleteColorAction(id: string) {
  try {
    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.deleteColor(id);

    revalidatePath("/attributes");
    return { success: true };
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }
}
