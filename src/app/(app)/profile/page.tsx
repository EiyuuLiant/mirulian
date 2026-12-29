import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateId } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = {
  title: "Profil & Statistik — Mirulian",
  description: "Ringkasan statistik tontonan dan pengaturan profil Mirulian.",
};

function ProfilePageSkeleton() {
  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex items-center gap-4">
          <Skeleton className="size-14 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-28" />
          </div>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Skeleton className="h-80 w-full rounded-xl" />
    </div>
  );
}

async function ProfileLoader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Sesi tidak ditemukan. Silakan masuk kembali.
        </CardContent>
      </Card>
    );
  }

  const [{ data: profile }, { data: entries }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("user_entries")
      .select("status, rewatch_status, rewatch_count")
      .eq("user_id", user.id),
  ]);

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Profil tidak ditemukan.
        </CardContent>
      </Card>
    );
  }

  const safeEntries = entries ?? [];
  const totalEntries = safeEntries.length;
  const completedCount = safeEntries.filter(
    (entry) => entry.status === "completed",
  ).length;
  const totalRewatches = safeEntries.reduce(
    (sum, entry) => sum + entry.rewatch_count,
    0,
  );
  const mustRewatchCount = safeEntries.filter(
    (entry) => entry.rewatch_status === "must_rewatch",
  ).length;

  const displayName = profile.display_name?.trim() || profile.username;
  const initial = displayName.charAt(0).toUpperCase() || "M";

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xl font-bold text-primary ring-1 ring-primary/25">
              {initial}
            </div>
            <div className="min-w-0 space-y-0.5">
              <h2 className="truncate text-lg font-semibold leading-tight">
                {displayName}
              </h2>
              <p className="truncate text-sm text-muted-foreground">
                @{profile.username}
              </p>
              <p className="text-xs text-muted-foreground">
                Bergabung {formatDateId(profile.created_at)}
              </p>
            </div>
          </div>

          <Badge variant="secondary" className="w-fit shrink-0">
            {totalEntries} Anime di Koleksi
          </Badge>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <CheckCircle2
                className="size-4 text-emerald-400"
                aria-hidden="true"
              />
              <span>Anime Completed</span>
            </div>
            <p className="text-3xl font-bold tabular-nums">{completedCount}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <RotateCcw className="size-4 text-sky-400" aria-hidden="true" />
              <span>Total Rewatch</span>
            </div>
            <p className="text-3xl font-bold tabular-nums">{totalRewatches}x</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-4 text-amber-400" aria-hidden="true" />
              <span>Wajib Rewatch</span>
            </div>
            <p className="text-3xl font-bold tabular-nums">
              {mustRewatchCount}
            </p>
          </CardContent>
        </Card>
      </div>

      <ProfileForm profile={profile} email={user.email ?? null} />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Profil &amp; Statistik
        </h1>
        <p className="text-sm text-muted-foreground">
          Lihat ringkasan perjalanan menonton anime dan atur profil pribadimu.
        </p>
      </div>

      <Suspense fallback={<ProfilePageSkeleton />}>
        <ProfileLoader />
      </Suspense>
    </div>
  );
}
