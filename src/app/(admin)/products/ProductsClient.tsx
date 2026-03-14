'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import ProductFilters, { FilterState } from './ProductFilters';
import { ProductWithDetails } from '@/core/domain/entities/Product';
import defaultProductImage from "@/assets/imgs/default-product-image.png";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";

interface ProductsClientProps {
  products: ProductWithDetails[];
  stock: { variantId: string; stock: number }[];
}

export default function ProductsClient({ products: initialProducts, stock }: ProductsClientProps) {
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    category: '',
    color: '',
    status: 'all',
    stock: 'all',
    sortBy: 'recent',
  });

  // Extract unique categories and colors for filters
  const categories = useMemo(() => {
    const cats = new Set(initialProducts.map(p => p.category).filter(Boolean));
    return Array.from(cats) as string[];
  }, [initialProducts]);

  const colors = useMemo(() => {
    const cols = new Set<string>();
    initialProducts.forEach(p => {
      p.variants.forEach(v => {
        if (v.color) cols.add(v.color);
      });
    });
    return Array.from(cols);
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    let result = [...initialProducts];

    // Search
    if (filters.search) {
      const query = filters.search.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(query) || 
        p.description?.toLowerCase().includes(query) ||
        p.variants.some(v => v.sku.toLowerCase().includes(query))
      );
    }

    // Category
    if (filters.category) {
      result = result.filter(p => p.category === filters.category);
    }

    // Color
    if (filters.color) {
      result = result.filter(p => p.variants.some(v => v.color === filters.color));
    }

    // Status
    if (filters.status !== 'all') {
      result = result.filter(p => p.active === (filters.status === 'active'));
    }

    // Stock Level
    if (filters.stock !== 'all') {
      result = result.filter(p => {
        const productStock = p.variants.reduce((acc, v) => {
          const variantStock = stock.find(s => s.variantId === v.id)?.stock || 0;
          return acc + variantStock;
        }, 0);

        if (filters.stock === 'out') return productStock === 0;
        if (filters.stock === 'low') return productStock > 0 && productStock <= 10;
        return true;
      });
    }
    
    // Sort
    result.sort((a, b) => {
      if (filters.sortBy === 'name') return a.name.localeCompare(b.name);
      if (filters.sortBy === 'price-asc') {
        const priceA = a.variants[0]?.price || 0;
        const priceB = b.variants[0]?.price || 0;
        return priceA - priceB;
      }
      if (filters.sortBy === 'price-desc') {
        const priceA = a.variants[0]?.price || 0;
        const priceB = b.variants[0]?.price || 0;
        return priceB - priceA;
      }
      // Default: recent (by createdAt)
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

    return result;
  }, [initialProducts, filters, stock]);

  return (
    <div className="space-y-2">
      <ProductFilters 
        filters={filters} 
        setFilters={setFilters} 
        categories={categories} 
        colors={colors} 
      />

      <div className="mt-8 flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg border border-neutral-200 bg-white">
              <table className="min-w-full divide-y divide-neutral-200">
                <thead className="bg-neutral-50 text-neutral-500 uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th scope="col" className="py-4 pl-4 pr-3 text-left sm:pl-6">
                      Producto
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Categoría
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Variantes
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Estado
                    </th>
                    <th scope="col" className="relative py-4 pl-3 pr-4 sm:pr-6">
                      <span className="sr-only">Editar</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-neutral-50/50 transition-colors group">
                      <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm sm:pl-6">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 flex-shrink-0 animate-in zoom-in-90 duration-300">
                            {product.images?.length > 0 ? (
                              <Image
                                src={product.images[0].url}
                                alt={product.name}
                                width={48}
                                height={48}
                                className="h-full w-full rounded-xl object-cover border border-neutral-100 shadow-sm"
                              />
                            ) : (
                              <div className="h-full w-full rounded-xl bg-neutral-100 flex items-center justify-center border border-neutral-100">
                                <Image
                                  src={defaultProductImage}
                                  alt="Sin imagen"
                                  width={32}
                                  height={32}
                                  className="opacity-40 grayscale"
                                />
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-semibold text-neutral-900 group-hover:text-black transition-colors">
                              {product.name}
                            </span>
                            <span className="text-xs text-neutral-400">
                              {product.variants[0]?.sku || 'Sin SKU'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        <span className="px-2.5 py-1 bg-neutral-100 text-neutral-600 rounded-full text-[11px] font-medium">
                          {product.category || "General"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        <div className="flex flex-col">
                          {product.variants.length > 0 ? (
                            <>
                              <span className="text-neutral-700 font-medium">
                                {product.variants.length} <span className="text-neutral-400 font-normal">variantes</span>
                              </span>
                              <span className="text-[10px] text-neutral-400">
                                Stock total: {product.variants.reduce((acc, v) => acc + (stock.find(s => s.variantId === v.id)?.stock || 0), 0)}
                              </span>
                            </>
                          ) : (
                            <span className="text-neutral-400 italic">Sin variantes</span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        {product.active ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 text-green-700 text-[11px] font-bold border border-green-100">
                            <span className="h-1.5 w-1.5 rounded-full bg-green-600 animate-pulse"></span>
                            ACTIVO
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-50 text-neutral-500 text-[11px] font-bold border border-neutral-100">
                            <span className="h-1.5 w-1.5 rounded-full bg-neutral-400"></span>
                            INACTIVO
                          </span>
                        )}
                      </td>
                      <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                        <Link
                          href={`/products/${product.id}`}
                          className="text-neutral-400 hover:text-black transition-colors p-2 hover:bg-neutral-100 rounded-lg inline-block"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </Link>
                      </td>
                    </tr>
                  ))}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-20 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <div className="h-16 w-16 bg-neutral-50 rounded-full flex items-center justify-center border border-neutral-100">
                             <MagnifyingGlassIcon className="h-8 w-8 text-neutral-300" />
                          </div>
                          <p className="text-sm font-medium text-neutral-500">
                            No encontramos productos que coincidan con tus filtros.
                          </p>
                          <button
                            onClick={() => setFilters({
                              search: '',
                              category: '',
                              color: '',
                              status: 'all',
                              stock: 'all',
                              sortBy: 'recent'
                            })}
                            className="text-xs font-bold text-black underline underline-offset-4"
                          >
                            Ver todos los productos
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
