import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import AccountModal from "./AccountModal";
import * as actions from "../actions";

// Mock de HeroIcons
vi.mock("@heroicons/react/24/outline", () => ({
  XMarkIcon: () => <div data-testid="x-mark-icon" />,
  BanknotesIcon: () => <div data-testid="banknotes-icon" />,
  BuildingLibraryIcon: () => <div data-testid="building-library-icon" />,
  DevicePhoneMobileIcon: () => <div data-testid="device-phone-mobile-icon" />,
  GiftIcon: () => <div data-testid="gift-icon" />,
}));

// Mock de la acción de creación
vi.mock("../actions", () => ({
  createAccountAction: vi.fn(),
}));

describe("AccountModal Component", () => {
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    // Spy en window.alert para capturar errores mostrados al usuario
    vi.spyOn(window, "alert").mockImplementation(() => {});
  });

  /**
   * TEST 1: Renderizado Condicional
   * Objetivo: Confirmar que el modal se muestra u oculta según la prop 'isOpen'.
   */
  it("no debe renderizar nada si isOpen es false", () => {
    const { container } = render(<AccountModal isOpen={false} onClose={mockOnClose} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("debe renderizar el título y los campos básicos cuando está abierto", () => {
    render(<AccountModal isOpen={true} onClose={mockOnClose} />);

    expect(screen.getByText(/Nueva Cuenta/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre de la Cuenta/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Moneda/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Saldo Inicial/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Crear Cuenta/i })).toBeInTheDocument();
  });

  /**
   * TEST 2: Interacción de UI (Tipos y Colores)
   * Objetivo: Verificar que se puede interactuar con los selectores del formulario.
   */
  it("debe permitir seleccionar el tipo de cuenta", () => {
    render(<AccountModal isOpen={true} onClose={mockOnClose} />);

    const cashButton = screen.getByRole("button", { name: /Efectivo/i });

    // Al hacer clic, el botón debería tener estilos de seleccionado (bg-foreground)
    fireEvent.click(cashButton);
    expect(cashButton).toHaveClass("bg-foreground");
  });

  it("debe permitir seleccionar un color de identificación", () => {
    render(<AccountModal isOpen={true} onClose={mockOnClose} />);

    // Buscamos el botón de color Verde (hex: #10B981) por su título
    const greenColorButton = screen.getByTitle(/Verde/i);

    fireEvent.click(greenColorButton);

    // El botón de color debería tener el borde de focus marcado
    expect(greenColorButton).toHaveClass("border-foreground");
  });

  /**
   * TEST 3: Envío Exitoso del Formulario
   * Objetivo: Validar que los datos se envían correctamente a la Server Action.
   */
  it("debe enviar los datos correctamente al crear una cuenta", async () => {
    vi.mocked(actions.createAccountAction).mockResolvedValue({ success: true });

    render(<AccountModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    // Llenamos los campos
    fireEvent.change(screen.getByLabelText(/Nombre de la Cuenta/i), {
      target: { value: "Mi Cuenta de Ahorros" },
    });

    // Cambiamos moneda
    fireEvent.change(screen.getByLabelText(/Moneda/i), {
      target: { value: "USD" },
    });

    // Cambiamos saldo inicial
    fireEvent.change(screen.getByLabelText(/Saldo Inicial/i), {
      target: { value: "150.50" },
    });

    // Seleccionamos tipo "Billetera Digital"
    fireEvent.click(screen.getByRole("button", { name: /Billetera Digital/i }));

    // Enviamos
    fireEvent.click(screen.getByRole("button", { name: /Crear Cuenta/i }));

    // Esperamos a que la acción se llame y se ejecuten los callbacks
    await waitFor(() => {
      expect(actions.createAccountAction).toHaveBeenCalled();
    });

    // Verificamos el contenido del FormData
    const formData = vi.mocked(actions.createAccountAction).mock.calls[0][0] as FormData;
    expect(formData.get("name")).toBe("Mi Cuenta de Ahorros");
    expect(formData.get("type")).toBe("DIGITAL_WALLET");
    expect(formData.get("currency")).toBe("USD");
    expect(formData.get("initialBalance")).toBe("150.50");

    // Verificamos callbacks de éxito
    expect(mockOnSuccess).toHaveBeenCalled();
    expect(mockOnClose).toHaveBeenCalled();
  });

  /**
   * TEST 4: Manejo de Errores
   * Objetivo: Confirmar que los errores de la acción se muestran al usuario vía 'alert'.
   */
  it("debe mostrar un error si la acción falla", async () => {
    const errorMsg = "Ese nombre de cuenta ya existe";
    vi.mocked(actions.createAccountAction).mockResolvedValue({ error: errorMsg });

    render(<AccountModal isOpen={true} onClose={mockOnClose} />);

    // Llenamos campos mínimos y enviamos
    fireEvent.change(screen.getByLabelText(/Nombre de la Cuenta/i), {
      target: { value: "Cuenta Duplicada" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Crear Cuenta/i }));

    // Verificamos que se llame a window.alert
    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(errorMsg);
    });
  });
});
