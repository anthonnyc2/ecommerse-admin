import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseProductRepository } from "../../../infrastructure/supabase/SupabaseProductRepository";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("SupabaseProductRepository Integration (Catálogo & Productos)", () => {
  let repository: SupabaseProductRepository;

  beforeAll(() => {
    repository = new SupabaseProductRepository(supabase);
  });

  async function setupTestData() {
    const suffix = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // 1. Categoría
    const { data: category } = await supabase
      .from("categories")
      .insert({
        name: `Cat-${suffix}`,
        slug: `cat-${suffix}`,
        code: `C${suffix.slice(-4)}`,
      })
      .select()
      .single();

    // 2. Color
    const { data: color } = await supabase
      .from("colors")
      .insert({
        name: `Color-${suffix}`,
        hex_code: "#123456",
      })
      .select()
      .single();

    // 3. Productos (Uno activo con stock, otro sin stock)
    const activeProd = await repository.createProduct({
      name: `Active-${suffix}`,
      slug: `active-${suffix}`,
      categoryId: category.id,
      category: category.name,
      active: true,
      brand: "Test",
      description: "Desc",
    });

    const inactiveProd = await repository.createProduct({
      name: `Inactive-${suffix}`,
      slug: `inactive-${suffix}`,
      categoryId: category.id,
      category: category.name,
      active: false,
      brand: "Test",
      description: "Desc",
    });

    // 4. Variantes
    const [v1, v2] = await repository.createProductVariants([
      {
        productId: activeProd.id,
        sku: `SKU1-${suffix}`,
        color: color.name,
        colorId: color.id,
        size: `SizeM-${suffix}`,
        price: 150,
        compareAtPrice: null,
        costEur: 10,
        shippingEur: 0,
        exchangeRate: 1,
        costPriceBs: 10,
      },
      {
        productId: activeProd.id,
        sku: `SKU2-${suffix}`,
        color: "Rojo",
        colorId: null,
        size: `SizeL-${suffix}`,
        price: 250,
        compareAtPrice: null,
        costEur: 10,
        shippingEur: 0,
        exchangeRate: 1,
        costPriceBs: 10,
      },
    ]);

    // 5. Stock: v1 tiene 10, v2 tiene 0
    await supabase.from("inventory").insert([
      { variant_id: v1.id, stock: 10 },
      { variant_id: v2.id, stock: 0 },
    ]);

    return {
      categoryId: category.id,
      colorId: color.id,
      activeProdId: activeProd.id,
      inactiveProdId: inactiveProd.id,
      v1Id: v1.id,
      v2Id: v2.id,
      suffix,
    };
  }

  async function cleanupTestData(ctx: Awaited<ReturnType<typeof setupTestData>>) {
    await supabase.from("inventory").delete().in("variant_id", [ctx.v1Id, ctx.v2Id]);
    await supabase.from("product_variants").delete().in("id", [ctx.v1Id, ctx.v2Id]);
    await supabase.from("products").delete().in("id", [ctx.activeProdId, ctx.inactiveProdId]);
    await supabase.from("categories").delete().eq("id", ctx.categoryId);
    await supabase.from("colors").delete().eq("id", ctx.colorId);
  }

  describe("Filtrado de Catálogo (getCatalogProducts)", () => {
    it("debería ocultar productos sin stock o inactivos", async () => {
      const ctx = await setupTestData();
      try {
        const result = await repository.getCatalogProducts({ limit: 100 });

        const activeIds = result.products.map((p) => p.id);

        expect(activeIds).toContain(ctx.activeProdId);
        expect(activeIds).not.toContain(ctx.inactiveProdId);

        // El producto activo tiene 2 variantes, pero v2 tiene stock 0.
        // El catálogo debería mostrar solo variantes con stock > 0.
        const activeProdResult = result.products.find((p) => p.id === ctx.activeProdId);
        expect(activeProdResult?.variants).toHaveLength(1);
        expect(activeProdResult?.variants[0].id).toBe(ctx.v1Id);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería filtrar por categoría, color y talla", async () => {
      const ctx = await setupTestData();
      try {
        // 1. Categoría
        const resCat = await repository.getCatalogProducts({ category: [`Cat-${ctx.suffix}`] });
        expect(resCat.products).toHaveLength(1);

        // 2. Color
        const resColor = await repository.getCatalogProducts({ colors: [`Color-${ctx.suffix}`] });
        expect(resColor.products).toHaveLength(1);

        // 3. Talla (Size)
        const resSize = await repository.getCatalogProducts({ sizes: [`SizeM-${ctx.suffix}`] });
        expect(resSize.products.some((p) => p.id === ctx.activeProdId)).toBe(true);

        const resSizeEmpty = await repository.getCatalogProducts({ sizes: ["XXL-FAKE"] });
        expect(resSizeEmpty.products.some((p) => p.id === ctx.activeProdId)).toBe(false);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería filtrar por rango de precio", async () => {
      const ctx = await setupTestData();
      try {
        const resPriceOk = await repository.getCatalogProducts({ minPrice: 100, maxPrice: 200 });
        expect(resPriceOk.products.some((p) => p.id === ctx.activeProdId)).toBe(true);

        const resPriceFail = await repository.getCatalogProducts({ minPrice: 300 });
        expect(resPriceFail.products.some((p) => p.id === ctx.activeProdId)).toBe(false);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería ordenar por precio (Post-processing JS)", async () => {
      const ctx = await setupTestData();
      // Agregamos stock a v2 para que salga
      await supabase.from("inventory").update({ stock: 5 }).eq("variant_id", ctx.v2Id);

      try {
        // v1 (150), v2 (250)
        const resAsc = await repository.getCatalogProducts({}, "price-asc");
        // Not easy to test order if there are other seeded products,
        // let's just check the ones we created in isolation.
        const myProd = resAsc.products.find((p) => p.id === ctx.activeProdId);
        expect(myProd?.variants[0].price).toBe(150); // Mínimo precio primero
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });

  describe("Generador de Filtros (getCatalogFilters)", () => {
    it("debería devolver solo filtros con stock real y activos", async () => {
      const ctx = await setupTestData();
      try {
        const filters = await repository.getCatalogFilters();
        expect(filters.categories).toContain(`Cat-${ctx.suffix}`);
        expect(filters.colors).toContain(`Color-${ctx.suffix}`);
        expect(filters.sizes).toContain(`SizeM-${ctx.suffix}`);

        // v2 (Talla SizeL-...) tiene 0 stock inicialmente, no debería estar en filtros
        expect(filters.sizes).not.toContain(`SizeL-${ctx.suffix}`);
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });

  describe("Listado Admin (getPaginatedProducts)", () => {
    it("debería excluir productos sin una variante del color filtrado", async () => {
      const ctx = await setupTestData();
      try {
        // El producto de prueba tiene 2 variantes: una del color único generado
        // (v1) y otra "Rojo" (v2). Filtrar por el color único no debe devolver
        // ningún otro producto de la base real (el nombre es irrepetible), y
        // el array de variantes del producto encontrado debe incluir solo v1.
        const result = await repository.getPaginatedProducts({
          page: 1,
          limit: 50,
          color: `Color-${ctx.suffix}`,
        });

        expect(result.products.map((p) => p.id)).toEqual([ctx.activeProdId]);
        expect(result.total).toBe(1);
        expect(result.products[0].variants).toHaveLength(1);
        expect(result.products[0].variants[0].id).toBe(ctx.v1Id);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("sin filtro de color debería devolver el producto con todas sus variantes", async () => {
      const ctx = await setupTestData();
      try {
        const result = await repository.getPaginatedProducts({
          page: 1,
          limit: 50,
          category: `Cat-${ctx.suffix}`,
          status: "active",
        });

        expect(result.products.map((p) => p.id)).toEqual([ctx.activeProdId]);
        expect(result.products[0].variants).toHaveLength(2);
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });

  describe("Gestión de Medios & Admin", () => {
    it("debería fallar al duplicar un SKU durante updateVariant", async () => {
      const ctx = await setupTestData();
      try {
        const otherVariant = await repository.createProductVariants([
          {
            productId: ctx.activeProdId,
            sku: "EXISTING-SKU",
            price: 10,
            compareAtPrice: null,
            color: "Test",
            colorId: null,
            size: "Test",
            costEur: 1,
            shippingEur: 0,
            exchangeRate: 1,
            costPriceBs: 1,
          },
        ]);

        await expect(repository.updateVariant(ctx.v1Id, { sku: "EXISTING-SKU" })).rejects.toThrow(
          /ya está siendo usado/,
        );

        await supabase.from("product_variants").delete().eq("id", otherVariant[0].id);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería sincronizar imágenes limpiando huérfanos (Simulado)", async () => {
      const ctx = await setupTestData();
      try {
        const imgUrl = "https://example.com/test-img.jpg";
        const images = await repository.syncProductImages(ctx.activeProdId, [
          { url: imgUrl, position: 0, color: null, colorId: null },
        ]);
        expect(images).toHaveLength(1);
        expect(images[0].url).toBe(imgUrl);

        const { count } = await supabase
          .from("product_images")
          .select("*", { count: "exact" })
          .eq("product_id", ctx.activeProdId);
        expect(count).toBe(1);

        // Clear images
        await repository.syncProductImages(ctx.activeProdId, []);
        const { count: countEmpty } = await supabase
          .from("product_images")
          .select("*", { count: "exact" })
          .eq("product_id", ctx.activeProdId);
        expect(countEmpty).toBe(0);
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });
});
