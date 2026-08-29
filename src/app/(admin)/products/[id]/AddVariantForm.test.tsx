import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import AddVariantForm from "./AddVariantForm";
import { ProductWithDetails } from "@/core/domain/entities/Product";

// Mock de SKU para que sea determinista
vi.mock("@/lib/sku", () => ({
  generateProductCode: vi.fn(() => "NEW1"),
  formatSKU: (cat: string, code: string, color: string, size: string) => {
    let sku = `${cat}${code}`;
    if (color) sku += `-${color.toUpperCase()}`;
    if (size) sku += `-${size.toUpperCase()}`;
    return sku;
  },
}));

// Mock de Selectores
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
      <option value="Negro">Negro</option>
    </select>
  ),
}));

vi.mock("@/components/SizeSelect", () => ({
  default: ({ onChange, id }: { onChange: (val: string) => void; id: string }) => (
    <select id={id} data-testid="size-select" onChange={(e) => onChange(e.target.value)}>
      <option value="">Selecciona...</option>
      <option value="XL">XL</option>
    </select>
  ),
}));

const mockProduct: ProductWithDetails = {
  id: "prod-123",
  name: "Producto de Prueba",
  slug: "producto-de-prueba",
  category: "Camisas",
  categoryCode: "CAM",
  brand: "Marca",
  description: "Desc",
  active: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  variants: [
    {
      id: "v-1",
      productId: "prod-123",
      sku: "CAM1234-NEGRO-S",
      price: 100,
      compareAtPrice: 120,
      size: "S",
      color: "NEGRO",
      costEur: 10,
      shippingEur: 2,
      exchangeRate: 7.5,
      costPriceBs: 90,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  images: [],
};

describe("AddVariantForm Component", () => {
  const mockAction = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  /**
   * TEST 1: Estado Inicial (Cerrado)
   */
  it("debe mostrar solo el botón de agregar inicialmente", () => {
    render(<AddVariantForm productId="prod-123" product={mockProduct} action={mockAction} />);

    expect(screen.getByText(/Agregar nueva variante/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/SKU \*/i)).not.toBeInTheDocument();
  });

  /**
   * TEST 2: Abrir Formulario y Verificar SKU precargado
   */
  it("debe abrir el formulario y precargar el SKU basado en el producto", async () => {
    render(<AddVariantForm productId="prod-123" product={mockProduct} action={mockAction} />);

    fireEvent.click(screen.getByText(/Agregar nueva variante/i));

    expect(screen.getByText(/Nueva Variante/i)).toBeInTheDocument();

    // El SKU debería extraer 1234 de CAM1234-NEGRO-S y formar CAM1234
    const skuInput = screen.getByLabelText(/SKU \*/i) as HTMLInputElement;
    expect(skuInput.value).toBe("CAM1234");
  });

  /**
   * TEST 3: Cálculo de Costos
   */
  it("debe calcular el costo total en Bs", async () => {
    render(<AddVariantForm productId="prod-123" product={mockProduct} action={mockAction} />);
    fireEvent.click(screen.getByText(/Agregar nueva variante/i));

    const costEur = screen.getByLabelText(/Items \(€\)/i);
    const shipEur = screen.getByLabelText(/Envío \(€\)/i);
    const rateEur = screen.getByLabelText(/Cambio \(Bs\/€\)/i);
    const totalBs = screen.getByLabelText(/Costo \(Bs\)/i) as HTMLInputElement;

    fireEvent.change(costEur, { target: { value: "20" } });
    fireEvent.change(shipEur, { target: { value: "5" } });
    fireEvent.change(rateEur, { target: { value: "8" } });

    // (20 + 5) * 8 = 200.00
    expect(totalBs.value).toBe("200.00");
  });

  /**
   * TEST 4: Generación de SKU al elegir Color/Talla
   */
  it("debe actualizar el SKU al seleccionar talla y color", async () => {
    render(<AddVariantForm productId="prod-123" product={mockProduct} action={mockAction} />);
    fireEvent.click(screen.getByText(/Agregar nueva variante/i));

    fireEvent.change(screen.getByTestId("color-select"), { target: { value: "Negro" } });
    fireEvent.change(screen.getByTestId("size-select"), { target: { value: "XL" } });

    const skuInput = screen.getByLabelText(/SKU \*/i) as HTMLInputElement;
    expect(skuInput.value).toBe("CAM1234-NEGRO-XL");
  });

  /**
   * TEST 5: Éxito y Cierre Automático
   */
  it("debe cerrar el formulario tras un envío exitoso", async () => {
    mockAction.mockResolvedValue({ success: true });

    render(<AddVariantForm productId="prod-123" product={mockProduct} action={mockAction} />);
    fireEvent.click(screen.getByText(/Agregar nueva variante/i));

    fireEvent.change(screen.getByLabelText(/Precio \*/i), { target: { value: "150" } });

    // Usamos submit del form
    fireEvent.submit(screen.getByRole("form"));

    await waitFor(() => {
      // El formulario debe desaparecer y volver a mostrar el botón "+ Agregar"
      expect(screen.getByText(/Agregar nueva variante/i)).toBeInTheDocument();
      expect(screen.queryByLabelText(/SKU \*/i)).not.toBeInTheDocument();
    });
  });

  /**
   * TEST 6: Manejo de Errores
   */
  it("debe mostrar el mensaje de error si la acción falla", async () => {
    const errorMsg = "Este SKU ya existe para este producto";
    mockAction.mockResolvedValue({ error: errorMsg });

    render(<AddVariantForm productId="prod-123" product={mockProduct} action={mockAction} />);
    fireEvent.click(screen.getByText(/Agregar nueva variante/i));

    fireEvent.submit(screen.getByRole("form"));

    const errorAlert = await screen.findByText(errorMsg);
    expect(errorAlert).toBeInTheDocument();
  });

  /**
   * TEST 7: Ocultar costos para employee
   */
  it("no debe mostrar el bloque de Ajuste de Costos cuando showCost es false", () => {
    render(
      <AddVariantForm
        productId="prod-123"
        product={mockProduct}
        action={mockAction}
        showCost={false}
      />,
    );
    fireEvent.click(screen.getByText(/Agregar nueva variante/i));

    expect(screen.queryByText(/Ajuste de Costos/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Items \(€\)/i)).not.toBeInTheDocument();
  });
});
