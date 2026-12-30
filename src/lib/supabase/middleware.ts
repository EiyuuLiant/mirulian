import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeNextPath } from "@/lib/utils";
import type { Database } from "@/types/database";

const PUBLIC_EXACT_OR_PREFIX_ROUTES = [
  "/login",
  "/register",
  "/auth",
  "/discover",
  "/anime/",
  "/u/",
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_EXACT_OR_PREFIX_ROUTES.some((route) =>
    route.endsWith("/")
      ? pathname.startsWith(route)
      : pathname === route || pathname.startsWith(`${route}/`),
  );
}

export async function updateSession(request: NextRequest) {
  if (
    request.nextUrl.pathname === "/" &&
    request.nextUrl.searchParams.has("code")
  ) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  if (!user) {
    if (pathname === "/") {
      const discoverUrl = request.nextUrl.clone();
      discoverUrl.pathname = "/discover";
      discoverUrl.search = "";
      return NextResponse.redirect(discoverUrl, 307);
    }

    if (!isPublicPath(pathname)) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (user && (pathname === "/login" || pathname === "/register")) {
    const safeNext = sanitizeNextPath(
      request.nextUrl.searchParams.get("next"),
      "/",
    );
    return NextResponse.redirect(new URL(safeNext, request.url));
  }

  return supabaseResponse;
}
