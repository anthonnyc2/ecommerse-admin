import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ColorSelect from "./ColorSelect";
import React from "react";

// Mock del cliente
vi.mock("@/infrastructure/supabase/client", () => ({
  createClient: () => ({}),
}));

// Mock del repositorio como una clase simple
vi.mock("@/infrastructure/supabase/SupabaseProductRepository", () => {
  return {
    SupabaseProductRepository: class {
      getAllColors = vi.fn().mockResolvedValue([
        { id: "col1", name: "Rojo" },
        { id: "col2", name: "PRINT" },
      ]);
    },
  };
});

describe("ColorSelect Component", () => {
  it("debe cargar los colores y mostrar 'Print / Animal print' para el color PRINT", async () => {
    render(<ColorSelect name="color" />);

    // findByText ya maneja el waitFor internamente
    const option = await screen.findByText("Rojo", {}, { timeout: 3000 });
    expect(option).toBeInTheDocument();
    expect(screen.getByText("Print / Animal print")).toBeInTheDocument();
  });

  it("debe llamar a onChange al seleccionar un color", async () => {
    const onChange = vi.fn();
    render(<ColorSelect name="color" onChange={onChange} />);

    // Esperamos a que cargue
    await screen.findByText("Rojo");

    const select = screen.getByRole("combobox");
    fireEvent.change(select, { target: { value: "col1" } });

    expect(onChange).toHaveBeenCalledWith("col1");
  });
});
