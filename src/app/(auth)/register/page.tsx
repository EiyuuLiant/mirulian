"use client";

import { Suspense, useActionState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { signUp, type AuthActionState } from "@/actions/auth";
import { GoogleOAuthButton } from "@/components/google-oauth-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { sanitizeNextPath } from "@/lib/utils";

const initialState: AuthActionState = {};

function RegisterForm() {
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/");
  const loginHref =
    nextPath !== "/" ? `/login?next=${encodeURIComponent(nextPath)}` : "/login";

  const [state, formAction, isPending] = useActionState(signUp, initialState);

  useEffect(() => {
    if (state.error) {
      toast.error(state.error);
    } else if (state.success) {
      toast.success(state.success);
    }
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daftar Akun</CardTitle>
        <CardDescription>
          Buat akun untuk mulai mencatat watchlist &amp; memory card anime.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <GoogleOAuthButton nextPath={nextPath} />

        <div className="relative flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="shrink-0 text-xs text-muted-foreground">
            atau dengan email
          </span>
          <Separator className="flex-1" />
        </div>
      </CardContent>

      <form action={formAction}>
        <input type="hidden" name="next" value={nextPath} />
        <CardContent className="space-y-4 pt-0">
          {state.error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {state.error}
            </div>
          )}

          {state.success && (
            <div
              role="status"
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400"
            >
              {state.success}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="contoh: otaku_id"
              required
              aria-invalid={Boolean(state.fieldErrors?.username?.length)}
            />
            {state.fieldErrors?.username?.[0] && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.username[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="display_name">
              Nama Tampilan{" "}
              <span className="font-normal text-muted-foreground">
                (opsional)
              </span>
            </Label>
            <Input
              id="display_name"
              name="display_name"
              type="text"
              autoComplete="name"
              placeholder="Nama tampilan"
              aria-invalid={Boolean(state.fieldErrors?.display_name?.length)}
            />
            {state.fieldErrors?.display_name?.[0] && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.display_name[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              required
              aria-invalid={Boolean(state.fieldErrors?.email?.length)}
            />
            {state.fieldErrors?.email?.[0] && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.email[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimal 6 karakter"
              minLength={6}
              required
              aria-invalid={Boolean(state.fieldErrors?.password?.length)}
            />
            {state.fieldErrors?.password?.[0] && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.password[0]}
              </p>
            )}
          </div>
        </CardContent>

        <CardFooter className="mt-4 flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Daftar
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Sudah punya akun?{" "}
            <Link
              href={loginHref}
              className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
            >
              Masuk
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}

function RegisterFormFallback() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-4 w-56" />
      </CardHeader>
      <CardContent className="space-y-4">
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
      </CardContent>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterFormFallback />}>
      <RegisterForm />
    </Suspense>
  );
}
