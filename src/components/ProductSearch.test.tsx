import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ProductSearch, { Variant } from "./ProductSearch";
import React from "react";

// Mock de Transition para evitar errores asíncronos en JSDOM
vi.mock("@headlessui/react", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    Transition: ({ children }: { children: React.ReactNode }) => children,
  };
});

const mockVariants: Variant[] = [
  {
    variantId: "v1",
    productId: "p1",
    name: "Camisa Blanca",
    sku: "CAM-BLA-M",
    price: 150,
    compareAtPrice: null,
    stock: 10,
    color: "Blanca",
    size: "M",
    imageUrl: null,
  },
  {
    variantId: "v2",
    productId: "p2",
    name: "Pantalon Negro",
    sku: "PAN-NEG-32",
    price: 200,
    compareAtPrice: 250,
    stock: 5,
    color: "Negro",
    size: "32",
    imageUrl: null,
  },
];

describe("ProductSearch Component", () => {
  it("no debe mostrar resultados inicialmente", () => {
    const onSelect = vi.fn();
    render(<ProductSearch variants={mockVariants} onSelect={onSelect} id="search-input" />);

    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("debe filtrar productos por SKU", async () => {
    const onSelect = vi.fn();
    render(<ProductSearch variants={mockVariants} onSelect={onSelect} id="search-input" />);

    const input = screen.getByPlaceholderText(/Escribe SKU/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "CAM" } });

    const option = await screen.findByText(/Camisa Blanca/i);
    expect(option).toBeInTheDocument();
    expect(screen.queryByText(/Pantalon Negro/i)).not.toBeInTheDocument();
  });

  it("debe filtrar productos por Color (insensible a mayúsculas)", async () => {
    const onSelect = vi.fn();
    render(<ProductSearch variants={mockVariants} onSelect={onSelect} id="search-input" />);

    const input = screen.getByPlaceholderText(/Escribe SKU/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "negro" } });

    const option = await screen.findByText(/Pantalon Negro/i);
    expect(option).toBeInTheDocument();
  });

  it("debe llamar a onSelect al elegir una opción", async () => {
    const onSelect = vi.fn();
    render(<ProductSearch variants={mockVariants} onSelect={onSelect} id="search-input" />);

    const input = screen.getByPlaceholderText(/Escribe SKU/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "Camisa" } });

    const option = await screen.findByRole("option");

    fireEvent.mouseDown(option);
    fireEvent.mouseUp(option);
    fireEvent.click(option);

    await act(async () => {});

    expect(onSelect).toHaveBeenCalledWith(mockVariants[0]);
  });
});
