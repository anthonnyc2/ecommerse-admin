import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseUserRepository } from "../../../infrastructure/supabase/SupabaseUserRepository";

/**
 * TEST DE INTEGRACIÓN: SupabaseUserRepository
 *
 * A diferencia de las Server Actions de /users (que dependen de cookies()
 * y solo funcionan dentro de un request real de Next.js), este repositorio
 * usa el service-role admin client directamente — no depende de sesión ni
 * de contexto de request, así que sí se puede probar contra Supabase real
 * como cualquier otro repositorio de este proyecto.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// eslint-disable-next-line sonarjs/no-hardcoded-passwords -- test fixture, not a real credential
const TEST_PASSWORD = "Password123!";

describe("SupabaseUserRepository Integration", () => {
  let repository: SupabaseUserRepository;
  const createdUserIds: string[] = [];

  beforeAll(() => {
    repository = new SupabaseUserRepository(adminClient);
  });

  afterAll(async () => {
    await Promise.all(createdUserIds.map((id) => adminClient.auth.admin.deleteUser(id)));
  });

  function uniqueEmail(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`;
  }

  it("crea un usuario con el rol indicado", async () => {
    const email = uniqueEmail("employee");
    const user = await repository.createUser(email, TEST_PASSWORD, "employee");
    createdUserIds.push(user.id);

    expect(user.email).toBe(email);
    expect(user.role).toBe("employee");
  });

  it("lista usuarios incluyendo el rol leído desde app_metadata", async () => {
    const email = uniqueEmail("admin");
    const user = await repository.createUser(email, TEST_PASSWORD, "admin");
    createdUserIds.push(user.id);

    const users = await repository.listUsers();
    const found = users.find((u) => u.id === user.id);

    expect(found).toBeDefined();
    expect(found?.role).toBe("admin");
  });

  it("actualiza el rol de un usuario existente sin perder otros campos de app_metadata", async () => {
    const email = uniqueEmail("toggle");
    const user = await repository.createUser(email, TEST_PASSWORD, "employee");
    createdUserIds.push(user.id);

    const updated = await repository.updateUserRole(user.id, "admin");
    expect(updated.role).toBe("admin");

    // Verifica que el merge preservó provider/providers en vez de reemplazar
    // por completo app_metadata (comportamiento confirmado de GoTrue).
    const { data } = await adminClient.auth.admin.getUserById(user.id);
    expect(data.user?.app_metadata.provider).toBe("email");
    expect(data.user?.app_metadata.role).toBe("admin");
  });

  it("lanza un error legible al crear con un email duplicado", async () => {
    const email = uniqueEmail("dup");
    const user = await repository.createUser(email, TEST_PASSWORD, "employee");
    createdUserIds.push(user.id);

    await expect(repository.createUser(email, TEST_PASSWORD, "employee")).rejects.toThrow();
  });
});
