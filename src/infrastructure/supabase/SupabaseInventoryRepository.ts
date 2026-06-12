import { type SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { IInventoryRepository } from "@/core/domain/repositories/IInventoryRepository";
import { Inventory, InventoryMovement, MovementType } from "@/core/domain/entities/Inventory";
import { DbInventoryWithRelations, DbMovement } from "./types";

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

  async updateStock(
    variantId: string,
    quantity: number,
    type: MovementType,
    referenceId?: string,
  ): Promise<Inventory> {
    const supabase = this.supabase;

    // Obtenemos el stock actual
    const currentStockQuery = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();

    let newStock = quantity;

    if (!currentStockQuery.error && currentStockQuery.data) {
      newStock = currentStockQuery.data.stock + quantity;
    }

    // Actualizamos o insertamos (upsert) el stock
    const { data: inventoryData, error: inventoryError } = await supabase
      .from("inventory")
      .upsert(
        {
          variant_id: variantId,
          stock: newStock,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "variant_id" },
      )
      .select()
      .single();

    if (inventoryError) throw new Error(inventoryError.message);

    // Registramos el movimiento
    const { error: movementError } = await supabase.from("inventory_movements").insert({
      variant_id: variantId,
      type: type,
      quantity: quantity, // La diferencia, no el stock final
      reference_id: referenceId,
    });

    if (movementError) throw new Error(movementError.message);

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
      createdAt: item.created_at,
    }));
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
