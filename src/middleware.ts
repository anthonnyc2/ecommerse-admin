import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import * as Sentry from "@sentry/nextjs";
import { getRole, isAdmin } from "@/lib/auth/role";

const ALLOWED_ORIGINS = [
  "https://rb-admin-panel.vercel.app",
  "https://raquelboutique.vercel.app",
  "http://localhost:3000",
  "http://localhost:4321", // Astro default port
];

const SUPABASE_AUTH_TIMEOUT_MS = 4000;

// Secciones 100% financieras/operativas — un employee nunca las ve.
// Incluye tanto secciones completas (/dashboard, /finances) como sub-rutas
// específicas dentro de secciones que el employee sí puede usar en general
// (/sales/stats, /inventory/report) porque exponen datos de costo/margen.
const EMPLOYEE_BLOCKED_PATHS = [
  "/dashboard",
  "/finances",
  "/expenses",
  "/collections",
  "/bot",
  "/sales/stats",
  "/inventory/report",
  "/users",
];

function isBlockedForEmployee(path: string): boolean {
  return EMPLOYEE_BLOCKED_PATHS.some(
    (blocked) => path === blocked || path.startsWith(blocked + "/"),
  );
}

function isForbiddenApiOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const isAllowedOrigin = origin && ALLOWED_ORIGINS.includes(origin);
  const isAllowedReferer = referer && ALLOWED_ORIGINS.some((ao) => referer.startsWith(ao));

  // Nota: Algunas peticiones directas de servidor (SSR) pueden no traer origin,
  // pero Vercel suele incluirlos en el referer.
  return Boolean(origin && !isAllowedOrigin && !isAllowedReferer);
}

function applyCorsHeaders(response: NextResponse, request: NextRequest): void {
  const origin = request.headers.get("origin");
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }
}

function createTimeoutFetch(timeoutMs: number): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
}

async function getAuthenticatedUser(request: NextRequest, response: NextResponse) {
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { fetch: createTimeoutFetch(SUPABASE_AUTH_TIMEOUT_MS) },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set({
              name,
              value,
              ...options,
            });
          });
        },
      },
    },
  );

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      Sentry.captureException(error);
      return { user: null, timedOut: true };
    }

    return { user, timedOut: false };
  } catch (error) {
    Sentry.captureException(error);
    return { user: null, timedOut: true };
  }
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isApi = path.startsWith("/api");

  // Para peticiones API, verificamos el origen o el referer.
  // Si no es un origen o referer permitido, bloqueamos.
  if (isApi && isForbiddenApiOrigin(request)) {
    return new NextResponse(JSON.stringify({ error: "Forbidden: Origin not allowed" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Las rutas /api se consideran públicas para el catálogo, la seguridad es por Origen.
  // Ningún route handler usa el resultado de auth aquí, así que nos saltamos Supabase.
  if (isApi) {
    applyCorsHeaders(response, request);
    return response;
  }

  const { user, timedOut } = await getAuthenticatedUser(request, response);

  // Si Supabase no respondió a tiempo, dejamos pasar la petición en vez de
  // bloquear el panel completo por una falla transitoria del servicio de auth.
  if (timedOut) {
    return response;
  }

  // Si no hay usuario y trata de ir a CUALQUIER ruta protegida (que no sea login)
  if (!user && path !== "/login") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (user) {
    const role = getRole(user);
    const landingPath = isAdmin(role) ? "/dashboard" : "/sales";

    // Si está auth y trata de ir al login o a la raíz, llévalo a su landing según rol
    if (path === "/login" || path === "/") {
      return NextResponse.redirect(new URL(landingPath, request.url));
    }

    // Un employee no puede ver secciones financieras/operativas, sin importar la URL exacta
    if (!isAdmin(role) && isBlockedForEmployee(path)) {
      return NextResponse.redirect(new URL("/sales", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - icon.svg
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg).*)",
  ],
};
