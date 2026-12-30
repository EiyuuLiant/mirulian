export { cn } from "cn";

export function sanitizeNextPath(
  raw: string | null | undefined,
  fallback = "/",
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }

  const pathnameOnly = trimmed.split(/[?#]/)[0];
  if (pathnameOnly === "/login" || pathnameOnly === "/register") {
    return fallback;
  }

  return trimmed;
}
