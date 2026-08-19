import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import NewTransactionModal from "./NewTransactionModal";
import * as actions from "../actions";
import { AccountWithBalance } from "@/core/use-cases/financial/GetAccounts";

// Mock de HeroIcons
vi.mock("@heroicons/react/24/outline", () => ({
  XMarkIcon: () => <div data-testid="x-mark-icon" />,
}));

// Mock de acciones
vi.mock("../actions", () => ({
  createManualTransactionAction: vi.fn(),
  createTransferAction: vi.fn(),
}));

// Mock de utilidades
vi.mock("@/lib/utils/currency", () => ({
  formatCurrency: (val: number, cur: string = "BOB") =>
    cur === "USD" ? `$${val.toFixed(2)}` : `Bs. ${val.toFixed(2)}`,
}));

const mockAccounts: AccountWithBalance[] = [
  {
    id: "1",
    name: "Caja BOB",
    currency: "BOB",
    balance: 1000,
    type: "CASH",
    color: "#000",
    isDefault: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "2",
    name: "Banco USD",
    currency: "USD",
    balance: 500,
    type: "BANK",
    color: "#000",
    isDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

describe("NewTransactionModal Component", () => {
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "alert").mockImplementation(() => {});
  });

  /**
   * TEST 1: Cambio de Pestañas
   * Objetivo: Verificar que se pueda alternar entre 'Manual' y 'Traspaso'.
   */
  it("debe cambiar entre la pestaña Manual y Traspaso", () => {
    render(<NewTransactionModal isOpen={true} onClose={mockOnClose} accounts={mockAccounts} />);

    screen.getByRole("button", { name: /Manual/i });
    const transferTab = screen.getByRole("button", { name: /Traspaso/i });

    // Por defecto es Manual
    expect(screen.getByLabelText(/Abonar a \/ Retirar de/i)).toBeInTheDocument();

    // Cambiamos a Traspaso
    fireEvent.click(transferTab);
    expect(screen.queryByLabelText(/Abonar a \/ Retirar de/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Cuenta Origen/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Cuenta Destino/i)).toBeInTheDocument();
  });

  /**
   * TEST 2: Transacción Manual
   */
  it("debe enviar una transacción manual correctamente", async () => {
    vi.mocked(actions.createManualTransactionAction).mockResolvedValue({ success: true });

    render(
      <NewTransactionModal
        isOpen={true}
        onClose={mockOnClose}
        accounts={mockAccounts}
        onSuccess={mockOnSuccess}
      />,
    );

    // Llenamos el formulario manual
    fireEvent.change(screen.getByLabelText(/Abonar a \/ Retirar de/i), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText(/Tipo/i), { target: { value: "INCOME" } });
    fireEvent.change(screen.getByLabelText(/Monto/i), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText(/Descripción/i), {
      target: { value: "Venta de prueba" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Confirmar Movimiento/i }));

    await waitFor(() => {
      expect(actions.createManualTransactionAction).toHaveBeenCalled();
    });

    const formData = vi.mocked(actions.createManualTransactionAction).mock.calls[0][0] as FormData;
    expect(formData.get("accountId")).toBe("1");
    expect(formData.get("type")).toBe("INCOME");
    expect(formData.get("amount")).toBe("100");
    expect(formData.get("description")).toBe("Venta de prueba");
    expect(formData.get("currency")).toBe("BOB"); // Auto-inyectado por el componente
    expect(formData.get("affectsPnl")).toBe("on"); // Marcado por defecto
  });

  /**
   * TEST 2b: Checkbox "¿Afecta el Estado de Resultados?"
   */
  it("debe permitir desmarcar '¿Afecta el Estado de Resultados?' y omitirlo del FormData", async () => {
    vi.mocked(actions.createManualTransactionAction).mockResolvedValue({ success: true });

    render(
      <NewTransactionModal
        isOpen={true}
        onClose={mockOnClose}
        accounts={mockAccounts}
        onSuccess={mockOnSuccess}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Abonar a \/ Retirar de/i), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText(/Monto/i), { target: { value: "100" } });
    fireEvent.click(screen.getByLabelText(/¿Afecta el Estado de Resultados\?/i));

    fireEvent.click(screen.getByRole("button", { name: /Confirmar Movimiento/i }));

    await waitFor(() => {
      expect(actions.createManualTransactionAction).toHaveBeenCalled();
    });

    const formData = vi.mocked(actions.createManualTransactionAction).mock.calls[0][0] as FormData;
    expect(formData.get("affectsPnl")).toBeNull();
  });

  /**
   * TEST 2c: Tasa de cambio para cuentas Manual en moneda extranjera
   */
  it("debe mostrar el campo de tasa de cambio solo para cuentas Manual en moneda extranjera", () => {
    render(<NewTransactionModal isOpen={true} onClose={mockOnClose} accounts={mockAccounts} />);

    expect(screen.queryByLabelText(/Tasa de Cambio/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Abonar a \/ Retirar de/i), { target: { value: "2" } });

    expect(screen.getByLabelText(/Tasa de Cambio/i)).toBeInTheDocument();
  });

  it("debe enviar la tasa de cambio para una transacción manual en cuenta USD", async () => {
    vi.mocked(actions.createManualTransactionAction).mockResolvedValue({ success: true });

    render(
      <NewTransactionModal
        isOpen={true}
        onClose={mockOnClose}
        accounts={mockAccounts}
        onSuccess={mockOnSuccess}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Abonar a \/ Retirar de/i), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText(/Monto/i), { target: { value: "50" } });
    fireEvent.change(screen.getByLabelText(/Tasa de Cambio/i), { target: { value: "6.96" } });

    fireEvent.click(screen.getByRole("button", { name: /Confirmar Movimiento/i }));

    await waitFor(() => {
      expect(actions.createManualTransactionAction).toHaveBeenCalled();
    });

    const formData = vi.mocked(actions.createManualTransactionAction).mock.calls[0][0] as FormData;
    expect(formData.get("exchangeRate")).toBe("6.96");
    expect(formData.get("currency")).toBe("USD");
  });

  /**
   * TEST 3: Traspaso con Conversión
   */
  it("debe mostrar el campo de tasa de cambio cuando las monedas son diferentes", async () => {
    render(<NewTransactionModal isOpen={true} onClose={mockOnClose} accounts={mockAccounts} />);

    // Ir a pestaña Traspaso
    fireEvent.click(screen.getByRole("button", { name: /Traspaso/i }));

    // Seleccionar Cuenta Origen (BOB) y Destino (USD)
    fireEvent.change(screen.getByLabelText(/Cuenta Origen/i), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText(/Cuenta Destino/i), { target: { value: "2" } });

    // Debe aparecer el aviso de conversión
    expect(screen.getByText(/Conversión Requerida/i)).toBeInTheDocument();
    const receivedInput = screen.getByLabelText(/Monto a Recibir/i);
    expect(receivedInput).toBeInTheDocument();

    // Probar previsualización de cálculo (BOB a USD -> tasa = enviado / recibido)
    fireEvent.change(screen.getByLabelText(/Monto a Transferir/i), { target: { value: "70" } });
    fireEvent.change(receivedInput, { target: { value: "10" } });

    // 70 BOB → 10 USD — el resumen debe mostrar ambos montos
    expect(screen.getByText(/Resumen/i)).toBeInTheDocument();
    expect(screen.getByText(/Enviando/i)).toBeInTheDocument();
    expect(screen.getByText(/Recibiendo/i)).toBeInTheDocument();
  });

  it("debe enviar un traspaso correctamente", async () => {
    vi.mocked(actions.createTransferAction).mockResolvedValue({ success: true });

    render(
      <NewTransactionModal
        isOpen={true}
        onClose={mockOnClose}
        accounts={mockAccounts}
        onSuccess={mockOnSuccess}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Traspaso/i }));

    fireEvent.change(screen.getByLabelText(/Cuenta Origen/i), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText(/Cuenta Destino/i), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText(/Monto a Transferir/i), { target: { value: "100" } });
    // BOB → USD: recibe 10 USD → tasa calculada = 100 / 10 = 10
    fireEvent.change(screen.getByLabelText(/Monto a Recibir/i), { target: { value: "10" } });

    fireEvent.click(screen.getByRole("button", { name: /Confirmar Movimiento/i }));

    await waitFor(() => {
      expect(actions.createTransferAction).toHaveBeenCalled();
    });

    const formData = vi.mocked(actions.createTransferAction).mock.calls[0][0] as FormData;
    expect(formData.get("fromAccountId")).toBe("1");
    expect(formData.get("toAccountId")).toBe("2");
    expect(formData.get("amount")).toBe("100");
    // tasa = 100 BOB / 10 USD = 10
    expect(formData.get("exchangeRate")).toBe("10");
  });

  /**
   * TEST 4: Manejo de Errores
   */
  it("debe mostrar alerta si el servidor devuelve un error", async () => {
    vi.mocked(actions.createManualTransactionAction).mockResolvedValue({
      error: "Saldo insuficiente",
    });

    render(<NewTransactionModal isOpen={true} onClose={mockOnClose} accounts={mockAccounts} />);

    fireEvent.change(screen.getByLabelText(/Abonar a \/ Retirar de/i), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText(/Monto/i), { target: { value: "9999" } });

    fireEvent.click(screen.getByRole("button", { name: /Confirmar Movimiento/i }));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith("Saldo insuficiente");
    });
  });
});
