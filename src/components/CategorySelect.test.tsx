import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import CategorySelect from "./CategorySelect";
import React from "react";

// Mock del cliente
vi.mock("@/infrastructure/supabase/client", () => ({
  createClient: () => ({}),
}));

// Mock del repositorio
vi.mock("@/infrastructure/supabase/SupabaseProductRepository", () => {
  return {
    SupabaseProductRepository: class {
      getAllCategories = vi.fn().mockResolvedValue([
        { id: "cat1", name: "Blusas" },
        { id: "cat2", name: "Pantalones" },
      ]);
    },
  };
});

describe("CategorySelect Component", () => {
  it("debe cargar y mostrar las categorías correctamente", async () => {
    render(<CategorySelect name="category" />);

    const option = await screen.findByText("Blusas", {}, { timeout: 3000 });
    expect(option).toBeInTheDocument();
    expect(screen.getByText("Pantalones")).toBeInTheDocument();
  });

  it("debe llamar a onChange al cambiar la selección", async () => {
    const onChange = vi.fn();
    render(<CategorySelect name="category" onChange={onChange} />);

    await screen.findByText("Pantalones");

    const select = screen.getByRole("combobox");
    fireEvent.change(select, { target: { value: "cat2" } });

    expect(onChange).toHaveBeenCalledWith("cat2");
  });
});
