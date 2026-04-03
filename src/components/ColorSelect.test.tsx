import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import ColorSelect from "./ColorSelect";
import React from "react";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";

// Mock del cliente
vi.mock("@/infrastructure/supabase/client", () => ({
  createClient: vi.fn(() => ({})),
}));

// Enfoque Industrial: Mock de Headless UI para estabilidad total en JSDOM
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

describe("ColorSelect Component (Industrial Stability)", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Mocking el prototipo directamente para máxima fidelidad
    vi.spyOn(SupabaseProductRepository.prototype, "getAllColors").mockResolvedValue([
      { id: "col1", name: "Rojo", hexCode: "#FF0000" },
      { id: "col2", name: "PRINT", hexCode: null },
    ]);
  });

  it("debe cargar los colores y mostrarlos en la lista inicial", async () => {
    render(<ColorSelect name="color" />);

    // Esperamos a que los colores se carguen y se rendericen
    expect(await screen.findByText("Rojo")).toBeInTheDocument();
    expect(screen.getByText("Print / Animal print")).toBeInTheDocument();
  });

  it("debe filtrar colores al escribir", async () => {
    render(<ColorSelect name="color" />);

    const input = await screen.findByTestId("combobox-input");

    // Esperamos a que los colores estén cargados inicialmente
    await screen.findByText("Rojo");

    // Filtramos por "Rojo"
    fireEvent.change(input, { target: { value: "Rojo" } });

    expect(await screen.findByText("Rojo")).toBeInTheDocument();
    expect(screen.queryByText("Print / Animal print")).not.toBeInTheDocument();
  });

  it("debe mostrar el mensaje de 'No se encontró' si no hay coincidencias", async () => {
    render(<ColorSelect name="color" />);

    const input = await screen.findByTestId("combobox-input");
    await screen.findByText("Rojo");

    fireEvent.change(input, { target: { value: "ColorInexistente" } });

    expect(await screen.findByText(/no se encontró "ColorInexistente"/i)).toBeInTheDocument();
  });
});
