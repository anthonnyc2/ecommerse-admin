import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdateUserRole } from "./UpdateUserRole";
import { IUserRepository } from "../domain/repositories/IUserRepository";

describe("UpdateUserRole Use Case", () => {
  let updateUserRole: UpdateUserRole;
  let mockUserRepo: IUserRepository;

  beforeEach(() => {
    mockUserRepo = {
      listUsers: vi.fn(),
      createUser: vi.fn(),
      updateUserRole: vi.fn(),
    } as unknown as IUserRepository;

    updateUserRole = new UpdateUserRole(mockUserRepo);
  });

  it("actualiza el rol cuando los datos son válidos", async () => {
    const updated = {
      id: "u1",
      email: "empleado@raquelboutique.com",
      role: "admin" as const,
      createdAt: "2026-01-01",
    };
    vi.mocked(mockUserRepo.updateUserRole).mockResolvedValue(updated);

    const result = await updateUserRole.execute("u1", "admin", "u2");

    expect(result).toEqual(updated);
    expect(mockUserRepo.updateUserRole).toHaveBeenCalledWith("u1", "admin");
  });

  it("rechaza un userId vacío sin llamar al repositorio", async () => {
    await expect(updateUserRole.execute("", "admin", "u2")).rejects.toThrow(
      "ID de usuario requerido",
    );
    expect(mockUserRepo.updateUserRole).not.toHaveBeenCalled();
  });

  it("rechaza un rol inválido sin llamar al repositorio", async () => {
    await expect(
      updateUserRole.execute("u1", "superadmin" as unknown as "admin", "u2"),
    ).rejects.toThrow("Rol inválido");
    expect(mockUserRepo.updateUserRole).not.toHaveBeenCalled();
  });

  it("propaga el error si el repositorio falla", async () => {
    vi.mocked(mockUserRepo.updateUserRole).mockRejectedValue(new Error("User not found"));

    await expect(updateUserRole.execute("u1", "admin", "u2")).rejects.toThrow("User not found");
  });

  it("rechaza que un admin se quite su propio rol de admin", async () => {
    await expect(updateUserRole.execute("u1", "employee", "u1")).rejects.toThrow(
      "No puedes cambiar tu propio rol",
    );
    expect(mockUserRepo.updateUserRole).not.toHaveBeenCalled();
  });

  it("permite que un admin se reafirme a sí mismo como admin (no-op válido)", async () => {
    const updated = {
      id: "u1",
      email: "admin@raquelboutique.com",
      role: "admin" as const,
      createdAt: "2026-01-01",
    };
    vi.mocked(mockUserRepo.updateUserRole).mockResolvedValue(updated);

    const result = await updateUserRole.execute("u1", "admin", "u1");

    expect(result).toEqual(updated);
  });
});
