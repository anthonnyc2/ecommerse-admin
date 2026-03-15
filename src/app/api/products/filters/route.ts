import { NextResponse } from 'next/server';
import { SupabaseProductRepository } from '@/infrastructure/supabase/SupabaseProductRepository';
import { GetCatalogFilters } from '@/core/use-cases/GetCatalogFilters';

export async function GET() {
  try {
    const repository = new SupabaseProductRepository();
    const useCase = new GetCatalogFilters(repository);
    
    const filters = await useCase.execute();
    
    return NextResponse.json(filters);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
