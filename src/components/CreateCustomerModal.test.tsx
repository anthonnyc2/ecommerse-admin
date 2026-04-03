import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import CreateCustomerModal from "./CreateCustomerModal";
import React from "react";

// Mock de Headless UI ultra-simple
vi.mock("@headlessui/react", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Transition: ({ children, show }: { children: React.ReactNode; show?: boolean }) =>
      show ? <div data-testid="transition">{children}</div> : null,
    TransitionChild: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="transition-child">{children}</div>
    ),
    Dialog: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="dialog">{children}</div>
    ),
    DialogPanel: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="dialog-panel">{children}</div>
    ),
  };
});

// Mock de React 19 useActionState
vi.mock("react", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    useActionState: vi.fn().mockImplementation((fn: unknown, initialState: unknown) => {
      // Retorna [state, formAction, isPending]
      return [initialState, vi.fn(), false];
    }),
  };
});

// Mock de la acción
vi.mock("@/app/(admin)/sales/new/actions", () => ({
  fastCreateCustomerAction: vi.fn(),
}));

describe("CreateCustomerModal Component", () => {
  const onClose = vi.fn();
  const onSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("no debe renderizar nada si isOpen es false", () => {
    render(<CreateCustomerModal isOpen={false} onClose={onClose} onSuccess={onSuccess} />);
    expect(screen.queryByTestId("dialog")).not.toBeInTheDocument();
  });

  it("debe mostrar el formulario cuando está abierto", () => {
    render(<CreateCustomerModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    expect(screen.getByText(/Nuevo Cliente/i)).toBeInTheDocument();
  });

  it("debe llamar a onClose al hacer clic en cancelar", () => {
    render(<CreateCustomerModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    // Usamos getByText para mayor seguridad
    const cancelButton = screen.getByText(/Cancelar/i);
    fireEvent.click(cancelButton);
    expect(onClose).toHaveBeenCalled();
  });

  it("debe tener el botón de registro presente", () => {
    render(<CreateCustomerModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);
    expect(screen.getByText(/Registrar y Seleccionar/i)).toBeInTheDocument();
  });
});
