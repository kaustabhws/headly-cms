import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  checkRateLimit,
  createRateLimitHeaders,
  getClientIpAddress,
} from "@/lib/rate-limit";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/onboarding(.*)",
  "/post-auth(.*)",
]);

function getApiRateLimitPolicy(pathname: string, method: string) {
  const isMutation =
    method === "POST" ||
    method === "PUT" ||
    method === "PATCH" ||
    method === "DELETE";

  if (pathname.startsWith("/api/public/")) {
    return {
      bucket: "public-api",
      limit: 120,
      windowMs: 60_000,
    };
  }

  if (pathname.includes("/keys")) {
    return {
      bucket: isMutation ? "keys-write" : "keys-read",
      limit: isMutation ? 15 : 60,
      windowMs: 60_000,
    };
  }

  if (isMutation) {
    return {
      bucket: "private-write",
      limit: 80,
      windowMs: 60_000,
    };
  }

  return {
    bucket: "private-read",
    limit: 240,
    windowMs: 60_000,
  };
}

export default clerkMiddleware(async (auth, req) => {
  const pathname = req.nextUrl.pathname;
  const method = req.method.toUpperCase();
  const isApiRoute = pathname.startsWith("/api/");

  if (isApiRoute && !pathname.startsWith("/api/public/")) {
    await auth.protect();
  }

  if (isProtectedRoute(req)) {
    await auth.protect();
  }

  if (!isApiRoute || method === "OPTIONS") {
    return;
  }

  const clientIp = getClientIpAddress(req.headers);
  const policy = getApiRateLimitPolicy(pathname, method);
  const limitResult = checkRateLimit({
    key: `proxy:${policy.bucket}:ip:${clientIp}`,
    limit: policy.limit,
    windowMs: policy.windowMs,
  });

  if (limitResult.allowed) {
    return;
  }

  return NextResponse.json(
    {
      success: false,
      message: "Too many requests. Please retry shortly.",
    },
    {
      status: 429,
      headers: createRateLimitHeaders(limitResult),
    },
  );
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
