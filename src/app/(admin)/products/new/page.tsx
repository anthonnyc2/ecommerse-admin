import { Metadata } from "next";
import NewProductClient from "./NewProductClient";
import { createClient } from "@/infrastructure/supabase/server";
import { getCurrentRole, isAdmin } from "@/lib/auth/role";

export const metadata: Metadata = {
  title: "Registro de Nuevo Producto",
};

export default async function NewProductPage() {
  const supabase = await createClient();
  const role = await getCurrentRole(supabase);
  return <NewProductClient showCost={isAdmin(role)} />;
}
