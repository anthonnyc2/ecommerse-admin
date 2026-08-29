import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";

const mockGetUser = vi.fn();

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({
    auth: { getUser: mockGetUser },
  })),
}));

vi.mock("@sentry/nextjs", () => ({
  captureException: vi.fn(),
  captureMessage: vi.fn(),
}));

const { middleware } = await import("./middleware");

function makeUser(role?: string): User {
  return {
    id: "user-1",
    app_metadata: role ? { role } : {},
  } as User;
}

function makeRequest(path: string): NextRequest {
  return new NextRequest(new URL(`http://localhost:3000${path}`));
}

const LOCATION_HEADER = "location";
const DASHBOARD_PATH = "/dashboard";

function getRedirectLocation(res: Response): string | null {
  return res.headers.get(LOCATION_HEADER);
}

describe("middleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-key";
  });

  it("redirige a /login si no hay usuario y la ruta no es /login", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    const res = await middleware(makeRequest(DASHBOARD_PATH));
    expect(getRedirectLocation(res)).toContain("/login");
  });

  it("no redirige si no hay usuario y ya está en /login", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    const res = await middleware(makeRequest("/login"));
    expect(getRedirectLocation(res)).toBeNull();
  });

  it("deja pasar la petición sin chequeo de auth si Supabase Auth hace timeout (comportamiento preexistente)", async () => {
    mockGetUser.mockRejectedValue(new Error("timeout"));
    const res = await middleware(makeRequest("/finances"));
    expect(getRedirectLocation(res)).toBeNull();
  });

  it("admin en /login es redirigido a /dashboard", async () => {
    mockGetUser.mockResolvedValue({ data: { user: makeUser("admin") }, error: null });
    const res = await middleware(makeRequest("/login"));
    expect(getRedirectLocation(res)).toContain(DASHBOARD_PATH);
  });

  it("employee en /login es redirigido a /sales, no a /dashboard", async () => {
    mockGetUser.mockResolvedValue({ data: { user: makeUser("employee") }, error: null });
    const res = await middleware(makeRequest("/login"));
    expect(getRedirectLocation(res)).toContain("/sales");
  });

  it("employee en / es redirigido a /sales", async () => {
    mockGetUser.mockResolvedValue({ data: { user: makeUser("employee") }, error: null });
    const res = await middleware(makeRequest("/"));
    expect(getRedirectLocation(res)).toContain("/sales");
  });

  it("employee sin rol seteado (fail-closed) es tratado como employee", async () => {
    mockGetUser.mockResolvedValue({ data: { user: makeUser() }, error: null });
    const res = await middleware(makeRequest("/finances"));
    expect(getRedirectLocation(res)).toContain("/sales");
  });

  it.each([
    DASHBOARD_PATH,
    "/finances",
    "/expenses",
    "/collections",
    "/bot",
    "/sales/stats",
    "/inventory/report",
  ])("employee navegando directo a %s es redirigido a /sales", async (path) => {
    mockGetUser.mockResolvedValue({ data: { user: makeUser("employee") }, error: null });
    const res = await middleware(makeRequest(path));
    expect(getRedirectLocation(res)).toContain("/sales");
  });

  it.each([
    DASHBOARD_PATH,
    "/finances",
    "/expenses",
    "/collections",
    "/bot",
    "/sales",
    "/sales/stats",
    "/inventory/report",
    "/products",
  ])("admin puede acceder a %s sin redirect", async (path) => {
    mockGetUser.mockResolvedValue({ data: { user: makeUser("admin") }, error: null });
    const res = await middleware(makeRequest(path));
    expect(getRedirectLocation(res)).toBeNull();
  });

  it.each(["/sales", "/inventory"])(
    "employee puede acceder a %s (sección padre) sin redirect",
    async (path) => {
      mockGetUser.mockResolvedValue({ data: { user: makeUser("employee") }, error: null });
      const res = await middleware(makeRequest(path));
      expect(getRedirectLocation(res)).toBeNull();
    },
  );
});
