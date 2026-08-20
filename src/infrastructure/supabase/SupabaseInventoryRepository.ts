import { type SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { IInventoryRepository } from "@/core/domain/repositories/IInventoryRepository";
import {
  AdjustmentReason,
  Inventory,
  InventoryMovement,
  MovementType,
} from "@/core/domain/entities/Inventory";
import { DbInventoryWithRelations, DbMovement, DbShrinkageMovement } from "./types";

const SHRINKAGE_REASONS: AdjustmentReason[] = ["LOSS", "DAMAGE", "THEFT"];

export class SupabaseInventoryRepository implements IInventoryRepository {
  constructor(private supabase: SupabaseClient) {}

  async getStockByVariant(variantId: string): Promise<Inventory | null> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("inventory")
      .select("*")
      .eq("variant_id", variantId)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null; // Not found
      throw new Error(error.message);
    }

    return {
      variantId: data.variant_id,
      stock: data.stock,
      updatedAt: data.updated_at,
    };
  }

  async getAllStock(): Promise<
    (Inventory & {
      variantData: {
        sku: string;
        size: string | null;
        color: string | null;
        price: number;
      } | null;
      productData: { name: string; imageUrl?: string | null; category?: string | null } | null;
    })[]
  > {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("inventory")
      .select(
        `
        *,
        product_variants (
          *,
          products (
            *,
            product_images (*)
          )
        )
      `,
      )
      .order("updated_at", { ascending: false });

    if (error) throw new Error(error.message);

    return (data as unknown as DbInventoryWithRelations[]).map((item) => {
      const variantData = item.product_variants
        ? {
            sku: item.product_variants.sku,
            size: item.product_variants.size,
            color: item.product_variants.color,
            price: item.product_variants.price,
          }
        : null;

      // Extract image URL (prefer color match, else first image)
      const imageUrl =
        item.product_variants?.products?.product_images?.find(
          (img) => img.color === item.product_variants?.color,
        )?.url ||
        item.product_variants?.products?.product_images?.[0]?.url ||
        null;

      const productData = item.product_variants?.products
        ? {
            name: item.product_variants.products.name,
            category: item.product_variants.products.category,
            imageUrl,
          }
        : null;

      return {
        variantId: item.variant_id,
        stock: item.stock,
        updatedAt: item.updated_at,
        variantData,
        productData,
      };
    });
  }

  private async findMatchingVariantIds(term: string): Promise<string[]> {
    const [{ data: skuMatches }, { data: nameMatches }] = await Promise.all([
      this.supabase.from("product_variants").select("id").ilike("sku", `%${term}%`),
      this.supabase
        .from("product_variants")
        .select("id, products!inner(name)")
        .ilike("products.name", `%${term}%`),
    ]);

    return [...new Set([...(skuMatches ?? []), ...(nameMatches ?? [])].map((v) => v.id))];
  }

  async getPaginatedStock(options: {
    page: number;
    limit: number;
    search?: string;
    stockStatus?: "in-stock" | "out-of-stock";
  }): Promise<{
    stock: (Inventory & {
      variantData: {
        sku: string;
        size: string | null;
        color: string | null;
      } | null;
      productData: {
        name: string;
        imageUrl?: string | null;
      } | null;
    })[];
    total: number;
  }> {
    const from = (options.page - 1) * options.limit;
    const to = from + options.limit - 1;

    let query = this.supabase.from("inventory").select(
      `
        *,
        product_variants (
          sku, size, color,
          products (
            name,
            product_images (url, color)
          )
        )
      `,
      { count: "exact" },
    );

    if (options.search) {
      const term = options.search.trim();
      if (term) {
        const matchingVariantIds = await this.findMatchingVariantIds(term);
        if (matchingVariantIds.length === 0) {
          return { stock: [], total: 0 };
        }
        query = query.in("variant_id", matchingVariantIds);
      }
    }

    if (options.stockStatus === "in-stock") {
      query = query.gt("stock", 0);
    } else if (options.stockStatus === "out-of-stock") {
      query = query.eq("stock", 0);
    }

    query = query.order("updated_at", { ascending: false });

    const { data, error, count } = await query.range(from, to);

    if (error) throw new Error(error.message);

    const stock = (data as unknown as DbInventoryWithRelations[]).map((item) => {
      const variantData = item.product_variants
        ? {
            sku: item.product_variants.sku,
            size: item.product_variants.size,
            color: item.product_variants.color,
          }
        : null;

      const imageUrl =
        item.product_variants?.products?.product_images?.find(
          (img) => img.color === item.product_variants?.color,
        )?.url ||
        item.product_variants?.products?.product_images?.[0]?.url ||
        null;

      const productData = item.product_variants?.products
        ? {
            name: item.product_variants.products.name,
            imageUrl,
          }
        : null;

      return {
        variantId: item.variant_id,
        stock: item.stock,
        updatedAt: item.updated_at,
        variantData,
        productData,
      };
    });

    return { stock, total: count || 0 };
  }

  async getStockMap(): Promise<Map<string, number>> {
    const { data, error } = await this.supabase.from("inventory").select("variant_id, stock");

    if (error) throw new Error(error.message);

    return new Map((data || []).map((r) => [r.variant_id, r.stock]));
  }

  async updateStock(
    variantId: string,
    quantity: number,
    type: MovementType,
    referenceId?: string,
    reason?: AdjustmentReason,
  ): Promise<Inventory> {
    const supabase = this.supabase;

    const { error } = await supabase.rpc("adjust_inventory_lot_aware", {
      p_variant_id: variantId,
      p_quantity: quantity,
      p_unit_cost_bs: 0,
      p_note: referenceId ?? null,
      p_movement_type: type,
      p_adjustment_reason: reason ?? null,
    });

    if (error) throw new Error(`Inventory adjustment failed: ${error.message}`);

    const { data: inventoryData, error: inventoryError } = await supabase
      .from("inventory")
      .select("variant_id, stock, updated_at")
      .eq("variant_id", variantId)
      .single();

    if (inventoryError) throw new Error(inventoryError.message);

    return {
      variantId: inventoryData.variant_id,
      stock: inventoryData.stock,
      updatedAt: inventoryData.updated_at,
    };
  }

  async getMovementsByVariant(variantId: string): Promise<InventoryMovement[]> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("inventory_movements")
      .select("*")
      .eq("variant_id", variantId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    return (data as unknown as DbMovement[]).map((item) => ({
      id: item.id,
      variantId: item.variant_id,
      type: item.type as MovementType,
      quantity: item.quantity,
      referenceId: item.reference_id || undefined,
      adjustmentReason: item.adjustment_reason,
      createdAt: item.created_at,
    }));
  }

  async getShrinkageValue(
    startDate: string,
    endDate: string,
  ): Promise<{ totalValue: number; totalUnits: number }> {
    // A 10-char date string (e.g. from a Dashboard date picker) means "the
    // whole day" — pad to day boundaries so a same-day range actually
    // matches, same convention as SupabaseExpenseRepository.findByDateRange.
    const start = startDate.length === 10 ? `${startDate}T00:00:00-04:00` : startDate;
    const end = endDate.length === 10 ? `${endDate}T23:59:59.999-04:00` : endDate;

    const { data, error } = await this.supabase
      .from("inventory_movements")
      .select(
        `
        inventory_lot_allocations (
          quantity,
          inventory_lots ( unit_cost_bs )
        )
      `,
      )
      .eq("type", "ADJUSTMENT")
      .in("adjustment_reason", SHRINKAGE_REASONS)
      .gte("created_at", start)
      .lte("created_at", end);

    if (error) throw new Error(error.message);

    return (data as unknown as DbShrinkageMovement[]).reduce(
      (acc, movement) => {
        for (const allocation of movement.inventory_lot_allocations) {
          acc.totalUnits += allocation.quantity;
          acc.totalValue += allocation.quantity * (allocation.inventory_lots?.unit_cost_bs ?? 0);
        }
        return acc;
      },
      { totalValue: 0, totalUnits: 0 },
    );
  }

  getVariantDetail = cache(
    async (
      variantId: string,
    ): Promise<import("@/core/domain/entities/Inventory").VariantDetail | null> => {
      const supabase = this.supabase;

      const { data, error } = await supabase
        .from("inventory")
        .select(
          `
        *,
        product_variants (
          *,
          products (
            *,
            product_images (*)
          )
        )
      `,
        )
        .eq("variant_id", variantId)
        .single();

      if (error) {
        if (error.code === "PGRST116") return null;
        throw new Error(error.message);
      }

      const item = data as unknown as DbInventoryWithRelations;
      const movements = await this.getMovementsByVariant(variantId);

      const productImage =
        item.product_variants?.products?.product_images?.find(
          (img) => img.color === item.product_variants?.color,
        )?.url ||
        item.product_variants?.products?.product_images?.[0]?.url ||
        null;

      return {
        variantId: item.variant_id,
        stock: item.stock,
        updatedAt: item.updated_at,
        variantData: {
          id: item.product_variants!.id,
          sku: item.product_variants!.sku,
          size: item.product_variants!.size,
          color: item.product_variants!.color,
          price: item.product_variants!.price,
          compareAtPrice: item.product_variants!.compare_at_price,
        },
        productData: {
          id: item.product_variants!.products.id,
          name: item.product_variants!.products.name,
          category: item.product_variants!.products.category,
          slug: item.product_variants!.products.slug,
          imageUrl: productImage,
        },
        movements: movements,
      };
    },
  );
}
