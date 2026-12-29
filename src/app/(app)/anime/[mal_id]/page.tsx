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
import {
  getAnimeById,
  isOptimizedPosterUrl,
  JikanApiError,
} from "@/lib/jikan";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import type { Anime } from "@/types/database";
import {
  AddUnlistedAnimeButton,
  DeleteEntryButton,
} from "./anime-entry-actions";

export const metadata: Metadata = {
  title: "Detail & Memory Card — Mirulian",
  description: "Baca dan edit catatan memory card serta riwayat rewatch anime.",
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
      <Skeleton className="h-72 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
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
    try {
      const fetched = await getAnimeById(malId);
      if (fetched) {
        const animeRow = {
          mal_id: fetched.mal_id,
          media_type: "anime",
          title: fetched.title,
          title_english: fetched.title_english,
          cover_url: fetched.cover_url,
          total_episodes: fetched.total_episodes,
          release_year: fetched.release_year,
          genres: fetched.genres,
          synopsis: fetched.synopsis,
          cached_at: new Date().toISOString(),
        };

        await supabase
          .from("animes")
          .upsert(animeRow, { onConflict: "mal_id" });

        anime = animeRow;
      }
    } catch (err) {
      fetchError =
        err instanceof JikanApiError
          ? err.message
          : "Gagal memuat metadata anime dari API eksternal.";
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

  const { data: entry } = user
    ? await supabase
        .from("user_entries")
        .select("*")
        .eq("user_id", user.id)
        .eq("mal_id", malId)
        .maybeSingle()
    : { data: null };

  const { data: logs } =
    user && entry
      ? await supabase
          .from("rewatch_logs")
          .select("*")
          .eq("entry_id", entry.id)
          .eq("user_id", user.id)
          .order("watched_at", { ascending: false })
      : { data: [] };

  const metaParts = [
    anime.release_year ? String(anime.release_year) : null,
    anime.total_episodes ? `${anime.total_episodes} Episode` : "? Episode",
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft aria-hidden="true" />
          <span>Kembali ke Koleksi</span>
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
                priority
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
              <p className="text-sm text-muted-foreground">
                {metaParts.join(" • ")}
              </p>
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
              <p className="line-clamp-6 text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                {anime.synopsis}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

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
      ) : (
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
      )}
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
