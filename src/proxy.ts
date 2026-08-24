import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// "/" is the marketing landing page (must stay reachable signed-out),
// "/count-entry" is the magic-link inventory-count entry point (its own
// Clerk-independent auth, see resolveAuthContext.ts's count_session
// fallback), and "/owner-console" is the app-owner-only usage console — a
// third, separate auth mechanism (utils/ownerAuth.ts on the backend) that
// has nothing to do with Clerk or any tenant. None of these should be
// gated by auth.protect() here.
const isPublicRoute = createRouteMatcher(["/", "/sign-in(.*)", "/sign-up(.*)", "/count-entry(.*)", "/owner-console(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/:path*",
  ],
};
