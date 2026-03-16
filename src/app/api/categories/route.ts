import { NextResponse } from 'next/server';
import { createClient } from '@/infrastructure/supabase/server';
import { SupabaseProductRepository } from '@/infrastructure/supabase/SupabaseProductRepository';

export async function GET() {
  try {
    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    
    const categories = await repository.getAllCategories();
    
    return NextResponse.json(categories);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
