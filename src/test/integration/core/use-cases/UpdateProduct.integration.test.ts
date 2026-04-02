import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { UpdateProduct } from "@/core/use-cases/UpdateProduct";

// Setup Supabase Client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("UpdateProduct Integration Test", () => {
  const productRepo = new SupabaseProductRepository(supabase);
  const updateProduct = new UpdateProduct(productRepo);

  async function setupTestData() {
    // 1. Create Category
    const category = await productRepo.createCategory({
      name: `Cat Updt ${Date.now()}`,
      slug: `cat-updt-${Date.now()}`,
      code: `U${Date.now().toString().slice(-2)}`,
    });

    // 2. Create Product
    const product = await productRepo.createProduct({
      name: "Original Name",
      slug: `original-slug-${Date.now()}`,
      description: "Original Description",
      brand: "Original Brand",
      category: category.name,
      categoryId: category.id,
      active: true,
    });

    return {
      categoryId: category.id,
      productId: product.id,
    };
  }

  async function cleanupTestData(ctx: Awaited<ReturnType<typeof setupTestData>>) {
    if (!ctx) return;
    await supabase.from("products").delete().eq("id", ctx.productId);
    await productRepo.deleteCategory(ctx.categoryId);
  }

  it("debería actualizar los metadatos básicos (nombre, marca, descripción)", async () => {
    const ctx = await setupTestData();
    try {
      const updated = await updateProduct.execute(ctx.productId, {
        name: "New Name",
        brand: "New Brand",
        description: "New Description",
      });

      expect(updated.name).toBe("New Name");
      expect(updated.brand).toBe("New Brand");
      expect(updated.description).toBe("New Description");

      // Verificar en DB directamente
      const { data } = await supabase.from("products").select("*").eq("id", ctx.productId).single();
      expect(data).toBeDefined();
      expect(data!.name).toBe("New Name");
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería cambiar el estado de activación (active: false)", async () => {
    const ctx = await setupTestData();
    try {
      // Inactivar
      const updated = await updateProduct.execute(ctx.productId, {
        active: false,
      });
      expect(updated.active).toBe(false);

      // Verificar en DB directamente
      const { data } = await supabase
        .from("products")
        .select("active")
        .eq("id", ctx.productId)
        .single();
      expect(data).toBeDefined();
      expect(data!.active).toBe(false);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería permitir cambiar la categoría del producto", async () => {
    const ctx = await setupTestData();

    // Crear una segunda categoría
    const newCategory = await productRepo.createCategory({
      name: "New Cat",
      slug: "new-cat",
      code: `N${Date.now().toString().slice(-2)}`,
    });

    try {
      const updated = await updateProduct.execute(ctx.productId, {
        categoryId: newCategory.id,
        category: newCategory.name,
      });

      expect(updated.categoryId).toBe(newCategory.id);
      expect(updated.category).toBe(newCategory.name);
    } finally {
      await cleanupTestData(ctx);
      await productRepo.deleteCategory(newCategory.id);
    }
  });
});
