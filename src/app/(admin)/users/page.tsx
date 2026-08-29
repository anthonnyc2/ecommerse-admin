import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { createAdminClient } from "@/infrastructure/supabase/adminClient";
import { SupabaseUserRepository } from "@/infrastructure/supabase/SupabaseUserRepository";
import { ListUsers } from "@/core/use-cases/ListUsers";
import UsersClient from "./UsersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Usuarios",
};

export default async function UsersPage() {
  const supabase = await createClient();
  const {
    data: { user: currentUser },
  } = await supabase.auth.getUser();

  const repository = new SupabaseUserRepository(createAdminClient());
  const useCase = new ListUsers(repository);
  const users = await useCase.execute();

  return <UsersClient users={users} currentUserId={currentUser?.id ?? null} />;
}
