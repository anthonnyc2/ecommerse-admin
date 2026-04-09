import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import SizeSelect from "./SizeSelect";
import React from "react";

const COMBOBOX_INPUT_ID = "combobox-input";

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
    return <input {...rest} data-testid={COMBOBOX_INPUT_ID} onChange={onChange} />;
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
    return (
      <div role="option" aria-selected={false} data-testid={`option-${String(value)}`}>
        {content}
      </div>
    );
  },
  Transition: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe("SizeSelect Component (Industrial Stability)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("debe renderizar el input", async () => {
    render(<SizeSelect name="size" />);
    const input = await screen.findByTestId(COMBOBOX_INPUT_ID);
    expect(input).toBeInTheDocument();
  });

  it("debe filtrar tallas al escribir", async () => {
    render(<SizeSelect name="size" />);

    // Las tallas PRODUCT_SIZES son constantes pero el renderizado puede ser asíncrono
    expect(await screen.findByText("S")).toBeInTheDocument();

    const input = await screen.findByTestId(COMBOBOX_INPUT_ID);
    fireEvent.change(input, { target: { value: "M" } });

    expect(await screen.findByText("M")).toBeInTheDocument();
    expect(screen.queryByText("S")).not.toBeInTheDocument();
  });

  it("debe mostrar el mensaje de 'No se encontró' si no hay coincidencias", async () => {
    render(<SizeSelect name="size" />);

    const input = await screen.findByTestId(COMBOBOX_INPUT_ID);
    expect(await screen.findByText("S")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "TallaLoca" } });

    expect(await screen.findByText(/no se encontró "TallaLoca"/i)).toBeInTheDocument();

    // Verificamos que ya NO se ofrezca el link a Atributos (según requerimiento)
    expect(screen.queryByText(/gestionar tallas en atributos/i)).not.toBeInTheDocument();
  });
});
