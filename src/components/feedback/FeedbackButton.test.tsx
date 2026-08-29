import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import FeedbackButton from "./FeedbackButton";
import React from "react";

// Mock de Headless UI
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
    useActionState: vi.fn().mockImplementation(() => {
      return [{ success: false }, vi.fn(), false];
    }),
  };
});

// Mock de navigation
const { mockRouterReplace, mockSearchParamsGet } = vi.hoisted(() => ({
  mockRouterReplace: vi.fn(),
  mockSearchParamsGet: vi.fn().mockReturnValue(null),
}));

vi.mock("next/navigation", () => ({
  usePathname: vi.fn().mockReturnValue("/test-path"),
  useSearchParams: vi.fn().mockImplementation(() => ({
    get: mockSearchParamsGet,
    toString: vi.fn().mockReturnValue(""),
  })),
  useRouter: vi.fn().mockReturnValue({
    replace: mockRouterReplace,
  }),
}));

// Mock de la acción
vi.mock("@/app/(admin)/tickets/actions", () => ({
  createTicketAction: vi.fn(),
}));

describe("FeedbackButton Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParamsGet.mockReturnValue(null);
    Storage.prototype.getItem = vi.fn().mockReturnValue(null);
    Storage.prototype.setItem = vi.fn();
  });

  it("debe renderizar el botón flotante inicialmente", async () => {
    render(<FeedbackButton />);
    expect(
      await screen.findByRole("button", { name: /Reportar problema o sugerencia/i }),
    ).toBeInTheDocument();
  });

  it("debe abrir el modal cuando se hace clic en el botón", async () => {
    render(<FeedbackButton />);
    const button = await screen.findByRole("button", { name: /Reportar problema o sugerencia/i });

    fireEvent.click(button);

    expect(screen.getByText(/Soporte Técnico/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Título del reporte/i)).toBeInTheDocument();
  });

  it("debe mostrar las opciones de tipo de reporte", async () => {
    render(<FeedbackButton />);
    fireEvent.click(await screen.findByRole("button", { name: /Reportar problema o sugerencia/i }));

    // Usamos exact: true para evitar problemas con "Centro de Soporte"
    expect(screen.getByText("Error", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("Mejora", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("Soporte", { exact: true })).toBeInTheDocument();
  });

  it("debe cambiar la selección visual al seleccionar un tipo (BUG por defecto)", async () => {
    render(<FeedbackButton />);
    fireEvent.click(await screen.findByRole("button", { name: /Reportar problema o sugerencia/i }));

    // El radio de Error (BUG) debería estar marcado por defecto
    const bugRadio = (await screen.findByDisplayValue("BUG")) as HTMLInputElement;
    expect(bugRadio.checked).toBe(true);

    // Seleccionamos "Mejora"
    const featureLabel = screen.getByText("Mejora", { exact: true });
    fireEvent.click(featureLabel);

    const featureRadio = screen.getByDisplayValue("FEATURE") as HTMLInputElement;
    expect(featureRadio.checked).toBe(true);
    expect(bugRadio.checked).toBe(false);
  });

  it("debe abrir el modal via ?support=true y limpiar el query param al cerrarlo", async () => {
    mockSearchParamsGet.mockImplementation((key: string) => (key === "support" ? "true" : null));

    render(<FeedbackButton />);

    expect(await screen.findByText(/Soporte Técnico/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Cerrar/i }));

    expect(mockRouterReplace).toHaveBeenCalledWith("/test-path", { scroll: false });
    expect(screen.queryByText(/Soporte Técnico/i)).not.toBeInTheDocument();
  });
});
