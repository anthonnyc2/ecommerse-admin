import { AdminUser, IUserRepository } from "../domain/repositories/IUserRepository";
import { Role } from "@/lib/auth/role";

export class UpdateUserRole {
  constructor(private userRepository: IUserRepository) {}

  // currentUserId identifica a quien hace el cambio: un admin no puede
  // quitarse su propio rol de admin (evita quedar bloqueado de /users
  // en medio de su propia sesión, ya que el rol se lee en vivo por request).
  async execute(userId: string, role: Role, currentUserId: string): Promise<AdminUser> {
    if (!userId) throw new Error("ID de usuario requerido");
    if (role !== "admin" && role !== "employee") {
      throw new Error("Rol inválido");
    }
    if (userId === currentUserId && role !== "admin") {
      throw new Error("No puedes cambiar tu propio rol");
    }

    return this.userRepository.updateUserRole(userId, role);
  }
}
