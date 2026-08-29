import { AdminUser, IUserRepository } from "../domain/repositories/IUserRepository";
import { Role } from "@/lib/auth/role";

const MIN_PASSWORD_LENGTH = 8;

// Chequeo simple sin regex (evita backtracking super-lineal): exactamente un
// "@", partes locales/dominio no vacías, y un "." en el dominio que no sea
// el primer ni el último caracter.
function isValidEmail(email: string): boolean {
  const atParts = email.split("@");
  if (atParts.length !== 2) return false;

  const [local, domain] = atParts;
  if (!local || !domain) return false;

  const dotIndex = domain.indexOf(".");
  return dotIndex > 0 && dotIndex < domain.length - 1;
}

export class CreateUser {
  constructor(private userRepository: IUserRepository) {}

  async execute(email: string, password: string, role: Role): Promise<AdminUser> {
    if (!email || !isValidEmail(email)) {
      throw new Error("Email inválido");
    }
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`);
    }
    if (role !== "admin" && role !== "employee") {
      throw new Error("Rol inválido");
    }

    return this.userRepository.createUser(email, password, role);
  }
}
