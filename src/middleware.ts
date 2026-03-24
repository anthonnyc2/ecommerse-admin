import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isApi = path.startsWith("/api");

  // Definir orígenes permitidos
  const allowedOrigins = [
    "https://rb-admin-panel.vercel.app",
    "https://raquelboutique.vercel.app",
    // "http://localhost:3000",
    // "http://localhost:4321", // Astro default port
  ];

  const origin = request.headers.get("origin");

  // Para peticiones API, verificamos el origen o el referer
  if (isApi) {
    const referer = request.headers.get("referer");
    const isAllowedOrigin = origin && allowedOrigins.includes(origin);
    const isAllowedReferer = referer && allowedOrigins.some((ao) => referer.startsWith(ao));

    // Si no es un origen o referer permitido, bloqueamos
    // Nota: Algunas peticiones directas de servidor (SSR) pueden no traer origin,
    // pero Vercel suele incluirlos en el referer.
    if (origin && !isAllowedOrigin && !isAllowedReferer) {
      return new NextResponse(JSON.stringify({ error: "Forbidden: Origin not allowed" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Si es API, añadimos las cabeceras CORS básicas
  if (isApi && origin && allowedOrigins.includes(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Si no hay usuario y trata de ir a CUALQUIER ruta protegida (que no sea login o api pública)
  // Las rutas /api se consideran públicas para el catálogo por ahora, la seguridad es por Origen
  if (!user && !isApi && path !== "/login") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Si está auth y trata de ir al login o a la raíz, llévalo al dashboard
  if (user && (path === "/login" || path === "/")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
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
