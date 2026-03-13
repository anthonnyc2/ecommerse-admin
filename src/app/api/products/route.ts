import { NextResponse } from 'next/server';
import { SupabaseProductRepository } from '@/infrastructure/supabase/SupabaseProductRepository';
import { GetCatalogProducts } from '@/core/use-cases/GetCatalogProducts';

export async function GET() {
  try {
    const repository = new SupabaseProductRepository();
    const useCase = new GetCatalogProducts(repository);
    
    const products = await useCase.execute();
    
    return NextResponse.json(products);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
