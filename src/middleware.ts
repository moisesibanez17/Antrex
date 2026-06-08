import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Matcher to protect all administrative dashboard paths
const isDashboardRoute = createRouteMatcher(["/dashboard(.*)"]);

export default clerkMiddleware((auth, req) => {
  const { userId, orgId: rawOrgId, sessionClaims } = auth();
  const orgId = rawOrgId ?? (sessionClaims as any)?.o?.id ?? undefined;

  console.log(`[Middleware] Path: ${req.nextUrl.pathname} | userId: ${userId} | orgId: ${orgId}`);

  if (isDashboardRoute(req)) {
    auth().protect();
  }
});

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)", "/__clerk/:path*"],
};
