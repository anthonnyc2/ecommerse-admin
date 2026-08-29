import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import UsersClient from "./UsersClient";
import type { AdminUser } from "@/core/domain/repositories/IUserRepository";

vi.mock("./actions", () => ({
  createUserAction: vi.fn(),
  updateUserRoleAction: vi.fn(),
}));

const users: AdminUser[] = [
  { id: "u1", email: "admin@raquelboutique.com", role: "admin", createdAt: "2026-01-01" },
  { id: "u2", email: "empleado@raquelboutique.com", role: "employee", createdAt: "2026-01-02" },
];

describe("UsersClient", () => {
  it("no muestra el control de rol como editable en la fila del usuario actual", () => {
    render(<UsersClient users={users} currentUserId="u1" />);

    const roleSelects = screen.getAllByRole("combobox") as HTMLSelectElement[];
    const ownSelect = roleSelects.find((s) => s.closest("tr")?.textContent?.includes("(tú)"));

    expect(ownSelect).toBeDisabled();
  });

  it("permite editar el rol de otro usuario (no el propio)", () => {
    render(<UsersClient users={users} currentUserId="u1" />);

    const roleSelects = screen.getAllByRole("combobox") as HTMLSelectElement[];
    const otherSelect = roleSelects.find((s) => !s.closest("tr")?.textContent?.includes("(tú)"));

    expect(otherSelect).not.toBeDisabled();
  });

  it("abre el formulario de creación al hacer clic en Nuevo Usuario", () => {
    render(<UsersClient users={users} currentUserId="u1" />);

    expect(screen.queryByLabelText(/Email \*/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByText(/Nuevo Usuario/i));

    expect(screen.getByLabelText(/Email \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Contraseña temporal \*/i)).toBeInTheDocument();
  });

  it("muestra un mensaje cuando no hay usuarios", () => {
    render(<UsersClient users={[]} currentUserId={null} />);

    expect(screen.getByText(/No hay usuarios registrados/i)).toBeInTheDocument();
  });
});
