import { NextResponse } from 'next/server';
import { createClient } from '@/infrastructure/supabase/server';
import { SupabaseProductRepository } from '@/infrastructure/supabase/SupabaseProductRepository';
import { GetCatalogFilters } from '@/core/use-cases/GetCatalogFilters';
import { API_CACHE_REVALIDATE } from '@/core/config';

export const revalidate = API_CACHE_REVALIDATE;

export async function GET() {
  try {
    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    const useCase = new GetCatalogFilters(repository);
    
    const filters = await useCase.execute();
    
    return NextResponse.json(filters);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
