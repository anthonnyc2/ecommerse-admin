import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateUser } from "./CreateUser";
import { IUserRepository } from "../domain/repositories/IUserRepository";

const VALID_EMAIL = "empleado@raquelboutique.com";
// eslint-disable-next-line sonarjs/no-hardcoded-passwords -- test fixture, not a real credential
const VALID_PASSWORD = "Password123";

describe("CreateUser Use Case", () => {
  let createUser: CreateUser;
  let mockUserRepo: IUserRepository;

  beforeEach(() => {
    mockUserRepo = {
      listUsers: vi.fn(),
      createUser: vi.fn(),
      updateUserRole: vi.fn(),
    } as unknown as IUserRepository;

    createUser = new CreateUser(mockUserRepo);
  });

  it("crea un usuario cuando los datos son válidos", async () => {
    const created = {
      id: "u1",
      email: VALID_EMAIL,
      role: "employee" as const,
      createdAt: "2026-01-01",
    };
    vi.mocked(mockUserRepo.createUser).mockResolvedValue(created);

    const result = await createUser.execute(VALID_EMAIL, VALID_PASSWORD, "employee");

    expect(result).toEqual(created);
    expect(mockUserRepo.createUser).toHaveBeenCalledWith(VALID_EMAIL, VALID_PASSWORD, "employee");
  });

  it("rechaza un email vacío o inválido sin llamar al repositorio", async () => {
    await expect(createUser.execute("", VALID_PASSWORD, "employee")).rejects.toThrow(
      "Email inválido",
    );
    await expect(createUser.execute("no-es-un-email", VALID_PASSWORD, "employee")).rejects.toThrow(
      "Email inválido",
    );
    expect(mockUserRepo.createUser).not.toHaveBeenCalled();
  });

  it("rechaza una contraseña menor a 8 caracteres", async () => {
    await expect(createUser.execute(VALID_EMAIL, "short", "employee")).rejects.toThrow(
      "8 caracteres",
    );
    expect(mockUserRepo.createUser).not.toHaveBeenCalled();
  });

  it("rechaza un rol inválido", async () => {
    await expect(
      createUser.execute(VALID_EMAIL, VALID_PASSWORD, "superadmin" as unknown as "admin"),
    ).rejects.toThrow("Rol inválido");
    expect(mockUserRepo.createUser).not.toHaveBeenCalled();
  });

  it("propaga el error si el repositorio falla (ej. email duplicado)", async () => {
    vi.mocked(mockUserRepo.createUser).mockRejectedValue(
      new Error("A user with this email already exists"),
    );

    await expect(createUser.execute(VALID_EMAIL, VALID_PASSWORD, "employee")).rejects.toThrow(
      "already exists",
    );
  });
});
