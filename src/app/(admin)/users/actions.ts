"use server";

import * as Sentry from "@sentry/nextjs";
import { revalidatePath } from "next/cache";
import { createClient } from "@/infrastructure/supabase/server";
import { createAdminClient } from "@/infrastructure/supabase/adminClient";
import { SupabaseUserRepository } from "@/infrastructure/supabase/SupabaseUserRepository";
import { CreateUser } from "@/core/use-cases/CreateUser";
import { UpdateUserRole } from "@/core/use-cases/UpdateUserRole";
import { requireAdmin, type Role } from "@/lib/auth/role";

export async function createUserAction(prevState: unknown, formData: FormData) {
  try {
    const supabase = await createClient();
    await requireAdmin(supabase);

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const role = formData.get("role") as Role;

    const repository = new SupabaseUserRepository(createAdminClient());
    const useCase = new CreateUser(repository);
    await useCase.execute(email, password, role);
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath("/users");
  return { success: true };
}

export async function updateUserRoleAction(prevState: unknown, formData: FormData) {
  try {
    const supabase = await createClient();
    const currentUser = await requireAdmin(supabase);

    const userId = formData.get("userId") as string;
    const role = formData.get("role") as Role;

    const repository = new SupabaseUserRepository(createAdminClient());
    const useCase = new UpdateUserRole(repository);
    await useCase.execute(userId, role, currentUser.id);
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath("/users");
  return { success: true };
}
