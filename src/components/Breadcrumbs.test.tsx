import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import Breadcrumbs from "./Breadcrumbs";
import React from "react";

describe("Breadcrumbs Component", () => {
  it("debe renderizar todos los elementos del breadcrumb", () => {
    const items = [
      { label: "Inicio", href: "/" },
      { label: "Ventas", href: "/sales" },
      { label: "Nueva Venta" },
    ];

    render(<Breadcrumbs items={items} />);

    expect(screen.getByText("Ventas")).toBeInTheDocument();
    expect(screen.getByText("Nueva Venta")).toBeInTheDocument();
  });

  it("debe tener los enlaces correctos (excepto el último si no tiene href)", () => {
    const items = [{ label: "Catálogo", href: "/catalog" }, { label: "Productos" }];

    render(<Breadcrumbs items={items} />);

    const catalogLink = screen.getByRole("link", { name: /Catálogo/i });
    expect(catalogLink).toHaveAttribute("href", "/catalog");

    // El último elemento no tiene link si no tiene href
    const productsElement = screen.getByText("Productos");
    expect(productsElement.tagName).not.toBe("A");
  });

  it("debe renderizar el ícono de Home con la etiqueta 'Inicio'", () => {
    render(<Breadcrumbs items={[]} />);

    // El accessible name lo da el span sr-only
    const homeLink = screen.getByRole("link", { name: /Inicio/i });
    expect(homeLink).toHaveAttribute("href", "/");
  });
});
