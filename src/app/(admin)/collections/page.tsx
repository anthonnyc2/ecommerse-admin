import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";
import CollectionsClient from "./CollectionsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Colecciones",
};

export default async function CollectionsPage() {
  const supabase = await createClient();
  const repo = new SupabaseCollectionRepository(supabase);
  const collections = await repo.getAll().catch(() => []);

  return (
    <div className="space-y-6">
      <CollectionsClient initialCollections={collections} />
    </div>
  );
}
