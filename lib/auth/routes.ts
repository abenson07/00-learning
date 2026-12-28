const PUBLIC_EXACT = ["/", "/privacy", "/login", "/signup"];
const PUBLIC_PREFIX = ["/auth/", "/api/jobs/"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_EXACT.includes(pathname) || PUBLIC_PREFIX.some((p) => pathname.startsWith(p));
}

/** Only addresses on this site; anything else falls back. */
export function safeReturnPath(next: unknown, fallback = "/"): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u001f]/.test(next)) return fallback;
  return next;
}

export const LEGACY_REDIRECTS = [
  { source: "/login", destination: "/auth/login" },
  { source: "/signup", destination: "/auth/sign-up" },
  { source: "/tracks", destination: "/courses" },
  { source: "/tracks/:slug", destination: "/courses/:slug" },
  { source: "/tracks/:slug/lessons/:lessonId", destination: "/courses/:slug/lessons/:lessonId" },
  { source: "/lessons/:path*", destination: "/courses/movie-tracker" },
  { source: "/lesson-plan", destination: "/courses/movie-tracker" },
  { source: "/protected", destination: "/" },
];
