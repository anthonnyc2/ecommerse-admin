import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminUser, IUserRepository } from "@/core/domain/repositories/IUserRepository";
import { getRole, type Role } from "@/lib/auth/role";

export class SupabaseUserRepository implements IUserRepository {
  constructor(private adminClient: SupabaseClient) {}

  async listUsers(): Promise<AdminUser[]> {
    const { data, error } = await this.adminClient.auth.admin.listUsers();
    if (error) throw new Error(error.message);

    return data.users.map((u) => ({
      id: u.id,
      email: u.email ?? "",
      role: getRole(u),
      createdAt: u.created_at,
    }));
  }

  async createUser(email: string, password: string, role: Role): Promise<AdminUser> {
    const { data, error } = await this.adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role },
    });
    if (error) throw new Error(error.message);

    return {
      id: data.user.id,
      email: data.user.email ?? "",
      role,
      createdAt: data.user.created_at,
    };
  }

  async updateUserRole(userId: string, role: Role): Promise<AdminUser> {
    const { data, error } = await this.adminClient.auth.admin.updateUserById(userId, {
      app_metadata: { role },
    });
    if (error) throw new Error(error.message);

    return {
      id: data.user.id,
      email: data.user.email ?? "",
      role,
      createdAt: data.user.created_at,
    };
  }
}
