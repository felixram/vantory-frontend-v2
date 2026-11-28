import { NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { DEMO_MODE_COOKIE } from "@/lib/demo/mode";

// "/" is the marketing landing page (must stay reachable signed-out),
// "/count-entry" is the magic-link inventory-count entry point (its own
// Clerk-independent auth, see resolveAuthContext.ts's count_session
// fallback), and "/owner-console" is the app-owner-only usage console — a
// third, separate auth mechanism (utils/ownerAuth.ts on the backend) that
// has nothing to do with Clerk or any tenant. None of these should be
// gated by auth.protect() here. ("/demo" doesn't need an entry here — it
// always redirects below before this matcher is even consulted.)
const isPublicRoute = createRouteMatcher(["/", "/sign-in(.*)", "/sign-up(.*)", "/count-entry(.*)", "/owner-console(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  const { pathname } = req.nextUrl;

  // /demo is the one entry point: it redirects into the real app
  // (/dashboard, served by the exact same page files as everyone else —
  // no duplicated UI code for those 16 sections) and sets the
  // vantory_demo cookie. From there on, every ordinary in-app link the
  // Sidebar etc. render is a plain absolute path like "/products" (not
  // "/demo/products"), so what actually keeps someone "in the demo" past
  // that first click is the cookie, not a URL prefix — checked below for
  // every request, not just ones starting with /demo.
  if (pathname === "/demo" || pathname.startsWith("/demo/")) {
    const target = pathname === "/demo" ? "/dashboard" : pathname.slice("/demo".length);
    const res = NextResponse.redirect(new URL(target, req.url));
    res.cookies.set(DEMO_MODE_COOKIE, "1", { path: "/", sameSite: "lax" });
    return res;
  }

  const hasDemoCookie = !!req.cookies.get(DEMO_MODE_COOKIE);
  // A real Clerk session always wins over a leftover demo cookie — e.g.
  // someone who tried /demo earlier in this browser and has since signed
  // up for real must see their own account, not fixtures.
  const hasRealSession = hasDemoCookie ? !!(await auth()).userId : false;

  if (hasDemoCookie && !hasRealSession) {
    // Demo mode: skip auth.protect() entirely (there's no real session to
    // check) and let trpc.ts / trpc-server.ts's cookie check serve
    // resolver.ts's fixtures instead of a real network/DB call.
    return NextResponse.next();
  }

  if (!isPublicRoute(req)) {
    await auth.protect();
  }

  if (hasDemoCookie) {
    // hasRealSession was true here — clear the stale cookie so it can
    // never again shadow this person's real account on a future request.
    const res = NextResponse.next();
    res.cookies.delete(DEMO_MODE_COOKIE);
    return res;
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/:path*",
  ],
};
