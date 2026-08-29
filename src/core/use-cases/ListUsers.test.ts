import { describe, it, expect, vi, beforeEach } from "vitest";
import { ListUsers } from "./ListUsers";
import { IUserRepository } from "../domain/repositories/IUserRepository";

describe("ListUsers Use Case", () => {
  let listUsers: ListUsers;
  let mockUserRepo: IUserRepository;

  beforeEach(() => {
    mockUserRepo = {
      listUsers: vi.fn(),
      createUser: vi.fn(),
      updateUserRole: vi.fn(),
    } as unknown as IUserRepository;

    listUsers = new ListUsers(mockUserRepo);
  });

  it("devuelve la lista de usuarios del repositorio", async () => {
    const users = [
      { id: "u1", email: "admin@x.com", role: "admin" as const, createdAt: "2026-01-01" },
      { id: "u2", email: "empleado@x.com", role: "employee" as const, createdAt: "2026-01-02" },
    ];
    vi.mocked(mockUserRepo.listUsers).mockResolvedValue(users);

    const result = await listUsers.execute();

    expect(result).toEqual(users);
    expect(mockUserRepo.listUsers).toHaveBeenCalledTimes(1);
  });

  it("devuelve un arreglo vacío si no hay usuarios", async () => {
    vi.mocked(mockUserRepo.listUsers).mockResolvedValue([]);

    const result = await listUsers.execute();

    expect(result).toEqual([]);
  });

  it("propaga el error si el repositorio falla", async () => {
    vi.mocked(mockUserRepo.listUsers).mockRejectedValue(new Error("Auth API error"));

    await expect(listUsers.execute()).rejects.toThrow("Auth API error");
  });
});
