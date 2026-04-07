import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { GetCatalogFilters } from "@/core/use-cases/GetCatalogFilters";
export const revalidate = 86400;

export async function GET() {
  try {
    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    const useCase = new GetCatalogFilters(repository);

    const filters = await useCase.execute();

    return NextResponse.json(filters);
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
