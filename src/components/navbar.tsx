"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Library, Loader2, LogOut, Sparkles, User } from "lucide-react";
import { signOut } from "@/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Koleksi",
    icon: Library,
    isActive: (pathname: string) => pathname === "/",
  },
  {
    href: "/discover",
    label: "Discover",
    icon: Compass,
    isActive: (pathname: string) => pathname.startsWith("/discover"),
  },
  {
    href: "/profile",
    label: "Profil",
    icon: User,
    isActive: (pathname: string) => pathname.startsWith("/profile"),
  },
] as const;

export function Navbar({ isAuthenticated }: { isAuthenticated: boolean }) {
  const pathname = usePathname();
  const [isSigningOut, startSignOut] = useTransition();

  function handleSignOut() {
    startSignOut(async () => {
      await signOut();
    });
  }

  const shouldPreserveNext =
    pathname.startsWith("/anime/") || pathname.startsWith("/u/");
  const nextQuery = shouldPreserveNext
    ? `?next=${encodeURIComponent(pathname)}`
    : "";
  const loginHref = `/login${nextQuery}`;
  const registerHref = `/register${nextQuery}`;

  if (!isAuthenticated) {
    return (
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16">
          <div className="flex items-center gap-6">
            <Link
              href="/discover"
              className="flex items-center gap-2 text-base font-bold tracking-tight md:text-lg"
            >
              <Sparkles
                className="size-4 text-primary md:size-5"
                aria-hidden="true"
              />
              <span>Mirulian</span>
            </Link>

            <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-1">
              <Link
                href="/discover"
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith("/discover")
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <Compass className="size-4" aria-hidden="true" />
                <span>Discover</span>
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={loginHref}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              Masuk
            </Link>
            <Link
              href={registerHref}
              className={buttonVariants({ size: "sm" })}
            >
              Daftar
            </Link>
          </div>
        </div>
      </header>
    );
  }

  return (
    <>
      <header className="hidden md:block sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight"
          >
            <Sparkles className="size-5 text-primary" aria-hidden="true" />
            <span>Mirulian</span>
          </Link>

          <nav aria-label="Navigasi utama" className="flex items-center gap-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon, isActive }) => {
              const active = isActive(pathname);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            {isSigningOut ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <LogOut aria-hidden="true" />
            )}
            <span>Keluar</span>
          </Button>
        </div>
      </header>

      <header className="md:hidden sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between px-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-bold tracking-tight"
          >
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
            <span>Mirulian</span>
          </Link>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            {isSigningOut ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <LogOut aria-hidden="true" />
            )}
            <span>Keluar</span>
          </Button>
        </div>
      </header>

      <nav
        data-mobile-bottom-nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid h-16 grid-cols-3">
          {NAV_ITEMS.map(({ href, label, icon: Icon, isActive }) => {
            const active = isActive(pathname);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
