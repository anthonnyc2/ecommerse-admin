import { cache } from "react";
import * as Sentry from "@sentry/nextjs";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export type Role = "admin" | "employee";

const VALID_ROLES: Role[] = ["admin", "employee"];

// Fail-closed by design: any user without a valid role (missing app_metadata.role,
// or a value outside VALID_ROLES) is treated as the least-privileged role. This
// means a newly created Supabase Auth user is an "employee" until explicitly
// promoted — including the app owner on first deploy, so promoting the owner's
// account is a required rollout step (see issue #1).
export function getRole(user: User): Role {
  const rawRole = user.app_metadata?.role;

  if (VALID_ROLES.includes(rawRole as Role)) {
    return rawRole as Role;
  }

  Sentry.captureMessage(`User ${user.id} has no valid role set — defaulting to employee`, {
    level: "warning",
  });
  return "employee";
}

export function isAdmin(role: Role): boolean {
  return role === "admin";
}

// Wrapped in React's cache() so calling this from both layout.tsx and a nested
// page.tsx in the same request only hits Supabase Auth once, not twice.
export const getCurrentRole = cache(async (supabase: SupabaseClient): Promise<Role> => {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return "employee";
  }

  return getRole(user);
});

// Guard for admin-only Server Actions. Throws instead of returning a boolean
// so a call site can't accidentally ignore the result and proceed anyway.
export async function requireAdmin(supabase: SupabaseClient): Promise<User> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || getRole(user) !== "admin") {
    throw new Error("No autorizado");
  }

  return user;
}
