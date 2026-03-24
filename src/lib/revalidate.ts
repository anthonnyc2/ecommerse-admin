import { revalidatePath } from 'next/cache';

/**
 * Revalida la caché de los endpoints de productos para que la tienda 
 * online vea los cambios inmediatamente.
 */
export function revalidateCatalog() {
  console.log('Revalidando caché del catálogo...');
  
  // Revalida el listado de productos
  revalidatePath('/api/products');
  
  // Revalida los filtros de búsqueda
  revalidatePath('/api/products/filters');
  
  // Revalida las páginas de detalle (usando layout para afectar a todos los slugs)
  revalidatePath('/api/products/[slug]', 'page');
  
  console.log('Revalidación solicitada exitosamente.');
}
