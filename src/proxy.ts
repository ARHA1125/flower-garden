import { NextResponse, type NextRequest } from "next/server";

const ROOT_DOMAIN = (
  process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim() || "flowergarden.fazemii01.dev"
)
  .toLowerCase()
  .replace(/^https?:\/\//, "")
  .replace(/\/+$/, "");

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "app",
  "api",
  "admin",
  "cdn",
  "static",
  "mail",
]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    /\.[a-z0-9]+$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const hostHeader =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const hostname = hostHeader.split(",")[0].trim().split(":")[0].toLowerCase();

  if (
    !hostname ||
    hostname === ROOT_DOMAIN ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".vercel.app")
  ) {
    return NextResponse.next();
  }

  const suffix = `.${ROOT_DOMAIN}`;
  if (!hostname.endsWith(suffix)) {
    return NextResponse.next();
  }

  const subdomain = hostname.slice(0, -suffix.length);
  if (
    !subdomain ||
    subdomain.includes(".") ||
    RESERVED_SUBDOMAINS.has(subdomain)
  ) {
    return NextResponse.next();
  }

  if (pathname === "/") {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = `/${subdomain}`;
    return NextResponse.rewrite(rewriteUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
