import type { Role } from "@/lib/auth/role";

export interface AdminUser {
  id: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface IUserRepository {
  listUsers(): Promise<AdminUser[]>;
  createUser(email: string, password: string, role: Role): Promise<AdminUser>;
  updateUserRole(userId: string, role: Role): Promise<AdminUser>;
}
