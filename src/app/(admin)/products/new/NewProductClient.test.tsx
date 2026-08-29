import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock de SKU Utilities FIRST
vi.mock("@/lib/sku", () => {
  return {
    generateProductCode: vi.fn(() => "ABCD"),
    formatSKU: (cat: string, code: string, color: string, size: string) => {
      let sku = `${cat}${code}`;
      if (color) sku += `-${color.toUpperCase()}`;
      if (size) sku += `-${size.toUpperCase()}`;
      return sku;
    },
  };
});

import NewProductClient from "./NewProductClient";

// Mock de Breadcrumbs
vi.mock("@/components/Breadcrumbs", () => ({
  default: () => <div data-testid="breadcrumbs" />,
}));

// Mock de ImageUpload
vi.mock("@/components/ImageUpload", () => ({
  default: () => <div data-testid="image-upload" />,
}));

// Mock de Componentes de Selección
vi.mock("@/components/CategorySelect", () => ({
  default: ({
    onSelect,
    id,
  }: {
    onSelect: (val: { id: string; name: string; code: string } | null) => void;
    id: string;
  }) => (
    <select
      id={id}
      data-testid="category-select"
      onChange={(e) => {
        const val = e.target.value;
        onSelect(val ? { id: val, name: val, code: val.substring(0, 3).toUpperCase() } : null);
      }}
    >
      <option value="">Selecciona...</option>
      <option value="Zapatos">Zapatos</option>
      <option value="Camisas">Camisas</option>
    </select>
  ),
}));

vi.mock("@/components/ColorSelect", () => ({
  default: ({
    onSelect,
    id,
  }: {
    onSelect: (val: { id: string; name: string } | null) => void;
    id: string;
  }) => (
    <select
      id={id}
      data-testid="color-select"
      onChange={(e) => {
        const val = e.target.value;
        onSelect(val ? { id: val, name: val.toUpperCase() } : null);
      }}
    >
      <option value="">Selecciona...</option>
      <option value="Rojo">Rojo</option>
      <option value="Azul">Azul</option>
    </select>
  ),
}));

vi.mock("@/components/SizeSelect", () => ({
  default: ({ onChange, id }: { onChange: (val: string) => void; id: string }) => (
    <select id={id} data-testid="size-select" onChange={(e) => onChange(e.target.value)}>
      <option value="">Selecciona...</option>
      <option value="M">M</option>
      <option value="L">L</option>
    </select>
  ),
}));

describe("NewProductClient Component", () => {
  const mockAction = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  /**
   * TEST 1: Renderizado Inicial
   */
  it("debe renderizar los campos básicos y al menos una variante inicial", () => {
    render(<NewProductClient action={mockAction} />);

    expect(screen.getByText(/Registro de Nuevo Producto/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre del Producto/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Categoría/i)).toBeInTheDocument();

    // Verificamos que exista el bloque de la primera variante
    expect(screen.getByLabelText(/SKU \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Precio de Venta \*/i)).toBeInTheDocument();
  });

  /**
   * TEST 2: Gestión de Variantes (Agregar/Eliminar)
   */
  it("debe permitir agregar y eliminar variantes dinámicamente", async () => {
    render(<NewProductClient action={mockAction} />);

    const addButton = screen.getByRole("button", { name: /Agregar Variante/i });

    // Agregamos una variante
    fireEvent.click(addButton);

    // Ahora debería haber 2 campos de "Precio de Venta"
    const priceInputs = screen.getAllByLabelText(/Precio de Venta \*/i);
    expect(priceInputs).toHaveLength(2);

    // Eliminamos la última variante usando el botón de eliminar (el que tiene el SVG de X)
    const removeButtons = screen
      .getAllByRole("button")
      .filter((btn) => btn.querySelector("svg") && !(btn.textContent || "").includes("Agregar"));

    fireEvent.click(removeButtons[removeButtons.length - 1]);

    expect(screen.getAllByLabelText(/Precio de Venta \*/i)).toHaveLength(1);
  });

  /**
   * TEST 3: Lógica de SKU Automático
   */
  it("debe actualizar el SKU automáticamente al cambiar categoría, color y talla", async () => {
    render(<NewProductClient action={mockAction} />);

    // 1. Elegimos Categoría (Zapatos -> ZAP)
    const catSelect = screen.getByTestId("category-select");
    fireEvent.change(catSelect, { target: { value: "Zapatos" } });

    // 2. Elegimos Color (Rojo -> ROJO)
    const colorSelect = screen.getByTestId("color-select");
    fireEvent.change(colorSelect, { target: { value: "Rojo" } });

    // 3. Elegimos Talla (M)
    const sizeSelect = screen.getByTestId("size-select");
    fireEvent.change(sizeSelect, { target: { value: "M" } });

    // El SKU esperado: ZAP + ABCD (mocked) + -ROJO + -M = ZAPABCD-ROJO-M
    const skuInput = screen.getByLabelText(/SKU \*/i) as HTMLInputElement;

    // Esperamos a que se procesen los estados asíncronos
    await waitFor(() => {
      expect(skuInput.value).toBe("ZAPABCD-ROJO-M");
    });
  });

  /**
   * TEST 4: Calculadora de Costos
   */
  it("debe calcular el costo total en Bs basándose en los inputs de Euros", () => {
    render(<NewProductClient action={mockAction} />);

    const costEur = screen.getByLabelText(/Costo en proveedor\(€\)/i);
    const shipEur = screen.getByLabelText(/Envío \(€\)/i);
    const rateEur = screen.getByLabelText(/Cambio \(Bs\/€\)/i);
    const totalBs = screen.getByLabelText(/Costo Total \(Bs\)/i) as HTMLInputElement;

    fireEvent.change(costEur, { target: { value: "10" } });
    fireEvent.change(shipEur, { target: { value: "2" } });
    fireEvent.change(rateEur, { target: { value: "7.5" } });

    expect(totalBs.value).toBe("90.00");
  });

  /**
   * TEST 5: Envío Exitoso
   */
  it("debe enviar los datos correctamente al crear un producto con múltiples variantes", async () => {
    mockAction.mockResolvedValue({ success: true });

    render(<NewProductClient action={mockAction} />);

    fireEvent.change(screen.getByLabelText(/Nombre del Producto/i), {
      target: { value: "Camisa Floral" },
    });
    fireEvent.change(screen.getByTestId("category-select"), { target: { value: "Camisas" } });

    // Variant 1
    fireEvent.change(screen.getAllByLabelText(/Precio de Venta \*/i)[0], {
      target: { value: "150" },
    });
    fireEvent.change(screen.getByTestId("color-select"), { target: { value: "Azul" } });
    fireEvent.change(screen.getByTestId("size-select"), { target: { value: "L" } });

    const form = screen.getByLabelText("product-form");
    fireEvent.submit(form);

    await waitFor(() => {
      expect(mockAction).toHaveBeenCalled();
    });

    const formData = mockAction.mock.calls[0][1] as FormData;
    expect(formData.get("name")).toBe("Camisa Floral");
    expect(formData.getAll("variant_price")).toContain("150");
  });

  /**
   * TEST 6: Manejo de Errores
   */
  it("debe mostrar el mensaje de error si la acción falla", async () => {
    const errorMsg = "Ya existe un producto con ese SKU";
    mockAction.mockResolvedValue({ error: errorMsg });

    render(<NewProductClient action={mockAction} />);

    fireEvent.change(screen.getByLabelText(/Nombre del Producto/i), { target: { value: "Error" } });

    const form = screen.getByLabelText("product-form");
    fireEvent.submit(form);

    const errorAlert = await screen.findByText(errorMsg);
    expect(errorAlert).toBeInTheDocument();
  });

  /**
   * TEST 7: Ocultar costos para employee
   */
  it("no debe mostrar la calculadora de costos cuando showCost es false", () => {
    render(<NewProductClient action={mockAction} showCost={false} />);

    expect(screen.queryByText(/Calculadora Tasa de Cambio/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Costo en proveedor\(€\)/i)).not.toBeInTheDocument();
  });
});
