import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ProductsClient from "./ProductsClient";
import { ProductWithDetails } from "@/core/domain/entities/Product";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/products",
}));

function makeProduct(id: string, color: string): ProductWithDetails {
  return {
    id,
    name: `Producto ${id}`,
    slug: `producto-${id}`,
    description: null,
    category: null,
    brand: null,
    active: true,
    variants: [
      {
        id: `${id}-v1`,
        productId: id,
        sku: `SKU-${id}`,
        price: 100,
        compareAtPrice: null,
        color,
        size: "M",
        costEur: 0,
        shippingEur: 0,
        exchangeRate: 0,
        costPriceBs: 0,
      },
    ],
    images: [],
  };
}

describe("ProductsClient", () => {
  it("shows every color passed via props, not just colors present on the current page of products", () => {
    // Only 1 product/color is on the current (paginated) page, but the full
    // catalog has more colors available across all products.
    const products = [makeProduct("1", "NEGRO")];
    const colors = ["AZUL", "NEGRO", "ROJO", "VERDE"];

    render(
      <ProductsClient
        products={products}
        total={1}
        currentPage={1}
        search=""
        category=""
        color=""
        sortBy="name"
        itemsPerPage={10}
        stockMap={new Map()}
        categories={[]}
        colors={colors}
      />,
    );

    const colorLabel = screen.getByText("Color");
    const colorSelect = colorLabel.closest("div")!.querySelector("select")!;
    const optionValues = Array.from(colorSelect.querySelectorAll("option")).map(
      (o) => o.textContent,
    );

    for (const color of colors) {
      expect(optionValues).toContain(color);
    }
  });
});
