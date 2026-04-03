import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import SizeSelect, { PRODUCT_SIZES } from "./SizeSelect";
import React from "react";

describe("SizeSelect Component", () => {
  it("debe renderizar todas las tallas estáticas", () => {
    render(<SizeSelect name="size" />);

    PRODUCT_SIZES.forEach((size) => {
      expect(screen.getByText(size)).toBeInTheDocument();
    });
  });

  it("debe llamar a onChange al seleccionar una talla", () => {
    const onChange = vi.fn();
    render(<SizeSelect name="size" onChange={onChange} />);

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "M" } });

    expect(onChange).toHaveBeenCalledWith("M");
  });

  it("debe marcar la opción por defecto correctamente", () => {
    render(<SizeSelect name="size" value="L" />);

    expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("L");
  });
});
