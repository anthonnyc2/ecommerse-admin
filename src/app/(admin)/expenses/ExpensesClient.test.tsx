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
const DESCRIPTION_USD_EXPENSE = "Compra Insumos USD";
const SAVE_BUTTON_LABEL = "Guardar Gasto";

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
  {
    id: "exp3",
    description: DESCRIPTION_USD_EXPENSE,
    amount: 104.4, // 15 USD * 6.96 exchange rate (BOB-converted value stored on Expense.amount)
    category: "Insumos / Packaging",
    date: new Date("2024-03-10"),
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
    const submitButton = screen.getByLabelText(SAVE_BUTTON_LABEL);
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
      amount: 1000,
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

    fireEvent.click(screen.getByLabelText(SAVE_BUTTON_LABEL));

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

  it("no debe duplicar la conversión de moneda al editar un gasto en moneda extranjera sin modificar el monto", async () => {
    vi.mocked(updateExpenseAction).mockResolvedValue({ success: true });
    vi.mocked(getExpenseTransactionAction).mockResolvedValue({
      accountId: "acc3",
      currency: "USD",
      exchangeRate: 6.96,
      amount: 15,
    });

    render(
      <ExpensesClient
        initialExpenses={mockExpenses}
        accounts={mockAccounts}
        {...paginationProps}
      />,
    );

    fireEvent.click(screen.getByLabelText(`Editar ${DESCRIPTION_USD_EXPENSE}`));

    // El campo de monto debe mostrar el monto NATIVO (15 USD), no el valor en Bs. (104.4)
    const amountInput = await screen.findByDisplayValue("15");
    expect(amountInput).toBeInTheDocument();
    expect(screen.queryByDisplayValue("104.4")).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(SAVE_BUTTON_LABEL));

    await waitFor(() => {
      expect(updateExpenseAction).toHaveBeenCalledWith("exp3", expect.any(FormData));
    });

    const formData = vi.mocked(updateExpenseAction).mock.calls[0][1] as FormData;
    expect(formData.get("amount")).toBe("15");
  });
});
