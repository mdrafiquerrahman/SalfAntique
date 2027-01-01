import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function copyAuthState(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) {
    to.cookies.set(cookie);
  }
  for (const header of ["cache-control", "expires", "pragma"]) {
    const val = from.headers.get(header);
    if (val) to.headers.set(header, val);
  }
  return to;
}

export async function updateSession(request: NextRequest) {
  const host = (request.headers.get("host") || "").toLowerCase();
  const isAdminSubdomain =
    host === "admin.ethenicglitz.com" ||
    host.startsWith("admin.localhost") ||
    host.startsWith("admin.");

  const { pathname } = request.nextUrl;

  // Never intercept API routes on either domain
  if (pathname.startsWith("/api/")) {
    return NextResponse.next({ request });
  }

  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");

  // Public storefront requests skip auth session checks for speed
  if (!isAdminSubdomain && !isAdminPath) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
        if (headers) {
          Object.entries(headers).forEach(([headerKey, value]) =>
            supabaseResponse.headers.set(headerKey, value)
          );
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (isAdminSubdomain) {
    const isLogin = pathname === "/login" || pathname === "/admin/login";
    const internalPath = isAdminPath
      ? pathname
      : pathname === "/"
        ? "/admin"
        : `/admin${pathname}`;

    if (!user && !isLogin) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      return copyAuthState(supabaseResponse, NextResponse.redirect(loginUrl));
    }

    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = internalPath;
    return copyAuthState(
      supabaseResponse,
      NextResponse.rewrite(rewriteUrl, { request })
    );
  }

  // Main domain /admin/* fallback access
  const isLoginRoute = pathname.startsWith("/admin/login");
  if (!user && !isLoginRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    return copyAuthState(supabaseResponse, NextResponse.redirect(loginUrl));
  }

  return supabaseResponse;
}
