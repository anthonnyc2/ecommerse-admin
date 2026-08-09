import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  ImportPurchaseOrderCsv,
  ImportPurchaseOrderCsvInput,
  CsvImportRow,
} from "./ImportPurchaseOrderCsv";
import { IProductRepository } from "../domain/repositories/IProductRepository";
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";
import {
  Category,
  Color,
  ProductWithDetails,
  Product,
  ProductVariant,
} from "../domain/entities/Product";

describe("ImportPurchaseOrderCsv Unit Test", () => {
  let importUseCase: ImportPurchaseOrderCsv;
  let mockProductRepo: IProductRepository;
  let mockCollectionRepo: ICollectionRepository;

  const MOCK_CATEGORY_NAME = "Categoria Test";
  const MOCK_PRODUCT_LONG_NAME = "Product Long Name";
  const MOCK_PRODUCT_NAME_1 = "Producto 1";
  const MOCK_SKU_1 = "S1";

  beforeEach(() => {
    mockProductRepo = {
      getAllCategories: vi.fn().mockResolvedValue([]),
      getAllColors: vi.fn().mockResolvedValue([]),
      getAllProducts: vi.fn().mockResolvedValue([]),
      createProduct: vi.fn(),
      createProductVariants: vi.fn().mockResolvedValue([]),
      deleteProductVariants: vi.fn(),
      deleteProduct: vi.fn(),
      tagCreatedViaPurchaseOrder: vi.fn(),
    } as unknown as IProductRepository;

    mockCollectionRepo = {
      createPurchaseOrderFull: vi.fn(),
    } as unknown as ICollectionRepository;

    importUseCase = new ImportPurchaseOrderCsv(mockProductRepo, mockCollectionRepo);
  });

  const baseInput: ImportPurchaseOrderCsvInput = {
    collectionId: "coll_123",
    supplier: "Test Supplier",
    orderDate: "2026-04-01",
    exchangeRate: 8.5,
    shippingEur: 0,
    notes: "CSV Import",
    rows: [],
  };

  const mockCategory: Category = {
    id: "cat_1",
    name: MOCK_CATEGORY_NAME,
    slug: "cat-test",
    code: "TST",
  };
  const mockColor: Color = { id: "col_1", name: "Negro", hexCode: "#000000" };

  it("debería devolver error si el archivo CSV está vacío", async () => {
    const result = await importUseCase.execute({ ...baseInput, rows: [] });
    expect(result.success).toBe(false);
    expect(result.error).toBe("El archivo CSV está vacío.");
  });

  it("debería fallar si los datos de las filas son inválidos (nombre corto, cantidad <= 0)", async () => {
    const rows: CsvImportRow[] = [
      {
        productName: "A", // Corto
        category: "Cat",
        brand: "B",
        color: "C",
        size: "M",
        sku: "S1",
        price: 100,
        compareAtPrice: null,
        costEur: -10, // Inválido
        quantity: 0, // Inválido
      },
    ];

    const result = await importUseCase.execute({ ...baseInput, rows });

    expect(result.success).toBe(false);
    expect(result.validationErrors).toContain('Fila 2: El nombre "A" es demasiado corto.');
    expect(result.validationErrors).toContain("Fila 2: La cantidad debe ser mayor a 0.");
    expect(result.validationErrors).toContain("Fila 2: El costo debe ser mayor a 0.");
  });

  it("debería fallar si hay duplicados internos (mismo producto, color y talla)", async () => {
    vi.mocked(mockProductRepo.getAllCategories).mockResolvedValue([mockCategory]);
    vi.mocked(mockProductRepo.getAllColors).mockResolvedValue([mockColor]);

    const rows: CsvImportRow[] = [
      {
        productName: MOCK_PRODUCT_LONG_NAME,
        category: mockCategory.name,
        brand: "B1",
        color: mockColor.name,
        size: "M",
        sku: MOCK_SKU_1,
        price: 10,
        compareAtPrice: null,
        costEur: 5,
        quantity: 1,
      },
      {
        productName: MOCK_PRODUCT_LONG_NAME,
        category: mockCategory.name,
        brand: "B1",
        color: mockColor.name,
        size: "M",
        sku: MOCK_SKU_1,
        price: 10,
        compareAtPrice: null,
        costEur: 5,
        quantity: 1,
      },
    ];

    const result = await importUseCase.execute({ ...baseInput, rows });
    expect(result.success).toBe(false);
    expect(result.validationErrors?.[0]).toContain("Fila duplicada");
  });

  it("debería fallar si la categoría o el color no existen", async () => {
    vi.mocked(mockProductRepo.getAllCategories).mockResolvedValue([mockCategory]);
    // No mockeamos colores para que falle

    const rows: CsvImportRow[] = [
      {
        productName: MOCK_PRODUCT_NAME_1,
        category: "Categoria Test", // Existe
        brand: "Marca",
        color: "Azul", // NO existe
        size: "M",
        sku: MOCK_SKU_1,
        price: 10,
        compareAtPrice: null,
        costEur: 5,
        quantity: 1,
      },
    ];

    const result = await importUseCase.execute({ ...baseInput, rows });
    expect(result.success).toBe(false);
    expect(result.validationErrors).toContain('Fila 2: El color "Azul" no existe en el sistema.');
  });

  it("debería fallar si hay conflicto de SKU con variantes existentes de otro producto", async () => {
    vi.mocked(mockProductRepo.getAllCategories).mockResolvedValue([mockCategory]);
    vi.mocked(mockProductRepo.getAllColors).mockResolvedValue([mockColor]);

    // Producto existente con SKU "S1"
    const existingProduct = {
      id: "p_ext",
      name: "Otro Producto",
      variants: [{ id: "v_ext", sku: "S1" }],
    } as unknown as ProductWithDetails;

    vi.mocked(mockProductRepo.getAllProducts).mockResolvedValue([existingProduct]);

    const rows: CsvImportRow[] = [
      {
        productName: "Nuevo Producto",
        category: MOCK_CATEGORY_NAME,
        brand: "Marca",
        color: "Negro",
        size: "M",
        sku: "S1", // Conflicto
        price: 10,
        compareAtPrice: null,
        costEur: 5,
        quantity: 1,
      },
    ];

    const result = await importUseCase.execute({ ...baseInput, rows });
    expect(result.success).toBe(false);
    expect(result.validationErrors?.[0]).toContain(
      'SKU "S1" ya está en uso por otro producto: "Otro Producto"',
    );
  });

  it("debería importar correctamente creando producto y variantes nuevas, taggeadas con el id del pedido", async () => {
    vi.mocked(mockProductRepo.getAllCategories).mockResolvedValue([mockCategory]);
    vi.mocked(mockProductRepo.getAllColors).mockResolvedValue([mockColor]);

    const newProduct = { id: "new_p_1", name: MOCK_PRODUCT_NAME_1 } as Product;
    vi.mocked(mockProductRepo.createProduct).mockResolvedValue(newProduct);

    const newVariant = { id: "new_v_1", sku: "S1", color: "Negro", size: "M" } as ProductVariant;
    vi.mocked(mockProductRepo.createProductVariants).mockResolvedValue([newVariant]);

    const savedOrder = {
      id: "order_1",
      items: [{ variantId: "new_v_1", productName: MOCK_PRODUCT_NAME_1 }],
    } as unknown as PurchaseOrderWithItems;
    vi.mocked(mockCollectionRepo.createPurchaseOrderFull).mockResolvedValue(savedOrder);

    const rows: CsvImportRow[] = [
      {
        productName: MOCK_PRODUCT_NAME_1,
        category: MOCK_CATEGORY_NAME,
        brand: "Marca",
        color: "Negro",
        size: "M",
        sku: MOCK_SKU_1,
        price: 100,
        compareAtPrice: null,
        costEur: 50,
        quantity: 10,
      },
    ];

    const result = await importUseCase.execute({
      ...baseInput,
      rows,
      // 10 piezas * 50 EUR * 8.5 rate = 4250 BOB
      payments: [{ accountId: "acc_1", amount: 4250, currency: "BOB", exchangeRate: 8.5 }],
    });

    expect(result.success).toBe(true);
    expect(mockProductRepo.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ name: MOCK_PRODUCT_NAME_1 }),
    );
    expect(mockProductRepo.createProductVariants).toHaveBeenCalled();

    expect(mockCollectionRepo.createPurchaseOrderFull).toHaveBeenCalledWith(
      expect.objectContaining({
        payments: [
          expect.objectContaining({
            accountId: "acc_1",
            amount: 4250,
            description: expect.any(String),
          }),
        ],
      }),
    );

    // El tagueo de procedencia solo puede pasar DESPUÉS de que el pedido ya existe (FK).
    expect(mockProductRepo.tagCreatedViaPurchaseOrder).toHaveBeenCalledWith("order_1", {
      productIds: ["new_p_1"],
      variantIds: ["new_v_1"],
    });
  });

  it("debería eliminar el producto y la variante recién creados si el registro atómico del pedido falla", async () => {
    vi.mocked(mockProductRepo.getAllCategories).mockResolvedValue([mockCategory]);
    vi.mocked(mockProductRepo.getAllColors).mockResolvedValue([mockColor]);
    vi.mocked(mockProductRepo.createProduct).mockResolvedValue({ id: "p1" } as Product);
    vi.mocked(mockProductRepo.createProductVariants).mockResolvedValue([
      { id: "v1" } as ProductVariant,
    ]);

    // Fallo atómico (ej. fondos insuficientes) dentro de create_purchase_order_full
    vi.mocked(mockCollectionRepo.createPurchaseOrderFull).mockRejectedValue(
      new Error("Fondos insuficientes"),
    );

    const rows: CsvImportRow[] = [
      {
        productName: MOCK_PRODUCT_LONG_NAME,
        category: MOCK_CATEGORY_NAME,
        brand: "B",
        color: "Negro",
        size: "M",
        sku: MOCK_SKU_1,
        price: 10,
        compareAtPrice: null,
        costEur: 5,
        quantity: 1,
      },
    ];

    const result = await importUseCase.execute({
      ...baseInput,
      rows,
      // 1 pieza * 5 EUR * 8.5 rate = 42.5 BOB
      payments: [{ accountId: "acc_1", amount: 42.5, currency: "BOB", exchangeRate: 8.5 }],
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Fondos insuficientes");

    // VERIFICACIÓN DEL ROLLBACK: se borran las filas de catálogo creadas en esta llamada
    expect(mockProductRepo.deleteProductVariants).toHaveBeenCalledWith(["v1"]);
    expect(mockProductRepo.deleteProduct).toHaveBeenCalledWith("p1");
  });
});
