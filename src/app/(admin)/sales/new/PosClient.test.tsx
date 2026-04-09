import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import PosClient from "./PosClient";
import { PAYMENT_METHODS } from "@/lib/sales-constants";
import { Variant as ProductVariantSearch } from "@/components/ProductSearch";
import React from "react";

// Mock de Breadcrumbs
vi.mock("@/components/Breadcrumbs", () => ({
  default: () => <div data-testid="breadcrumbs" />,
}));

const MOCK_ADD_PRODUCT_ID = "mock-add-product";

// Mock de ProductSearch para simular selección
vi.mock("@/components/ProductSearch", () => ({
  default: ({ onSelect, id }: { onSelect: (v: ProductVariantSearch) => void; id: string }) => (
    <button
      id={id}
      data-testid={MOCK_ADD_PRODUCT_ID}
      onClick={() =>
        onSelect({
          variantId: "v1",
          productId: "p1",
          name: "Producto Test",
          sku: "TEST-001",
          price: 100,
          compareAtPrice: null,
          stock: 5,
          imageUrl: null,
          color: "Rojo",
          size: "M",
        })
      }
    >
      Mock Add Product
    </button>
  ),
}));

// Mock de CustomerSearch
vi.mock("@/components/CustomerSearch", () => ({
  default: ({ onSelect, id }: { onSelect: (v: string) => void; id: string }) => (
    <select id={id} data-testid="mock-customer-select" onChange={(e) => onSelect(e.target.value)}>
      <option value="">Anónimo</option>
      <option value="c1">Juan Perez</option>
    </select>
  ),
}));

// Mock de CreateCustomerModal
vi.mock("@/components/CreateCustomerModal", () => ({
  default: () => <div data-testid="customer-modal" />,
}));

const mockCustomers = [{ id: "c1", name: "Juan Perez", phone: "77777777" }];

const mockVariants: ProductVariantSearch[] = [];

describe("PosClient Component", () => {
  type ActionState = { error?: string } | null | undefined;
  const mockAction = vi.fn<(prevState: ActionState, formData: FormData) => Promise<ActionState>>();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("debe mostrar el carrito vacío inicialmente y el botón Finalizar deshabilitado", () => {
    render(
      <PosClient customers={mockCustomers} availableVariants={mockVariants} action={mockAction} />,
    );

    expect(screen.getByText(/El carrito está vacío/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Finalizar/i })).toBeDisabled();
  });

  it("debe añadir un producto al carrito y actualizar el subtotal", () => {
    render(
      <PosClient customers={mockCustomers} availableVariants={mockVariants} action={mockAction} />,
    );

    const addButton = screen.getByTestId(MOCK_ADD_PRODUCT_ID);
    fireEvent.click(addButton);

    expect(screen.queryByText(/El carrito está vacío/i)).not.toBeInTheDocument();
    expect(screen.getByText("Producto Test (Rojo) [M]")).toBeInTheDocument();

    // Subtotal: 100
    expect(screen.getByLabelText("subtotal-value").textContent).toContain("100");
  });

  it("debe actualizar el total al aplicar descuento y envío", () => {
    render(
      <PosClient customers={mockCustomers} availableVariants={mockVariants} action={mockAction} />,
    );

    fireEvent.click(screen.getByTestId(MOCK_ADD_PRODUCT_ID));

    const discountInput = screen.getByLabelText("discount-input");
    const shippingInput = screen.getByLabelText(/Costo de Envío \(Bs\.\)/i);

    fireEvent.change(discountInput, { target: { value: "10" } });
    fireEvent.change(shippingInput, { target: { value: "5" } });

    // Total: 100 - 10 + 5 = 95
    expect(screen.getByLabelText("total-value").textContent).toContain("95");
  });

  it("debe habilitar el botón Finalizar cuando el pago completo es asignado", async () => {
    render(
      <PosClient customers={mockCustomers} availableVariants={mockVariants} action={mockAction} />,
    );

    fireEvent.click(screen.getByTestId(MOCK_ADD_PRODUCT_ID));

    // Seleccionamos el primer método de pago (Efectivo)
    const paymentButton = screen.getByRole("button", { name: PAYMENT_METHODS[0] });
    fireEvent.click(paymentButton);

    expect(screen.getByRole("button", { name: /Finalizar/i })).toBeEnabled();
  });

  it("debe permitir venta a crédito con pago parcial", async () => {
    render(
      <PosClient customers={mockCustomers} availableVariants={mockVariants} action={mockAction} />,
    );

    fireEvent.click(screen.getByTestId(MOCK_ADD_PRODUCT_ID));

    const paymentButton = screen.getByRole("button", { name: PAYMENT_METHODS[0] });
    fireEvent.click(paymentButton);

    // Usamos el nuevo aria-label dinámico
    const paymentInput = screen.getByLabelText(`amount-${PAYMENT_METHODS[0]}`);
    fireEvent.change(paymentInput, { target: { value: "40" } });

    expect(screen.getByRole("button", { name: /Finalizar/i })).toBeDisabled();

    // Activamos crédito usando el aria-label único
    const creditToggle = screen.getByLabelText("credit-toggle");
    fireEvent.click(creditToggle);

    expect(screen.getByRole("button", { name: /Finalizar/i })).toBeEnabled();
  });

  it("debe enviar los datos correctamente al finalizar", async () => {
    mockAction.mockResolvedValue({ error: undefined });
    render(
      <PosClient customers={mockCustomers} availableVariants={mockVariants} action={mockAction} />,
    );

    fireEvent.click(screen.getByTestId(MOCK_ADD_PRODUCT_ID));
    fireEvent.click(screen.getByRole("button", { name: PAYMENT_METHODS[0] }));

    const form = screen.getByLabelText("pos-form");
    fireEvent.submit(form);

    await waitFor(() => {
      expect(mockAction).toHaveBeenCalled();
    });

    const formData = mockAction.mock.calls[0][1] as FormData;
    const itemsJson = formData.get("items") as string;
    const items = JSON.parse(itemsJson);
    expect(items).toHaveLength(1);
    expect(items[0].variantId).toBe("v1");
    expect(formData.get("paymentMethod")).toBe(PAYMENT_METHODS[0]);
  });

  it("debe enviar la fecha de creación personalizada si el usuario la modifica", async () => {
    mockAction.mockResolvedValue({ error: undefined });
    render(
      <PosClient customers={mockCustomers} availableVariants={mockVariants} action={mockAction} />,
    );

    fireEvent.click(screen.getByTestId(MOCK_ADD_PRODUCT_ID));
    fireEvent.click(screen.getByRole("button", { name: PAYMENT_METHODS[0] }));

    // Cambiar la fecha de creación a un día anterior
    const dateInput = screen.getByLabelText(/Fecha de la Venta/i);
    fireEvent.change(dateInput, { target: { value: "2026-04-01" } });

    const form = screen.getByLabelText("pos-form");
    fireEvent.submit(form);

    await waitFor(() => {
      expect(mockAction).toHaveBeenCalled();
    });

    const formData = mockAction.mock.calls[0][1] as FormData;
    // Verificamos que se envía el field 'createdAt'
    expect(formData.get("createdAt")).toBe("2026-04-01");
  });
});
