import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Compass,
  Lock,
  RotateCcw,
  Settings,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { formatDateId } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { PublicEntryWithAnimeAndLogs, RewatchLog } from "@/types/database";
import {
  PublicProfileClient,
  ShareProfileButton,
} from "./public-profile-client";

export const metadata: Metadata = {
  title: "Profil Publik — Mirulian",
  description:
    "Lihat koleksi anime, statistik rewatch, dan opini Memory Card publik di Mirulian.",
};

function PublicProfileSkeleton() {
  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex items-center gap-4">
          <Skeleton className="size-[72px] shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-2/3" />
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index} className="py-4">
            <CardContent className="space-y-3 px-4">
              <div className="flex gap-3.5">
                <Skeleton className="aspect-[2/3] w-24 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-5 w-20 rounded-4xl" />
                </div>
              </div>
              <Skeleton className="h-8 w-full rounded-lg" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

async function PublicProfileLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ username: string }>;
}) {
  const { username: rawUsername } = await paramsPromise;
  let normalizedUsername = "";
  try {
    normalizedUsername = decodeURIComponent(rawUsername).trim().toLowerCase();
  } catch {
    normalizedUsername = rawUsername.trim().toLowerCase();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", normalizedUsername)
    .maybeSingle();

  if (!profile || (!profile.is_public && user?.id !== profile.id)) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Lock className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold">
              Profil Tidak Ditemukan atau Bersifat Privat
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              Akun yang kamu cari mungkin belum terdaftar atau belum mengaktifkan
              visibilitas Profil Publik.
            </p>
          </div>
          <Link href="/discover" className={buttonVariants({ size: "sm" })}>
            <Compass aria-hidden="true" />
            <span>Kembali ke Discover</span>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const isOwnerPreview = !profile.is_public && user?.id === profile.id;

  // Explicitly filter is_private = false so even the owner preview reflects public view.
  const { data: rawEntries } = await supabase
    .from("user_entries")
    .select("*, animes(*), rewatch_logs(*)")
    .eq("user_id", profile.id)
    .eq("is_private", false)
    .order("updated_at", { ascending: false });

  const entries: PublicEntryWithAnimeAndLogs[] = (rawEntries ?? [])
    .filter(
      (row) => row.animes !== null && !Array.isArray(row.animes),
    )
    .map((row) => {
      const sortedLogs: RewatchLog[] = Array.isArray(row.rewatch_logs)
        ? [...row.rewatch_logs].sort((a, b) =>
            b.watched_at.localeCompare(a.watched_at),
          )
        : [];
      return {
        ...row,
        animes: row.animes!,
        rewatch_logs: sortedLogs,
      };
    });

  const completedCount = entries.filter(
    (entry) => entry.status === "completed",
  ).length;
  const totalRewatches = entries.reduce(
    (sum, entry) => sum + entry.rewatch_count,
    0,
  );
  const mustRewatchCount = entries.filter(
    (entry) => entry.rewatch_status === "must_rewatch",
  ).length;

  const displayName = profile.display_name?.trim() || profile.username;

  return (
    <div className="space-y-6">
      {isOwnerPreview && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-amber-300">
              Mode Pratinjau Pribadi
            </p>
            <p className="text-xs text-muted-foreground">
              Profilmu saat ini masih disetel Privat. Pengunjung lain belum bisa
              mengakses link ini.
            </p>
          </div>
          <Link
            href="/profile"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Settings aria-hidden="true" />
            <span>Atur di Profil</span>
          </Link>
        </div>
      )}

      <Card>
        <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <UserAvatar
              avatarUrl={profile.avatar_url}
              displayName={displayName}
              username={profile.username}
              size="xl"
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-bold tracking-tight">
                  {displayName}
                </h1>
                {isOwnerPreview && <Badge variant="outline">Privat</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">
                @{profile.username} • Bergabung {formatDateId(profile.created_at)}
              </p>
              {profile.bio && (
                <p className="max-w-2xl whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0">
            <ShareProfileButton username={profile.username} />
          </div>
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
              <span>Anime Selesai</span>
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

      <PublicProfileClient
        entries={entries}
        displayName={displayName}
      />
    </div>
  );
}

export default function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense fallback={<PublicProfileSkeleton />}>
      <PublicProfileLoader paramsPromise={params} />
    </Suspense>
  );
}
