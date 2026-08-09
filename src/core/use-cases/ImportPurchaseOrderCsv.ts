import { IProductRepository } from "../domain/repositories/IProductRepository";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";
import { ProductWithDetails, ProductVariant } from "../domain/entities/Product";
import { generateProductCode, formatSKU } from "@/lib/sku";
import { PaymentInput } from "./RegisterPurchaseOrder";

export interface CsvImportRow {
  productName: string;
  category: string;
  brand: string;
  color: string;
  size: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  costEur: number;
  quantity: number;
}

export interface ImportPurchaseOrderCsvInput {
  collectionId: string;
  supplier: string;
  orderDate: string;
  exchangeRate: number;
  shippingEur: number | null;
  notes: string | null;
  rows: CsvImportRow[];
  payments?: PaymentInput[];
}

export interface ImportPurchaseOrderCsvResult {
  success: boolean;
  order?: PurchaseOrderWithItems;
  validationErrors?: string[];
  error?: string;
}

function stripAccents(str: string) {
  return str.normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

function normalize(str: string) {
  return stripAccents(str.toLowerCase()).trim();
}

export class ImportPurchaseOrderCsv {
  private categoryMap = new Map<string, { id: string; name: string; code?: string | null }>();
  private colorMap = new Map<string, { id: string; name: string }>();
  private existingProductMap = new Map<string, ProductWithDetails>();
  private skuToProductMap = new Map<string, string>();
  private createdProductIds: string[] = [];
  private createdVariantIds: string[] = [];

  constructor(
    private productRepo: IProductRepository,
    private collectionRepo: ICollectionRepository,
  ) {}

  async execute(input: ImportPurchaseOrderCsvInput): Promise<ImportPurchaseOrderCsvResult> {
    const { rows } = input;

    if (!rows || rows.length === 0) {
      return { success: false, error: "El archivo CSV está vacío." };
    }

    this.createdProductIds = [];
    this.createdVariantIds = [];

    try {
      await this.prepareContext();

      const validationErrors = await this.validateRows(rows);
      if (validationErrors.length > 0) {
        return { success: false, validationErrors };
      }

      const productGroups = this.groupRowsByProduct(rows);
      const orderItems: { variantId: string; quantityOrdered: number; costEur: number }[] = [];

      for (const [productKey, productRows] of productGroups) {
        const productId = await this.getOrCreateProduct(productKey, productRows[0]);
        await this.processProductVariants(
          productId,
          productKey,
          productRows,
          orderItems,
          input.exchangeRate,
        );
      }

      const description = `Pago de productos (CSV) - Pedido a ${input.supplier || "Proveedor"} - Colección ${input.collectionId.slice(0, 8)}`;

      const order = await this.collectionRepo.createPurchaseOrderFull({
        collectionId: input.collectionId,
        supplier: input.supplier || null,
        orderDate: input.orderDate,
        exchangeRate: input.exchangeRate,
        shippingEur: input.shippingEur ?? null,
        notes: input.notes || "Importado desde CSV",
        items: orderItems,
        payments: input.payments?.map((payment) => ({ ...payment, description })),
      });

      // Now that the order row exists, tag the catalog entries it created —
      // the FK on created_via_purchase_order_id can't be set before this point.
      if (this.createdProductIds.length > 0 || this.createdVariantIds.length > 0) {
        await this.productRepo.tagCreatedViaPurchaseOrder(order.id, {
          productIds: this.createdProductIds,
          variantIds: this.createdVariantIds,
        });
      }

      return { success: true, order };
    } catch (error) {
      await this.rollbackCreatedCatalogEntries();
      return {
        success: false,
        error: error instanceof Error ? error.message : "Error desconocido al importar.",
      };
    }
  }

  /**
   * The order+items+payments write is one atomic RPC call, so the only way
   * this import can fail "halfway" is if the catalog (products/variants)
   * created above already landed before that call throws. Undo just those.
   */
  private async rollbackCreatedCatalogEntries() {
    if (this.createdVariantIds.length > 0) {
      await this.productRepo.deleteProductVariants(this.createdVariantIds);
    }
    for (const productId of this.createdProductIds) {
      await this.productRepo.deleteProduct(productId);
    }
  }

  private async prepareContext() {
    const [categories, colors, allExistingProducts] = await Promise.all([
      this.productRepo.getAllCategories(),
      this.productRepo.getAllColors(),
      this.productRepo.getAllProducts(),
    ]);

    this.categoryMap = new Map(categories.map((c) => [normalize(c.name), c]));
    this.colorMap = new Map(colors.map((c) => [normalize(c.name), c]));
    this.existingProductMap = new Map(allExistingProducts.map((p) => [normalize(p.name), p]));

    this.skuToProductMap.clear();
    for (const p of allExistingProducts) {
      for (const v of p.variants) {
        if (v.sku) this.skuToProductMap.set(normalize(v.sku), p.name);
      }
    }
  }

  private async validateRows(rows: CsvImportRow[]): Promise<string[]> {
    const validationErrors: string[] = [];
    const internalDuplicates = new Map<string, number>();
    const productBrandMap = new Map<string, string>();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const productKey = normalize(row.productName);

      this.checkRowQuality(row, rowNum, validationErrors);
      this.checkInternalDuplicates(row, rowNum, productKey, internalDuplicates, validationErrors);
      this.checkBrandConsistency(row, rowNum, productKey, productBrandMap, validationErrors);
      this.checkExistence(row, rowNum, validationErrors);
      this.checkSkuConflicts(row, rowNum, productKey, validationErrors);
    }

    return validationErrors;
  }

  private checkRowQuality(row: CsvImportRow, rowNum: number, errors: string[]) {
    if (row.productName.trim().length < 3) {
      errors.push(`Fila ${rowNum}: El nombre "${row.productName}" es demasiado corto.`);
    }
    if (row.quantity <= 0) errors.push(`Fila ${rowNum}: La cantidad debe ser mayor a 0.`);
    if (row.price <= 0) errors.push(`Fila ${rowNum}: El precio debe ser mayor a 0.`);
    if (row.costEur <= 0) errors.push(`Fila ${rowNum}: El costo debe ser mayor a 0.`);
  }

  private checkInternalDuplicates(
    row: CsvImportRow,
    rowNum: number,
    productKey: string,
    duplicates: Map<string, number>,
    errors: string[],
  ) {
    const variantKey = `${productKey}|${normalize(row.color)}|${normalize(row.size)}`;
    if (duplicates.has(variantKey)) {
      errors.push(
        `Fila ${rowNum}: Fila duplicada. La variante "${row.productName} (${row.color}) [${row.size}]" ya está en la fila ${duplicates.get(variantKey)}.`,
      );
    } else {
      duplicates.set(variantKey, rowNum);
    }
  }

  private checkBrandConsistency(
    row: CsvImportRow,
    rowNum: number,
    productKey: string,
    brandMap: Map<string, string>,
    errors: string[],
  ) {
    const brand = row.brand || "";
    if (brandMap.has(productKey) && brandMap.get(productKey) !== brand) {
      errors.push(
        `Fila ${rowNum}: Marca inconsistente para el producto "${row.productName}". Se esperaba "${brandMap.get(productKey)}".`,
      );
    } else {
      brandMap.set(productKey, brand);
    }
  }

  private checkExistence(row: CsvImportRow, rowNum: number, errors: string[]) {
    if (!this.categoryMap.has(normalize(row.category))) {
      errors.push(`Fila ${rowNum}: La categoría "${row.category}" no existe en el sistema.`);
    }
    if (!this.colorMap.has(normalize(row.color))) {
      errors.push(`Fila ${rowNum}: El color "${row.color}" no existe en el sistema.`);
    }
  }

  private checkSkuConflicts(
    row: CsvImportRow,
    rowNum: number,
    productKey: string,
    errors: string[],
  ) {
    if (row.sku) {
      const normSku = normalize(row.sku);
      const ownerName = this.skuToProductMap.get(normSku);
      if (ownerName && normalize(ownerName) !== productKey) {
        errors.push(
          `Fila ${rowNum}: El SKU "${row.sku}" ya está en uso por otro producto: "${ownerName}".`,
        );
      }
    }
  }

  private groupRowsByProduct(rows: CsvImportRow[]): Map<string, CsvImportRow[]> {
    const productGroups = new Map<string, CsvImportRow[]>();
    for (const row of rows) {
      const key = normalize(row.productName);
      if (!productGroups.has(key)) productGroups.set(key, []);
      productGroups.get(key)!.push(row);
    }
    return productGroups;
  }

  private async getOrCreateProduct(productKey: string, firstRow: CsvImportRow): Promise<string> {
    if (this.existingProductMap.has(productKey)) {
      return this.existingProductMap.get(productKey)!.id;
    }

    const categoryEntry = this.categoryMap.get(normalize(firstRow.category))!;
    const slug =
      normalize(firstRow.productName)
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
      "-" +
      Date.now();

    const newProduct = await this.productRepo.createProduct({
      name: firstRow.productName.trim(),
      slug,
      description: null,
      category: categoryEntry.name,
      categoryId: categoryEntry.id,
      brand: firstRow.brand || null,
      active: true,
    });

    this.createdProductIds.push(newProduct.id);
    this.existingProductMap.set(productKey, { ...newProduct, variants: [], images: [] });
    return newProduct.id;
  }

  private async processProductVariants(
    productId: string,
    productKey: string,
    productRows: CsvImportRow[],
    orderItems: { variantId: string; quantityOrdered: number; costEur: number }[],
    exchangeRate: number,
  ) {
    const existingVariants = this.existingProductMap.get(productKey)?.variants || [];

    const categoryEntry = this.categoryMap.get(normalize(productRows[0].category))!;
    const catCode =
      categoryEntry.code || stripAccents(categoryEntry.name).slice(0, 3).toUpperCase();
    const productCode = generateProductCode();

    const variantsByColorSize = new Map<
      string,
      { variant: Omit<ProductVariant, "id" | "createdAt" | "updatedAt">; rows: CsvImportRow[] }
    >();

    for (const row of productRows) {
      const colorEntry = this.colorMap.get(normalize(row.color))!;
      const variantKey = `${normalize(colorEntry.name)}|${normalize(row.size || "")}`;

      const existing = existingVariants.find(
        (v: ProductVariant) =>
          normalize(v.color || "") === normalize(colorEntry.name) &&
          normalize(v.size || "") === normalize(row.size || ""),
      );

      if (existing) {
        orderItems.push({
          variantId: existing.id,
          quantityOrdered: row.quantity,
          costEur: row.costEur,
        });
      } else if (variantsByColorSize.has(variantKey)) {
        variantsByColorSize.get(variantKey)!.rows.push(row);
      } else {
        const sku =
          row.sku?.trim() || formatSKU(catCode, productCode, colorEntry.name, row.size || "");
        variantsByColorSize.set(variantKey, {
          variant: {
            productId,
            sku,
            price: row.price,
            compareAtPrice: row.compareAtPrice,
            color: colorEntry.name,
            colorId: colorEntry.id,
            size: row.size || null,
            costEur: row.costEur,
            shippingEur: 0,
            exchangeRate,
            costPriceBs: row.costEur * exchangeRate,
          },
          rows: [row],
        });
      }
    }

    if (variantsByColorSize.size > 0) {
      const batch = Array.from(variantsByColorSize.values());
      const createdVariants = await this.productRepo.createProductVariants(
        batch.map((b) => b.variant),
      );
      this.createdVariantIds.push(...createdVariants.map((v) => v.id));
      createdVariants.forEach((cv, idx) => {
        batch[idx].rows.forEach((r) =>
          orderItems.push({ variantId: cv.id, quantityOrdered: r.quantity, costEur: r.costEur }),
        );
      });
    }
  }
}
