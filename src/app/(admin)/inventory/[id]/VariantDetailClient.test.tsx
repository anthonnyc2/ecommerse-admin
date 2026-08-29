import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import VariantDetailClient from "./VariantDetailClient";
import { VariantDetail } from "@/core/domain/entities/Inventory";

vi.mock("@/components/Breadcrumbs", () => ({
  default: () => <div data-testid="breadcrumbs" />,
}));

const baseDetail: VariantDetail = {
  variantId: "variant-1",
  stock: 10,
  variantData: {
    id: "variant-1",
    sku: "SKU-001",
    size: "M",
    color: "Negro",
    price: 100,
    compareAtPrice: null,
  },
  productData: {
    id: "product-1",
    name: "Vestido de Prueba",
    category: "Vestidos",
    slug: "vestido-de-prueba",
    imageUrl: null,
  },
  movements: [
    { id: "mov-restock", variantId: "variant-1", type: "RESTOCK", quantity: 5 },
    { id: "mov-sale", variantId: "variant-1", type: "SALE", quantity: 2 },
    { id: "mov-return", variantId: "variant-1", type: "RETURN", quantity: 1 },
    {
      id: "mov-adjustment-negative",
      variantId: "variant-1",
      type: "ADJUSTMENT",
      quantity: 3,
      adjustmentReason: "LOSS",
    },
    { id: "mov-adjustment-positive", variantId: "variant-1", type: "ADJUSTMENT", quantity: 4 },
  ],
};

const INCREASE_CLASS = "text-green-600";
const DECREASE_CLASS = "text-red-600";

describe("VariantDetailClient - Historial de Movimientos", () => {
  it("muestra signo y color correctos según la dirección real del movimiento", () => {
    render(<VariantDetailClient detail={baseDetail} />);

    // RESTOCK: siempre incrementa stock -> "+" verde
    const restockAmount = screen.getByText("+5");
    expect(restockAmount).toHaveClass(INCREASE_CLASS);

    // SALE: siempre reduce stock -> "-" rojo, aunque quantity venga sin signo desde la DB
    const saleAmount = screen.getByText("-2");
    expect(saleAmount).toHaveClass(DECREASE_CLASS);

    // RETURN: siempre incrementa stock -> "+" verde
    const returnAmount = screen.getByText("+1");
    expect(returnAmount).toHaveClass(INCREASE_CLASS);

    // ADJUSTMENT con motivo de merma (LOSS/DAMAGE/THEFT/CORRECTION negativo): "-" rojo
    const negativeAdjustmentAmount = screen.getByText("-3");
    expect(negativeAdjustmentAmount).toHaveClass(DECREASE_CLASS);

    // ADJUSTMENT sin motivo (corrección al alza): "+" verde
    const positiveAdjustmentAmount = screen.getByText("+4");
    expect(positiveAdjustmentAmount).toHaveClass(INCREASE_CLASS);
  });
});

describe("VariantDetailClient - Permisos de employee", () => {
  it("no muestra las acciones de inventario cuando canManageStock es false", () => {
    render(<VariantDetailClient detail={baseDetail} canManageStock={false} />);

    expect(screen.queryByRole("button", { name: /Ingresar Mercadería/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ajuste Manual/i })).not.toBeInTheDocument();
  });

  it("muestra las acciones de inventario por defecto (canManageStock=true)", () => {
    render(<VariantDetailClient detail={baseDetail} />);

    expect(screen.getByRole("button", { name: /Ingresar Mercadería/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ajuste Manual/i })).toBeInTheDocument();
  });
});
