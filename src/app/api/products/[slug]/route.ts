import { NextRequest, NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { GetPublicProductBySlug } from "@/core/use-cases/GetPublicProductBySlug";
export const revalidate = 86400;

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    const useCase = new GetPublicProductBySlug(repository);
    const product = await useCase.execute(slug);

    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
