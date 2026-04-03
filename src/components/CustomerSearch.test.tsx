import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import CustomerSearch from "./CustomerSearch";
import React from "react";

// Mock de Transition para evitar errores asíncronos en JSDOM
vi.mock("@headlessui/react", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Transition: ({ children }: { children: React.ReactNode }) => children,
  };
});

const mockCustomers = [
  { id: "c1", name: "Anthonny Crespo", phone: "78436728" },
  { id: "c2", name: "Maria Garcia", phone: "60001234" },
];

describe("CustomerSearch Component", () => {
  it("debe mostrar 'Consumidor Final (Anónimo)' por defecto al abrir", async () => {
    const onSelect = vi.fn();
    render(
      <CustomerSearch
        customers={mockCustomers}
        selectedId=""
        onSelect={onSelect}
        id="customer-input"
      />,
    );

    const input = screen.getByPlaceholderText(/Buscar cliente/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "" } });

    const anonymousOption = await screen.findByText(/Consumidor Final \(Anónimo\)/i);
    expect(anonymousOption).toBeInTheDocument();
  });

  it("debe filtrar clientes por nombre", async () => {
    const onSelect = vi.fn();
    render(
      <CustomerSearch
        customers={mockCustomers}
        selectedId=""
        onSelect={onSelect}
        id="customer-input"
      />,
    );

    const input = screen.getByPlaceholderText(/Buscar cliente/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "Anthonny" } });

    const option = await screen.findByText(/Anthonny Crespo/i);
    expect(option).toBeInTheDocument();
  });

  it("debe filtrar clientes por teléfono", async () => {
    const onSelect = vi.fn();
    render(
      <CustomerSearch
        customers={mockCustomers}
        selectedId=""
        onSelect={onSelect}
        id="customer-input"
      />,
    );

    const input = screen.getByPlaceholderText(/Buscar cliente/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "6000" } });

    const option = await screen.findByText(/Maria Garcia/i);
    expect(option).toBeInTheDocument();
  });

  it("debe llamar a onSelect con el ID correcto al elegir", async () => {
    const onSelect = vi.fn();
    render(
      <CustomerSearch
        customers={mockCustomers}
        selectedId=""
        onSelect={onSelect}
        id="customer-input"
      />,
    );

    const input = screen.getByPlaceholderText(/Buscar cliente/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "Maria" } });

    const option = await screen.findByRole("option", { name: /Maria Garcia/i });

    fireEvent.mouseDown(option);
    fireEvent.mouseUp(option);
    fireEvent.click(option);

    await act(async () => {});

    expect(onSelect).toHaveBeenCalledWith("c2");
  });

  it("debe llamar a onSelect con string vacío al elegir Anónimo", async () => {
    const onSelect = vi.fn();
    render(
      <CustomerSearch
        customers={mockCustomers}
        selectedId="c1"
        onSelect={onSelect}
        id="customer-input"
      />,
    );

    const input = screen.getByPlaceholderText(/Buscar cliente/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "" } });

    const anonymousOption = await screen.findByText(/Consumidor Final \(Anónimo\)/i);

    fireEvent.mouseDown(anonymousOption);
    fireEvent.mouseUp(anonymousOption);
    fireEvent.click(anonymousOption);

    await act(async () => {});

    expect(onSelect).toHaveBeenCalledWith("");
  });
});
