// Next.js 16 calls the middleware file `proxy.ts`.
//
// Signed-out visitors to the pages in app/(private) are sent to /sign-in and
// returned to the page they asked for afterwards. This is a convenience, not
// the security boundary: these pages contain no data of their own, and every
// API call is verified by FastAPI (api/app/auth.py).
//
// While groups are switched off (lib/features.ts), their pages answer 404.
// Friends have no page of their own: they are a tab on the player's profile.
//
// Requests under /__clerk are forwarded to Clerk. Some networks block the
// clerk.* subdomain that Clerk normally uses; when NEXT_PUBLIC_CLERK_PROXY_URL
// is set at build time, browsers send Clerk's requests here instead (README,
// "Deploy"). The path is always served, so Clerk can check it before the switch.
import { clerkFrontendApiProxy, clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { GROUPS } from "@/lib/features";

const SIGNED_IN_ONLY = ["/groups"];
const GROUP_PAGES = ["/groups", "/join"];
const CLERK_PROXY = ["/__clerk"];

function under(paths: string[], pathname: string): boolean {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

const withClerk = clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;
  if (!GROUPS && under(GROUP_PAGES, pathname)) {
    // No route is called /404, so this renders the normal "not found" page with a 404 status.
    return NextResponse.rewrite(new URL("/404", request.url));
  }
  if (under(SIGNED_IN_ONLY, pathname)) await auth.protect();
});

// Clerk rejects a forwarded request unless it names the public address of this path.
// Clerk's helper reads that from X-Forwarded-Host and X-Forwarded-Proto, which the
// server in front may not send, so they are set from the configured address.
function forwardToClerk(request: NextRequest) {
  const address = process.env.NEXT_PUBLIC_CLERK_PROXY_URL;
  if (!address) return clerkFrontendApiProxy(request);
  const site = new URL(address);
  const headers = new Headers(request.headers);
  headers.set("x-forwarded-host", site.host);
  headers.set("x-forwarded-proto", site.protocol.replace(":", ""));
  return clerkFrontendApiProxy(new Request(request, { headers }));
}

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (under(CLERK_PROXY, request.nextUrl.pathname)) return forwardToClerk(request);
  return withClerk(request, event);
}

export const config = {
  // Skip Next.js internals, static files, and /api (FastAPI verifies tokens itself).
  // Everything under /__clerk runs, including the scripts Clerk serves from there.
  matcher: [
    "/((?!_next|api|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/__clerk/(.*)",
    // The group pages always run, whatever the address ends in: "/groups/x.png" must get the same
    // 404 (or sign-in) as "/groups/x", not slip past as a static file.
    "/groups/:path*",
    "/join/:path*",
  ],
};
