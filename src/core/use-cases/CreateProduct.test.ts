import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateProduct } from "./CreateProduct";
import { IProductRepository } from "../domain/repositories/IProductRepository";
import { Product, ProductVariant, ProductImage } from "../domain/entities/Product";

describe("CreateProduct Use Case", () => {
  let createProduct: CreateProduct;
  let mockProductRepo: IProductRepository;

  beforeEach(() => {
    mockProductRepo = {
      createProduct: vi.fn(),
      createProductVariants: vi.fn(),
      createProductImages: vi.fn(),
    } as unknown as IProductRepository;

    createProduct = new CreateProduct(mockProductRepo);
  });

  const validProductData: Omit<Product, "id" | "createdAt" | "updatedAt"> = {
    name: "Test Product",
    slug: "test-product",
    description: "Test Description",
    categoryId: "cat_1",
    category: "Test Category",
    brand: "Test Brand",
    active: true,
  };

  const validVariantsData: Omit<ProductVariant, "id" | "productId" | "createdAt" | "updatedAt">[] =
    [
      {
        sku: "TEST-SKU-1",
        price: 100,
        compareAtPrice: 120,
        color: "Red",
        colorId: "col_1",
        size: "M",
        costEur: 10,
        shippingEur: 2,
        exchangeRate: 1.1,
        costPriceBs: 110,
      },
    ];

  const validImagesData: Omit<ProductImage, "id" | "productId" | "createdAt">[] = [
    {
      url: "http://example.com/image.jpg",
      position: 1,
      color: "Red",
      colorId: "col_1",
    },
  ];

  it("debería lanzar un error si el nombre del producto es obligatorio", async () => {
    await expect(
      createProduct.execute({ ...validProductData, name: "" }, validVariantsData, validImagesData),
    ).rejects.toThrow("Product name is required");
  });

  it("debería lanzar un error si el slug del producto es obligatorio", async () => {
    await expect(
      createProduct.execute({ ...validProductData, slug: "" }, validVariantsData, validImagesData),
    ).rejects.toThrow("Product slug is required");
  });

  it("debería lanzar un error si no se proporcionan variantes", async () => {
    await expect(createProduct.execute(validProductData, [], validImagesData)).rejects.toThrow(
      "At least one variant must be provided",
    );
  });

  it("debería crear el producto con sus variantes e imágenes correctamente", async () => {
    const mockProduct: Product = {
      ...validProductData,
      id: "prod_1",
      createdAt: "2024-03-31T00:00:00Z",
      updatedAt: "2024-03-31T00:00:00Z",
    };
    const mockVariants: ProductVariant[] = [
      {
        ...validVariantsData[0],
        id: "var_1",
        productId: "prod_1",
        createdAt: "2024-03-31T00:00:00Z",
        updatedAt: "2024-03-31T00:00:00Z",
      },
    ];
    const mockImages: ProductImage[] = [
      {
        ...validImagesData[0],
        id: "img_1",
        productId: "prod_1",
        createdAt: "2024-03-31T00:00:00Z",
      },
    ];

    vi.mocked(mockProductRepo.createProduct).mockResolvedValue(mockProduct);
    vi.mocked(mockProductRepo.createProductVariants).mockResolvedValue(mockVariants);
    vi.mocked(mockProductRepo.createProductImages).mockResolvedValue(mockImages);

    const result = await createProduct.execute(
      validProductData,
      validVariantsData,
      validImagesData,
    );

    expect(result).toEqual({
      ...mockProduct,
      variants: mockVariants,
      images: mockImages,
    });

    expect(mockProductRepo.createProduct).toHaveBeenCalledWith(validProductData);
    expect(mockProductRepo.createProductVariants).toHaveBeenCalledWith([
      { ...validVariantsData[0], productId: "prod_1" },
    ]);
    expect(mockProductRepo.createProductImages).toHaveBeenCalledWith([
      { ...validImagesData[0], productId: "prod_1" },
    ]);
  });
});
