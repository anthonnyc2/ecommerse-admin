import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import ExpensesClient from "./ExpensesClient";
import React from "react";
import { AccountWithBalance } from "@/core/use-cases/financial/GetAccounts";

// Mock de Navigation
const mockRefresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: mockRefresh,
  }),
  usePathname: () => "/expenses",
  useSearchParams: () => new URLSearchParams(),
}));

// Mock de Actions
vi.mock("./actions", () => ({
  createExpenseAction: vi.fn(),
  updateExpenseAction: vi.fn(),
  deleteExpenseAction: vi.fn(),
  getExpenseTransactionAction: vi.fn(),
}));

// Importamos las acciones mockeadas
import {
  createExpenseAction,
  updateExpenseAction,
  deleteExpenseAction,
  getExpenseTransactionAction,
} from "./actions";

// Mock de Breadcrumbs
vi.mock("@/components/Breadcrumbs", () => ({
  default: () => <div data-testid="breadcrumbs" />,
}));

const DESCRIPTION_EXPENSE = "Alquiler Marzo";

const mockExpenses = [
  {
    id: "exp1",
    description: DESCRIPTION_EXPENSE,
    amount: 1000,
    category: "Alquiler / Servicios",
    date: new Date("2024-03-01"),
    note: "Local Central",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "exp2",
    description: "Bolsas",
    amount: 200,
    category: "Insumos / Packaging",
    date: new Date("2024-03-05"),
    note: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const paginationProps = {
  totalCount: 2,
  totalPages: 1,
  currentPage: 1,
  totalAmount: 1200,
};

const mockAccounts: AccountWithBalance[] = [
  {
    id: "acc1",
    name: "Caja Fuerte",
    currency: "BOB",
    balance: 5000,
    isDefault: true,
    type: "CASH",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "acc2",
    name: "Banco Union",
    currency: "BOB",
    balance: 10000,
    isDefault: false,
    type: "BANK",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "acc3",
    name: "Caja USD",
    currency: "USD",
    balance: 100,
    isDefault: false,
    type: "CASH",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

describe("ExpensesClient Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock de window.confirm para las eliminaciones
    window.confirm = vi.fn(() => true);
    // Mock de window.alert para errores
    window.alert = vi.fn();
  });

  it("debe renderizar la lista de gastos y calcular el total correctamente", () => {
    render(
      <ExpensesClient
        initialExpenses={mockExpenses}
        accounts={mockAccounts}
        {...paginationProps}
      />,
    );

    expect(screen.getByText(DESCRIPTION_EXPENSE)).toBeInTheDocument();
    expect(screen.getByText("Bolsas")).toBeInTheDocument();

    // Total: paginationProps.totalAmount = 1200
    expect(screen.getByText(/1.200/)).toBeInTheDocument();
  });

  it("debe mostrar todas las cuentas (BOB y moneda extranjera) en el selector de cuenta de origen", () => {
    render(
      <ExpensesClient
        initialExpenses={mockExpenses}
        accounts={mockAccounts}
        {...paginationProps}
      />,
    );

    // Abrimos el modal de nuevo gasto usando aria-label
    fireEvent.click(screen.getByLabelText("Nuevo Gasto"));

    // Verificamos las opciones por texto ya que el toggle/select es directo
    expect(screen.getByText(/Caja Fuerte/i)).toBeInTheDocument();
    expect(screen.getByText(/Banco Union/i)).toBeInTheDocument();

    // La cuenta USD también debe estar disponible
    expect(screen.getByText(/Caja USD/i)).toBeInTheDocument();
  });

  it("debe llamar a createExpenseAction correctamente al registrar un nuevo gasto", async () => {
    vi.mocked(createExpenseAction).mockResolvedValue({ success: true });

    render(
      <ExpensesClient
        initialExpenses={mockExpenses}
        accounts={mockAccounts}
        {...paginationProps}
      />,
    );

    fireEvent.click(screen.getByLabelText("Nuevo Gasto"));

    // Llenamos el formulario
    fireEvent.change(screen.getByPlaceholderText(/Ej: Bolsas de boutique/i), {
      target: { value: "Publicidad Facebook" },
    });
    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "350" },
    });

    // El botón de enviar usando aria-label
    const submitButton = screen.getByLabelText("Guardar Gasto");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(createExpenseAction).toHaveBeenCalled();
    });

    const formData = vi.mocked(createExpenseAction).mock.calls[0][0] as FormData;
    expect(formData.get("description")).toBe("Publicidad Facebook");
    expect(formData.get("amount")).toBe("350");
    expect(formData.get("accountId")).toBe("acc1"); // Default BOB account
  });

  it("debe cargar los datos en el modal al editar un gasto", async () => {
    vi.mocked(updateExpenseAction).mockResolvedValue({ success: true });
    vi.mocked(getExpenseTransactionAction).mockResolvedValue({
      accountId: "acc1",
      currency: "BOB",
      exchangeRate: null,
    });

    render(
      <ExpensesClient
        initialExpenses={mockExpenses}
        accounts={mockAccounts}
        {...paginationProps}
      />,
    );

    // Buscamos el botón de editar del primer gasto usando su aria-label único
    fireEvent.click(screen.getByLabelText(`Editar ${DESCRIPTION_EXPENSE}`));

    // Verificamos que el input tenga el valor precargado (tras resolver getExpenseTransactionAction)
    const descriptionInput = await screen.findByDisplayValue(DESCRIPTION_EXPENSE);
    expect(descriptionInput).toBeInTheDocument();

    // Cambiamos el monto
    const amountInput = screen.getByDisplayValue("1000");
    fireEvent.change(amountInput, { target: { value: "1100" } });

    fireEvent.click(screen.getByLabelText("Guardar Gasto"));

    await waitFor(() => {
      expect(updateExpenseAction).toHaveBeenCalledWith("exp1", expect.any(FormData));
    });
  });

  it("debe llamar a deleteExpenseAction tras confirmar la eliminación", async () => {
    vi.mocked(deleteExpenseAction).mockResolvedValue({ success: true });

    render(
      <ExpensesClient
        initialExpenses={mockExpenses}
        accounts={mockAccounts}
        {...paginationProps}
      />,
    );

    // Buscamos el botón de eliminar usando su aria-label único
    fireEvent.click(screen.getByLabelText(`Eliminar ${DESCRIPTION_EXPENSE}`));

    expect(window.confirm).toHaveBeenCalled();

    await waitFor(() => {
      expect(deleteExpenseAction).toHaveBeenCalledWith("exp1");
    });

    expect(mockRefresh).toHaveBeenCalled();
  });
});
