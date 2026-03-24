"use server";

import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { revalidatePath } from "next/cache";
import { revalidateCatalog } from "@/lib/revalidate";

function getFriendlyErrorMessage(error: unknown): string {
  const err = error as Error;
  const msg = err?.message || "";
  if (msg.includes("duplicate key value violates unique constraint") || msg.includes("23505")) {
    if (msg.includes("categories_name_key")) return "Ya existe una categoría con este nombre.";
    if (msg.includes("categories_slug_key"))
      return "Ya existe una categoría con este slug (URL). Intenta con otro nombre.";
    if (msg.includes("colors_name_key")) return "Ya existe un color con este nombre.";
    if (msg.includes("colors_hexCode_key"))
      return "Ya existe un color con este código hexadecimal.";
    if (msg.includes("categories_code_key")) return "Ya existe una categoría con este código.";
    // return "Ya existe un registro con estos mismos datos.";
  }
  return msg || "Ocurrió un error inesperado al procesar la solicitud.";
}

// --- Category Actions ---

export async function createCategoryAction(prevState: unknown, formData: FormData) {
  try {
    const name = formData.get("name") as string;
    const slug = formData.get("slug") as string;
    const code = (formData.get("code") as string)?.toUpperCase();

    if (!name || !slug || !code) throw new Error("Nombre, Slug y Código son requeridos");
    if (code.length < 2 || code.length > 4)
      throw new Error("El código debe tener entre 2 y 4 caracteres");
    if (!/^[a-zA-Z0-9\sñÑáéíóúÁÉÍÓÚ]+$/.test(name))
      throw new Error("El nombre solo puede contener letras y números");
    if (!/^[A-Z0-9]+$/.test(code))
      throw new Error("El código solo puede contener letras y números");

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.createCategory({ name, slug, code: code || null });

    revalidatePath("/attributes");
    revalidateCatalog();
    return { success: true };
  } catch (error: unknown) {
    return { error: getFriendlyErrorMessage(error) };
  }
}

export async function updateCategoryAction(prevState: unknown, formData: FormData) {
  try {
    const id = formData.get("id") as string;
    const name = formData.get("name") as string;
    const slug = formData.get("slug") as string;
    const code = (formData.get("code") as string)?.toUpperCase();

    if (!id || !name || !slug || !code) throw new Error("ID, Nombre, Slug y Código son requeridos");
    if (code.length < 2 || code.length > 4)
      throw new Error("El código debe tener entre 2 y 4 caracteres");
    if (!/^[a-zA-Z0-9\sñÑáéíóúÁÉÍÓÚ]+$/.test(name))
      throw new Error("El nombre solo puede contener letras y números");
    if (!/^[A-Z0-9]+$/.test(code))
      throw new Error("El código solo puede contener letras y números");

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.updateCategory(id, { name, slug, code: code || null });

    revalidatePath("/attributes");
    revalidateCatalog();
    return { success: true };
  } catch (error: unknown) {
    return { error: getFriendlyErrorMessage(error) };
  }
}

export async function deleteCategoryAction(id: string) {
  try {
    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.deleteCategory(id);

    revalidatePath("/attributes");
    revalidateCatalog();
    return { success: true };
  } catch (error: unknown) {
    return { error: getFriendlyErrorMessage(error) };
  }
}

// --- Color Actions ---

export async function createColorAction(prevState: unknown, formData: FormData) {
  try {
    const name = (formData.get("name") as string)?.toUpperCase();
    const hexCode = formData.get("hexCode") as string;

    if (!name) throw new Error("El nombre es requerido");

    if (!/^[a-zA-Z0-9\sñÑáéíóúÁÉÍÓÚ]+$/.test(name))
      throw new Error("El nombre solo puede contener letras y números");

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.createColor({ name, hexCode: hexCode || null });

    revalidatePath("/attributes");
    revalidateCatalog();
    return { success: true };
  } catch (error: unknown) {
    return { error: getFriendlyErrorMessage(error) };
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
    revalidateCatalog();
    return { success: true };
  } catch (error: unknown) {
    return { error: getFriendlyErrorMessage(error) };
  }
}

export async function deleteColorAction(id: string) {
  try {
    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    await repository.deleteColor(id);

    revalidatePath("/attributes");
    revalidateCatalog();
    return { success: true };
  } catch (error: unknown) {
    return { error: getFriendlyErrorMessage(error) };
  }
}
