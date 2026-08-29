import { describe, it, expect, vi, beforeEach } from "vitest";
import * as Sentry from "@sentry/nextjs";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getRole, isAdmin, getCurrentRole, requireAdmin } from "./role";

vi.mock("@sentry/nextjs", () => ({
  captureMessage: vi.fn(),
}));

function makeUser(appMetadata: Record<string, unknown>): User {
  return {
    id: "user-1",
    app_metadata: appMetadata,
  } as User;
}

function makeSupabase(user: User | null): SupabaseClient {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } }),
    },
  } as unknown as SupabaseClient;
}

describe("getRole", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve admin cuando app_metadata.role es admin", () => {
    expect(getRole(makeUser({ role: "admin" }))).toBe("admin");
  });

  it("devuelve employee cuando app_metadata.role es employee", () => {
    expect(getRole(makeUser({ role: "employee" }))).toBe("employee");
  });

  it("por defecto es employee cuando app_metadata.role falta", () => {
    expect(getRole(makeUser({}))).toBe("employee");
  });

  it("por defecto es employee cuando app_metadata.role tiene un valor inválido", () => {
    expect(getRole(makeUser({ role: "superadmin" }))).toBe("employee");
  });

  it("emite un warning a Sentry cuando el rol falta o es inválido", () => {
    getRole(makeUser({}));
    expect(Sentry.captureMessage).toHaveBeenCalledWith(
      expect.stringContaining("user-1"),
      expect.objectContaining({ level: "warning" }),
    );
  });

  it("no emite warning a Sentry cuando el rol es válido", () => {
    getRole(makeUser({ role: "admin" }));
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });
});

describe("isAdmin", () => {
  it("devuelve true para admin", () => {
    expect(isAdmin("admin")).toBe(true);
  });

  it("devuelve false para employee", () => {
    expect(isAdmin("employee")).toBe(false);
  });
});

describe("getCurrentRole", () => {
  it("devuelve el rol del usuario autenticado", async () => {
    const supabase = makeSupabase(makeUser({ role: "admin" }));
    expect(await getCurrentRole(supabase)).toBe("admin");
  });

  it("devuelve employee cuando no hay usuario autenticado", async () => {
    const supabase = makeSupabase(null);
    expect(await getCurrentRole(supabase)).toBe("employee");
  });
});

describe("requireAdmin", () => {
  it("devuelve el usuario cuando es admin", async () => {
    const admin = makeUser({ role: "admin" });
    const supabase = makeSupabase(admin);
    expect(await requireAdmin(supabase)).toBe(admin);
  });

  it("lanza error cuando el usuario es employee", async () => {
    const supabase = makeSupabase(makeUser({ role: "employee" }));
    await expect(requireAdmin(supabase)).rejects.toThrow("No autorizado");
  });

  it("lanza error cuando no hay usuario autenticado", async () => {
    const supabase = makeSupabase(null);
    await expect(requireAdmin(supabase)).rejects.toThrow("No autorizado");
  });
});
