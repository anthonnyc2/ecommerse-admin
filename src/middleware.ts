import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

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

  const path = request.nextUrl.pathname;

  // Si no está auth y trata de ir al admin, llévalo al login
  if (
    !user &&
    (path.startsWith("/dashboard") ||
      path.startsWith("/products") ||
      path.startsWith("/inventory") ||
      path.startsWith("/sales"))
  ) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Si está auth y trata de ir al login o root, llévalo al dashboard
  if (user && (path === "/login" || path === "/")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Si nadie está logueado y va a root, va a login
  if (!user && path === "/") {
    return NextResponse.redirect(new URL("/login", request.url));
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
     * - api (API routes except maybe future protected ones)
     */
    "/((?!_next/static|_next/image|favicon.ico|api).*)",
  ],
};
