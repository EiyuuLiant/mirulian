import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Compass,
  Film,
  LogIn,
  MessageSquareText,
  RotateCcw,
  Star,
} from "lucide-react";
import { MemoryCardForm } from "@/components/memory-card-form";
import { RewatchControl } from "@/components/rewatch-control";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCachedAnimeById } from "@/lib/anime-catalog";
import {
  formatAiringStatusId,
  formatSeasonYearId,
} from "@/lib/constants";
import { isOptimizedPosterUrl } from "@/lib/jikan";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import type {
  Anime,
  CommunityOpinionEntry,
  PublicAuthorProfile,
} from "@/types/database";
import {
  AddUnlistedAnimeButton,
  DeleteEntryButton,
} from "./anime-entry-actions";
import { CommunityOpinions } from "./community-opinions";

export const metadata: Metadata = {
  title: "Detail & Memory Card — Mirulian",
  description:
    "Baca statistik komunitas, opini Memory Card publik, dan kelola catatan rewatch anime.",
};

function AnimeDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-40 rounded-lg" />
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>
      <Card>
        <CardContent className="flex flex-col gap-5 sm:flex-row">
          <Skeleton className="aspect-[2/3] w-36 shrink-0 rounded-lg sm:w-44" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-16 rounded-4xl" />
              <Skeleton className="h-5 w-20 rounded-4xl" />
            </div>
            <Skeleton className="h-20 w-full" />
          </div>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

function isQualifiedOpinion(entry: CommunityOpinionEntry): boolean {
  return Boolean(
    entry.opinion_text?.trim() ||
      entry.recap_text?.trim() ||
      entry.verdict !== null ||
      entry.score !== null,
  );
}

async function AnimeDetailLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ mal_id: string }>;
}) {
  const { mal_id: rawMalId } = await paramsPromise;
  const malId = Number(rawMalId);

  if (!Number.isInteger(malId) || malId <= 0) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Always check Supabase animes cache first before calling external APIs.
  const { data: cachedAnime } = await supabase
    .from("animes")
    .select("*")
    .eq("mal_id", malId)
    .maybeSingle();

  let anime: Anime | null = cachedAnime;
  let fetchError: string | null = null;

  if (!anime) {
    const result = await getCachedAnimeById(malId);
    if (!result.ok) {
      fetchError = result.error;
    } else if (result.data) {
      const fetched = result.data;
      const animeRow: Anime = {
        mal_id: fetched.mal_id,
        media_type: "anime",
        title: fetched.title,
        title_english: fetched.title_english,
        cover_url: fetched.cover_url,
        total_episodes: fetched.total_episodes,
        release_year: fetched.release_year,
        genres: fetched.genres,
        synopsis: fetched.synopsis,
        format: fetched.format,
        airing_status: fetched.airing_status,
        season: fetched.season,
        mal_score: fetched.mal_score,
        cached_at: new Date().toISOString(),
      };

      // Only persist to public.animes when authenticated (respects RLS for anon guests).
      if (user) {
        await supabase
          .from("animes")
          .upsert(animeRow, { onConflict: "mal_id" });
      }

      anime = animeRow;
    }
  }

  if (fetchError) {
    return (
      <div className="space-y-4">
        <Link
          href="/discover"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft aria-hidden="true" />
          <span>Kembali ke Discover</span>
        </Link>

        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <AlertTriangle
              className="size-8 text-destructive"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h1 className="font-semibold">Gagal Memuat Detail Anime</h1>
              <p className="max-w-md text-sm text-muted-foreground">
                {fetchError}
              </p>
            </div>
            <Link href="/discover" className={buttonVariants({ size: "sm" })}>
              <Compass aria-hidden="true" />
              <span>Kembali ke Discover</span>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!anime) {
    notFound();
  }

  const [{ data: entry }, { data: rawPublicEntries }] = await Promise.all([
    user
      ? supabase
          .from("user_entries")
          .select("*")
          .eq("user_id", user.id)
          .eq("mal_id", malId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("user_entries")
      .select(
        "*, profiles!inner(username, display_name, avatar_url, is_public)",
      )
      .eq("mal_id", malId)
      .eq("is_private", false)
      .eq("profiles.is_public", true)
      .order("updated_at", { ascending: false }),
  ]);

  const { data: logs } =
    user && entry
      ? await supabase
          .from("rewatch_logs")
          .select("*")
          .eq("entry_id", entry.id)
          .eq("user_id", user.id)
          .order("watched_at", { ascending: false })
      : { data: [] };

  const publicEntries: CommunityOpinionEntry[] = (rawPublicEntries ?? [])
    .filter(
      (row) => row.profiles !== null && !Array.isArray(row.profiles),
    )
    .map((row) => ({
      ...row,
      profiles: row.profiles as PublicAuthorProfile,
    }));

  const watchedPublicEntries = publicEntries.filter(
    (item) => item.status !== "plan_to_watch",
  );
  const mustRewatchCount = watchedPublicEntries.filter(
    (item) => item.rewatch_status === "must_rewatch",
  ).length;
  const mustRewatchPercent =
    watchedPublicEntries.length > 0
      ? Math.round((mustRewatchCount / watchedPublicEntries.length) * 100)
      : null;

  const scoredPublicEntries = publicEntries.filter(
    (item) => item.score !== null,
  );
  const avgMirulianScore =
    scoredPublicEntries.length > 0
      ? scoredPublicEntries.reduce((sum, item) => sum + (item.score ?? 0), 0) /
        scoredPublicEntries.length
      : null;

  const qualifiedOpinions = publicEntries.filter(isQualifiedOpinion);

  const seasonYear = formatSeasonYearId(anime.season, anime.release_year);
  const airingLabel = formatAiringStatusId(anime.airing_status);
  const metaParts = [
    anime.format ?? null,
    airingLabel,
    seasonYear,
    anime.total_episodes ? `${anime.total_episodes} Episode` : "? Episode",
  ].filter(Boolean);

  const backHref = user && entry ? "/" : "/discover";
  const backLabel =
    user && entry ? "Kembali ke Koleksi" : "Kembali ke Discover";
  const loginNextHref = `/login?next=${encodeURIComponent(`/anime/${anime.mal_id}`)}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={backHref}
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>

        {entry && (
          <DeleteEntryButton
            entryId={entry.id}
            malId={anime.mal_id}
            animeTitle={anime.title}
          />
        )}
      </div>

      <Card>
        <CardContent className="flex flex-col gap-5 sm:flex-row">
          <div className="relative mx-auto aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-xl bg-muted sm:mx-0 sm:w-44">
            {anime.cover_url ? (
              <Image
                src={anime.cover_url}
                alt={anime.title}
                fill
                sizes="(max-width: 640px) 160px, 176px"
                preload
                className="object-cover"
                unoptimized={!isOptimizedPosterUrl(anime.cover_url)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                <Film className="size-8" aria-hidden="true" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold leading-tight tracking-tight">
                {anime.title}
              </h1>
              {anime.title_english && anime.title_english !== anime.title && (
                <p className="text-sm text-muted-foreground">
                  {anime.title_english}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
                <span>{metaParts.join(" • ")}</span>
                {anime.mal_score !== null && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground/80">
                    <Star className="size-3" aria-hidden="true" />
                    <span>Skor MAL: {Number(anime.mal_score).toFixed(1)}</span>
                  </span>
                )}
              </div>
            </div>

            {anime.genres.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {anime.genres.map((genre) => (
                  <Badge key={genre} variant="outline">
                    {genre}
                  </Badge>
                ))}
              </div>
            )}

            {anime.synopsis && (
              <p className="line-clamp-6 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {anime.synopsis}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <section aria-label="Ringkasan komunitas Mirulian" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <RotateCcw className="size-4 text-primary" aria-hidden="true" />
              <span>Wajib Rewatch</span>
            </div>
            {mustRewatchPercent !== null ? (
              <div className="space-y-0.5">
                <p className="text-2xl font-bold tabular-nums">
                  {mustRewatchPercent}%
                </p>
                <p className="text-xs text-muted-foreground">
                  {mustRewatchCount} dari {watchedPublicEntries.length} penonton
                  publik
                </p>
              </div>
            ) : (
              <p className="text-sm font-medium text-muted-foreground">
                Belum ada data rewatch
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Star className="size-4 text-amber-400" aria-hidden="true" />
              <span>Rata-rata Skor Mirulian</span>
            </div>
            {avgMirulianScore !== null ? (
              <div className="space-y-0.5">
                <p className="text-2xl font-bold tabular-nums">
                  {avgMirulianScore.toFixed(1)}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}
                    / 10
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Dari {scoredPublicEntries.length} penilaian publik
                </p>
              </div>
            ) : (
              <p className="text-sm font-medium text-muted-foreground">
                Belum ada skor publik
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <MessageSquareText
                className="size-4 text-sky-400"
                aria-hidden="true"
              />
              <span>Memory Card Publik</span>
            </div>
            <div className="space-y-0.5">
              <p className="text-2xl font-bold tabular-nums">
                {qualifiedOpinions.length}
              </p>
              <p className="text-xs text-muted-foreground">
                Catatan jujur bisa dibaca
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      {entry ? (
        <>
          <MemoryCardForm entry={entry} />
          <RewatchControl
            entryId={entry.id}
            malId={anime.mal_id}
            initialCount={entry.rewatch_count}
            initialLastWatchedAt={entry.last_watched_at}
            initialLogs={logs ?? []}
          />
        </>
      ) : user ? (
        <Card>
          <CardHeader>
            <CardTitle>Belum Ada di Koleksimu</CardTitle>
            <CardDescription>
              Tambahkan anime ini ke koleksimu untuk mulai menulis Memory Card
              dan melacak rewatch.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AddUnlistedAnimeButton anime={anime} />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              Punya kenangan atau opini tentang anime ini?
            </CardTitle>
            <CardDescription>
              Masuk ke Mirulian untuk menyimpan status tontonan, menulis quick
              recap, dan melacak berapa kali kamu rewatch judul ini.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href={loginNextHref} className={buttonVariants()}>
              <LogIn aria-hidden="true" />
              <span>Masuk untuk Menulis Memory Card</span>
            </Link>
          </CardContent>
        </Card>
      )}

      <CommunityOpinions
        opinions={qualifiedOpinions}
        currentUserId={user?.id ?? null}
      />
    </div>
  );
}

export default function AnimeDetailPage({
  params,
}: {
  params: Promise<{ mal_id: string }>;
}) {
  return (
    <Suspense fallback={<AnimeDetailSkeleton />}>
      <AnimeDetailLoader paramsPromise={params} />
    </Suspense>
  );
}
