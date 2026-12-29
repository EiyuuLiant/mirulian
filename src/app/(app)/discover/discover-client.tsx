"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Compass,
  Film,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  quickAddAnime,
  type LibraryEntrySummary,
} from "@/actions/entries";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { WATCH_STATUS_LABELS } from "@/lib/constants";
import {
  isOptimizedPosterUrl,
  JikanApiError,
  searchAnime,
  type JikanAnime,
} from "@/lib/jikan";
import { cn } from "@/lib/utils";

interface SearchErrorState {
  message: string;
  isRateLimited: boolean;
}

export function DiscoverResultsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Card key={index} className="py-4">
          <CardContent className="flex gap-3.5 px-4">
            <Skeleton className="aspect-[2/3] w-24 shrink-0 rounded-lg sm:w-28" />
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-3 w-3/5" />
                <Skeleton className="h-3 w-1/2" />
                <div className="flex gap-1.5 pt-1">
                  <Skeleton className="h-5 w-14 rounded-4xl" />
                  <Skeleton className="h-5 w-16 rounded-4xl" />
                </div>
              </div>
              <Skeleton className="h-7 w-full rounded-lg" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function DiscoverClient({
  initialEntries,
}: {
  initialEntries: LibraryEntrySummary[];
}) {
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [results, setResults] = useState<JikanAnime[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<SearchErrorState | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [addingIds, setAddingIds] = useState<Record<number, boolean>>({});
  const [entriesMap, setEntriesMap] = useState<
    Record<number, LibraryEntrySummary>
  >(() => {
    const map: Record<number, LibraryEntrySummary> = {};
    for (const entry of initialEntries) {
      map[entry.mal_id] = entry;
    }
    return map;
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current?.abort();
    abortControllerRef.current = controller;

    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setError(null);
      setActiveQuery(trimmed);

      try {
        const data = await searchAnime(trimmed, controller.signal);
        if (controller.signal.aborted) return;
        setResults(data);
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }

        if (err instanceof JikanApiError) {
          setError({
            message: err.message,
            isRateLimited: err.isRateLimited,
          });
          if (err.isRateLimited) {
            toast.warning(err.message);
          }
        } else {
          setError({
            message: "Terjadi gangguan koneksi ke Jikan API. Silakan coba lagi.",
            isRateLimited: false,
          });
        }
        setResults([]);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, retryTick]);

  function handleQueryChange(value: string) {
    setQuery(value);
    if (!value.trim()) {
      abortControllerRef.current?.abort();
      setActiveQuery("");
      setResults([]);
      setError(null);
      setIsLoading(false);
    }
  }

  function handleRetry() {
    setRetryTick((tick) => tick + 1);
  }

  async function handleQuickAdd(anime: JikanAnime) {
    setAddingIds((prev) => ({ ...prev, [anime.mal_id]: true }));
    try {
      const response = await quickAddAnime({
        mal_id: anime.mal_id,
        title: anime.title,
        title_english: anime.title_english,
        cover_url: anime.cover_url,
        total_episodes: anime.total_episodes,
        release_year: anime.release_year,
        genres: anime.genres,
        synopsis: anime.synopsis,
        status: "plan_to_watch",
      });

      if (!response.ok) {
        toast.error(response.error);
        return;
      }

      setEntriesMap((prev) => ({
        ...prev,
        [anime.mal_id]: response.entry,
      }));

      if (response.alreadyExists) {
        toast.info(`"${anime.title}" sudah ada di koleksimu.`);
      } else {
        toast.success(`"${anime.title}" ditambahkan ke koleksi!`);
      }
    } catch {
      toast.error("Gagal menambahkan anime. Silakan coba lagi.");
    } finally {
      setAddingIds((prev) => ({ ...prev, [anime.mal_id]: false }));
    }
  }

  const trimmedQuery = query.trim();
  const isDebouncing = Boolean(trimmedQuery) && trimmedQuery !== activeQuery;

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="text"
          inputMode="search"
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          placeholder="Cari judul anime (contoh: Frieren, Steins;Gate, Naruto)..."
          aria-label="Cari judul anime"
          className="h-10 pl-9 pr-9"
        />
        {query && (
          <button
            type="button"
            onClick={() => handleQueryChange("")}
            aria-label="Hapus pencarian"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {!trimmedQuery ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <Compass className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-semibold">Cari Anime dari MyAnimeList</h2>
              <p className="max-w-md text-sm text-muted-foreground">
                Ketik judul anime di atas untuk mencari via Jikan API. Hasil
                yang sudah ada di koleksimu akan langsung ditandai.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : isLoading || isDebouncing ? (
        <DiscoverResultsSkeleton />
      ) : error ? (
        <Card
          className={cn(
            error.isRateLimited
              ? "border-amber-500/40 bg-amber-500/5"
              : "border-destructive/40 bg-destructive/5",
          )}
        >
          <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <AlertTriangle
              className={cn(
                "size-8",
                error.isRateLimited ? "text-amber-400" : "text-destructive",
              )}
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="font-semibold">
                {error.isRateLimited
                  ? "Rate Limit Jikan API"
                  : "Pencarian Gagal"}
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {error.message}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleRetry}>
              <RefreshCw aria-hidden="true" />
              <span>Coba Lagi</span>
            </Button>
          </CardContent>
        </Card>
      ) : results.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <Search
              className="size-8 text-muted-foreground/60"
              aria-hidden="true"
            />
            <h2 className="font-semibold">Tidak ada hasil</h2>
            <p className="text-sm text-muted-foreground">
              Tidak ditemukan anime untuk &ldquo;{activeQuery}&rdquo;. Coba kata
              kunci lain.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((anime, index) => {
            const existing = entriesMap[anime.mal_id];
            const isAdding = Boolean(addingIds[anime.mal_id]);
            const visibleGenres = anime.genres.slice(0, 3);
            const extraGenreCount = anime.genres.length - visibleGenres.length;
            const metaParts = [
              anime.release_year ? String(anime.release_year) : null,
              anime.total_episodes
                ? `${anime.total_episodes} ep`
                : "? ep",
            ].filter(Boolean);

            return (
              <Card key={anime.mal_id} className="py-4">
                <CardContent className="flex h-full gap-3.5 px-4">
                  <div className="relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-28">
                    {anime.cover_url ? (
                      <Image
                        src={anime.cover_url}
                        alt={anime.title}
                        fill
                        sizes="112px"
                        loading={index < 3 ? "eager" : undefined}
                        className="object-cover"
                        unoptimized={!isOptimizedPosterUrl(anime.cover_url)}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                        <Film className="size-6" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <h3
                        className="line-clamp-2 text-sm font-semibold leading-snug"
                        title={anime.title}
                      >
                        {anime.title}
                      </h3>
                      {anime.title_english &&
                        anime.title_english !== anime.title && (
                          <p
                            className="line-clamp-1 text-xs text-muted-foreground"
                            title={anime.title_english}
                          >
                            {anime.title_english}
                          </p>
                        )}
                      <p className="text-xs text-muted-foreground">
                        {metaParts.join(" • ")}
                      </p>

                      {visibleGenres.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {visibleGenres.map((genre) => (
                            <Badge
                              key={genre}
                              variant="outline"
                              className="px-1.5 text-[11px]"
                            >
                              {genre}
                            </Badge>
                          ))}
                          {extraGenreCount > 0 && (
                            <Badge
                              variant="ghost"
                              className="px-1.5 text-[11px] text-muted-foreground"
                            >
                              +{extraGenreCount}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      {existing ? (
                        <>
                          <Badge
                            variant="secondary"
                            className="max-w-full truncate"
                          >
                            {WATCH_STATUS_LABELS[existing.status]}
                            {existing.rewatch_count > 0
                              ? ` • Rewatch ${existing.rewatch_count}x`
                              : ""}
                          </Badge>
                          <Link
                            href={`/anime/${anime.mal_id}`}
                            className={cn(
                              buttonVariants({ variant: "outline", size: "sm" }),
                              "w-full",
                            )}
                          >
                            <BookOpen aria-hidden="true" />
                            <span>Lihat Catatan</span>
                          </Link>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          className="w-full"
                          disabled={isAdding}
                          onClick={() => handleQuickAdd(anime)}
                        >
                          {isAdding ? (
                            <Loader2
                              className="animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Plus aria-hidden="true" />
                          )}
                          <span>Tambah ke Koleksi</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
