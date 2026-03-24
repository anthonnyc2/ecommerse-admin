import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/infrastructure/supabase/server';
import { SupabaseProductRepository } from '@/infrastructure/supabase/SupabaseProductRepository';
import { GetCatalogProducts } from '@/core/use-cases/GetCatalogProducts';
import { CatalogFilters, CatalogSortBy } from '@/core/domain/repositories/IProductRepository';
import { API_CACHE_REVALIDATE } from '@/core/config';

export const revalidate = API_CACHE_REVALIDATE;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse filters
    const filters: CatalogFilters = {
      category: searchParams.get('category')?.split(',').filter(Boolean),
      colors: searchParams.get('colors')?.split(',').filter(Boolean),
      sizes: searchParams.get('sizes')?.split(',').filter(Boolean),
      minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
      maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
      page: searchParams.get('page') ? Number(searchParams.get('page')) : 1,
      limit: searchParams.get('limit') ? Number(searchParams.get('limit')) : 12,
    };

    const sortBy = searchParams.get('sort') as CatalogSortBy | undefined;

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    const useCase = new GetCatalogProducts(repository);
    
    const result = await useCase.execute(filters, sortBy);
    
    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
