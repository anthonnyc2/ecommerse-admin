import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import CatalogPrintClient from "./CatalogPrintClient";
import { PublicProductWithDetails } from "@/core/domain/entities/Product";
import React from "react";

const PRINT_BUTTON_LABEL = "Imprimir / Guardar PDF";
const FIXED_DATE = "2024-01-01";

// Mock de next/image — no necesitamos optimizar en el test
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

// Mock de next/navigation — sólo necesitamos useRouter
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// Mock del ícono — simplificamos a un <span>
vi.mock("@heroicons/react/24/outline", () => ({
  PrinterIcon: () => <span data-testid="printer-icon" />,
}));

// Mock de Breadcrumbs — no es lo que estamos probando
vi.mock("@/components/Breadcrumbs", () => ({
  default: () => <div data-testid="breadcrumbs" />,
}));

// Mock del helper de imágenes — controlamos cuándo "termina" de cargar
vi.mock("@/lib/utils/images", () => ({
  ensureImagesLoaded: vi.fn(() => Promise.resolve()),
}));

import { ensureImagesLoaded } from "@/lib/utils/images";

const mockProduct: PublicProductWithDetails = {
  id: "p1",
  name: "Producto Test",
  slug: "producto-test",
  description: null,
  category: "Cat",
  categoryId: null,
  categoryCode: "CAT",
  brand: null,
  active: true,
  createdAt: FIXED_DATE,
  updatedAt: FIXED_DATE,
  images: [
    {
      id: "i1",
      productId: "p1",
      url: "http://example.com/img.webp",
      position: 1,
      color: null,
      colorId: null,
      createdAt: FIXED_DATE,
    },
  ],
  variants: [
    {
      id: "v1",
      productId: "p1",
      sku: "CAT-001-M",
      price: 100,
      compareAtPrice: null,
      color: "Rojo",
      colorId: null,
      size: "M",
      stock: 5,
      createdAt: FIXED_DATE,
      updatedAt: FIXED_DATE,
    },
  ],
};

const mockFilters = { categories: ["Cat"], colors: ["Rojo"], sizes: ["M"] };
const mockCurrentFilters = { category: "", color: "", size: "" };

describe("CatalogPrintClient — botón Imprimir / Guardar PDF", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (ensureImagesLoaded as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    window.print = vi.fn();
  });

  it("se muestra habilitado con el texto original cuando no hay carga en curso", () => {
    render(
      <CatalogPrintClient
        products={[mockProduct]}
        filters={mockFilters}
        currentFilters={mockCurrentFilters}
      />,
    );

    const button = screen.getByRole("button", { name: new RegExp(PRINT_BUTTON_LABEL, "i") });
    expect(button).toBeEnabled();
  });

  it("se deshabilita y muestra estado de carga mientras se pre-cargan las imágenes", async () => {
    let resolveLoad: () => void = () => {};
    (ensureImagesLoaded as ReturnType<typeof vi.fn>).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveLoad = resolve;
        }),
    );

    render(
      <CatalogPrintClient
        products={[mockProduct]}
        filters={mockFilters}
        currentFilters={mockCurrentFilters}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: new RegExp(PRINT_BUTTON_LABEL, "i") }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: new RegExp(PRINT_BUTTON_LABEL, "i") }),
      ).toBeDisabled();
    });

    resolveLoad();
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: new RegExp(PRINT_BUTTON_LABEL, "i") }),
      ).toBeEnabled();
    });
  });

  it("llama a window.print una vez que las imágenes terminaron de cargar", async () => {
    render(
      <CatalogPrintClient
        products={[mockProduct]}
        filters={mockFilters}
        currentFilters={mockCurrentFilters}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: new RegExp(PRINT_BUTTON_LABEL, "i") }));

    await waitFor(() => {
      expect(window.print).toHaveBeenCalledTimes(1);
      expect(ensureImagesLoaded).toHaveBeenCalledTimes(1);
    });
  });

  it("vuelve a habilitarse incluso si la precarga falla", async () => {
    (ensureImagesLoaded as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("boom"));

    render(
      <CatalogPrintClient
        products={[mockProduct]}
        filters={mockFilters}
        currentFilters={mockCurrentFilters}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: new RegExp(PRINT_BUTTON_LABEL, "i") }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: new RegExp(PRINT_BUTTON_LABEL, "i") }),
      ).toBeEnabled();
    });
  });
});
