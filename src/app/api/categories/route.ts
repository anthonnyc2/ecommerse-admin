import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const onlyInUse = searchParams.get("onlyInUse") === "true";

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);

    const categories = await repository.getAllCategories(onlyInUse);

    return NextResponse.json(categories);
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
