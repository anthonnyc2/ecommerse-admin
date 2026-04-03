import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import CategorySelect from "./CategorySelect";
import React from "react";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";

// Mock del cliente
vi.mock("@/infrastructure/supabase/client", () => ({
  createClient: vi.fn(() => ({})),
}));

// Enfoque Industrial Refinado: Mock de Headless UI simplificado
vi.mock("@headlessui/react", () => ({
  Combobox: ({
    children,
  }: {
    children: React.ReactNode | ((props: { open: boolean }) => React.ReactNode);
  }) => (
    <div data-testid="combobox">
      {typeof children === "function" ? children({ open: true }) : children}
    </div>
  ),
  ComboboxInput: ({
    onChange,
    ...props
  }: {
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    [key: string]: unknown;
  }) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { displayValue, ...rest } = props;
    return <input {...rest} data-testid="combobox-input" onChange={onChange} />;
  },
  ComboboxButton: ({ children }: { children: React.ReactNode }) => (
    <button data-testid="combobox-button">{children}</button>
  ),
  ComboboxOptions: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="options">{children}</div>
  ),
  ComboboxOption: ({
    children,
    value,
  }: {
    children: React.ReactNode | ((props: { selected: boolean; focus: boolean }) => React.ReactNode);
    value: unknown;
  }) => {
    const content =
      typeof children === "function" ? children({ selected: false, focus: false }) : children;
    const valueId =
      value && typeof value === "object" && "id" in value
        ? (value as { id: string }).id
        : String(value);
    return (
      <div role="option" aria-selected={false} data-testid={`option-${valueId}`}>
        {content}
      </div>
    );
  },
  Transition: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe("CategorySelect Component (Industrial Stability)", () => {
  const mockCategories = [
    { id: "cat1", name: "Blusas", slug: "blusas", code: "BLS" },
    { id: "cat2", name: "Pantalones", slug: "pantalones", code: "PNT" },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    // Mocking el prototipo directamente
    vi.spyOn(SupabaseProductRepository.prototype, "getAllCategories").mockResolvedValue(
      mockCategories,
    );
  });

  it("debe cargar categorías y mostrat el input", async () => {
    render(<CategorySelect name="category" />);

    // Esperamos a que las categorías se carguen
    expect(await screen.findByText("Blusas")).toBeInTheDocument();
  });

  it("debe filtrar categorías al escribir", async () => {
    render(<CategorySelect name="category" />);

    const input = await screen.findByTestId("combobox-input");
    await screen.findByText("Blusas");

    fireEvent.change(input, { target: { value: "Pantalones" } });

    expect(await screen.findByText("Pantalones")).toBeInTheDocument();
    expect(screen.queryByText("Blusas")).not.toBeInTheDocument();
  });

  it("debe mostrar 'Gestionar categorías' si no hay resultados", async () => {
    render(<CategorySelect name="category" />);

    const input = await screen.findByTestId("combobox-input");
    await screen.findByText("Blusas");

    fireEvent.change(input, { target: { value: "Zapatos" } });

    expect(await screen.findByText(/no se encontró "Zapatos"/i)).toBeInTheDocument();
    expect(screen.getByText(/gestionar categorías en atributos/i)).toBeInTheDocument();
  });
});
