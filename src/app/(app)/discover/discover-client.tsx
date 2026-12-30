"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Star,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { CatalogResult } from "@/lib/anime-catalog";
import {
  ANIME_GENRE_OPTIONS,
  CATALOG_AIRING_STATUS_OPTIONS,
  CATALOG_FORMAT_OPTIONS,
  CATALOG_SORT_OPTIONS,
  WATCH_STATUS_LABELS,
  type CatalogAiringStatus,
  type CatalogFormat,
  type CatalogSort,
} from "@/lib/constants";
import {
  isOptimizedPosterUrl,
  JikanApiError,
  searchAnime,
  type CatalogPageData,
  type JikanAnime,
} from "@/lib/jikan";
import { cn } from "@/lib/utils";

interface SearchErrorState {
  message: string;
  isRateLimited: boolean;
}

export interface DiscoverShelf {
  id: string;
  title: string;
  subtitle: string;
  seeAllHref: string;
  result: CatalogResult<JikanAnime[]>;
}

export interface DiscoverCatalogFilters {
  sort: CatalogSort;
  genre: string;
  status: CatalogAiringStatus;
  format: CatalogFormat;
  page: number;
}

export function DiscoverResultsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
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

function buildCatalogHref(filters: DiscoverCatalogFilters): string {
  const sp = new URLSearchParams({ view: "catalog" });
  if (filters.sort !== "popularity") sp.set("sort", filters.sort);
  if (filters.genre !== "all") sp.set("genre", filters.genre);
  if (filters.status !== "all") sp.set("status", filters.status);
  if (filters.format !== "all") sp.set("type", filters.format);
  if (filters.page > 1) sp.set("page", String(filters.page));
  return `/discover?${sp.toString()}`;
}

function DiscoverAnimeCard({
  anime,
  existing,
  isAuthenticated,
  isAdding,
  currentPath,
  eager = false,
  onQuickAdd,
}: {
  anime: JikanAnime;
  existing?: LibraryEntrySummary;
  isAuthenticated: boolean;
  isAdding: boolean;
  currentPath: string;
  eager?: boolean;
  onQuickAdd: (anime: JikanAnime) => void;
}) {
  const detailHref = `/anime/${anime.mal_id}`;
  const visibleGenres = anime.genres.slice(0, 3);
  const extraGenreCount = anime.genres.length - visibleGenres.length;
  const metaParts = [
    anime.release_year ? String(anime.release_year) : null,
    anime.format ?? null,
    anime.total_episodes ? `${anime.total_episodes} ep` : "? ep",
  ].filter(Boolean);

  return (
    <Card className="py-4">
      <CardContent className="flex h-full gap-3.5 px-4">
        <Link
          href={detailHref}
          aria-label={`Lihat detail ${anime.title}`}
          className="relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-28"
        >
          {anime.cover_url ? (
            <Image
              src={anime.cover_url}
              alt={anime.title}
              fill
              sizes="112px"
              loading={eager ? "eager" : undefined}
              className="object-cover transition-transform duration-200 hover:scale-105"
              unoptimized={!isOptimizedPosterUrl(anime.cover_url)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <Film className="size-6" aria-hidden="true" />
            </div>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <Link
              href={detailHref}
              className="line-clamp-2 text-sm font-semibold leading-snug transition-colors hover:text-primary"
              title={anime.title}
            >
              {anime.title}
            </Link>
            {anime.title_english && anime.title_english !== anime.title && (
              <p
                className="line-clamp-1 text-xs text-muted-foreground"
                title={anime.title_english}
              >
                {anime.title_english}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              <span>{metaParts.join(" • ")}</span>
              {anime.mal_score !== null && (
                <span className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground/80">
                  <Star className="size-2.5" aria-hidden="true" />
                  <span>{anime.mal_score.toFixed(1)} MAL</span>
                </span>
              )}
            </div>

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
                <Badge variant="secondary" className="max-w-full truncate">
                  {WATCH_STATUS_LABELS[existing.status]}
                  {existing.rewatch_count > 0
                    ? ` • Rewatch ${existing.rewatch_count}x`
                    : ""}
                </Badge>
                <Link
                  href={detailHref}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "w-full",
                  )}
                >
                  <BookOpen aria-hidden="true" />
                  <span>Lihat Catatan</span>
                </Link>
              </>
            ) : isAuthenticated ? (
              <Button
                size="sm"
                className="w-full"
                disabled={isAdding}
                onClick={() => onQuickAdd(anime)}
              >
                {isAdding ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Plus aria-hidden="true" />
                )}
                <span>Tambah ke Koleksi</span>
              </Button>
            ) : (
              <Link
                href={`/login?next=${encodeURIComponent(currentPath)}`}
                className={cn(
                  buttonVariants({ variant: "default", size: "sm" }),
                  "w-full",
                )}
              >
                <Plus aria-hidden="true" />
                <span>Tambah ke Koleksi</span>
              </Link>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DiscoverClient({
  isAuthenticated,
  initialEntries,
  mode,
  currentPath,
  catalogFilters,
  catalogResult,
  shelves = [],
}: {
  isAuthenticated: boolean;
  initialEntries: LibraryEntrySummary[];
  mode: "shelves" | "catalog";
  currentPath: string;
  catalogFilters: DiscoverCatalogFilters;
  catalogResult: CatalogResult<CatalogPageData>;
  shelves?: DiscoverShelf[];
}) {
  const router = useRouter();
  const [isNavigating, startNavigating] = useTransition();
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
            message:
              "Terjadi gangguan koneksi ke Jikan maupun AniList API. Silakan coba lagi.",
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

  function applyCatalogFilter(patch: Partial<DiscoverCatalogFilters>) {
    const nextFilters: DiscoverCatalogFilters = {
      ...catalogFilters,
      ...patch,
      page: patch.page ?? 1,
    };
    startNavigating(() => {
      router.push(buildCatalogHref(nextFilters));
    });
  }

  async function handleQuickAdd(anime: JikanAnime) {
    if (!isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(currentPath)}`);
      return;
    }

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
        format: anime.format,
        airing_status: anime.airing_status,
        season: anime.season,
        mal_score: anime.mal_score,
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

  const activeGenreLabel =
    catalogFilters.genre === "all"
      ? "Semua Genre"
      : ANIME_GENRE_OPTIONS.find((item) => item.id === catalogFilters.genre)
          ?.label ?? "Semua Genre";

  const activeStatusLabel =
    CATALOG_AIRING_STATUS_OPTIONS.find(
      (item) => item.value === catalogFilters.status,
    )?.label ?? "Semua Status";

  const activeFormatLabel =
    CATALOG_FORMAT_OPTIONS.find((item) => item.value === catalogFilters.format)
      ?.label ?? "Semua Format";

  const activeSortLabel =
    CATALOG_SORT_OPTIONS.find((item) => item.value === catalogFilters.sort)
      ?.label ?? "Terpopuler";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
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

        {!trimmedQuery && mode === "shelves" && (
          <Link
            href="/discover?view=catalog"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-10 shrink-0 justify-center",
            )}
          >
            <Compass aria-hidden="true" />
            <span>Jelajah Semua Anime</span>
          </Link>
        )}
      </div>

      {trimmedQuery ? (
        isLoading || isDebouncing ? (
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
                    ? "Rate Limit API Tercapai"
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
                Tidak ditemukan anime untuk &ldquo;{activeQuery}&rdquo;. Coba
                kata kunci lain.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Menampilkan{" "}
              <strong className="text-foreground">{results.length}</strong> hasil
              pencarian untuk &ldquo;{activeQuery}&rdquo;
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((anime, index) => (
                <DiscoverAnimeCard
                  key={anime.mal_id}
                  anime={anime}
                  existing={entriesMap[anime.mal_id]}
                  isAuthenticated={isAuthenticated}
                  isAdding={Boolean(addingIds[anime.mal_id])}
                  currentPath={currentPath}
                  eager={index < 3}
                  onQuickAdd={handleQuickAdd}
                />
              ))}
            </div>
          </div>
        )
      ) : mode === "catalog" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/discover"
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              <ArrowLeft aria-hidden="true" />
              <span>Kembali ke Etalase Rak</span>
            </Link>

            {(catalogFilters.genre !== "all" ||
              catalogFilters.status !== "all" ||
              catalogFilters.format !== "all" ||
              catalogFilters.sort !== "popularity") && (
              <Link
                href="/discover?view=catalog"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <RefreshCw aria-hidden="true" />
                <span>Reset Filter</span>
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground">
                Genre
              </span>
              <Select
                value={catalogFilters.genre}
                onValueChange={(value) => {
                  if (!value) return;
                  applyCatalogFilter({ genre: value });
                }}
              >
                <SelectTrigger aria-label="Filter genre" className="h-9 w-full">
                  <span className="truncate">{activeGenreLabel}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Genre</SelectItem>
                  {ANIME_GENRE_OPTIONS.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground">
                Status Tayang
              </span>
              <Select
                value={catalogFilters.status}
                onValueChange={(value) => {
                  if (!value) return;
                  applyCatalogFilter({ status: value as CatalogAiringStatus });
                }}
              >
                <SelectTrigger
                  aria-label="Filter status tayang"
                  className="h-9 w-full"
                >
                  <span className="truncate">{activeStatusLabel}</span>
                </SelectTrigger>
                <SelectContent>
                  {CATALOG_AIRING_STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground">
                Format
              </span>
              <Select
                value={catalogFilters.format}
                onValueChange={(value) => {
                  if (!value) return;
                  applyCatalogFilter({ format: value as CatalogFormat });
                }}
              >
                <SelectTrigger
                  aria-label="Filter format anime"
                  className="h-9 w-full"
                >
                  <span className="truncate">{activeFormatLabel}</span>
                </SelectTrigger>
                <SelectContent>
                  {CATALOG_FORMAT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground">
                Urutan
              </span>
              <Select
                value={catalogFilters.sort}
                onValueChange={(value) => {
                  if (!value) return;
                  applyCatalogFilter({ sort: value as CatalogSort });
                }}
              >
                <SelectTrigger
                  aria-label="Urutkan katalog anime"
                  className="h-9 w-full"
                >
                  <span className="truncate">{activeSortLabel}</span>
                </SelectTrigger>
                <SelectContent>
                  {CATALOG_SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {isNavigating ? (
            <DiscoverResultsSkeleton count={9} />
          ) : !catalogResult.ok ? (
            <Card
              className={cn(
                catalogResult.isRateLimited
                  ? "border-amber-500/40 bg-amber-500/5"
                  : "border-destructive/40 bg-destructive/5",
              )}
            >
              <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                <AlertTriangle
                  className={cn(
                    "size-8",
                    catalogResult.isRateLimited
                      ? "text-amber-400"
                      : "text-destructive",
                  )}
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h2 className="font-semibold">Gagal Memuat Katalog</h2>
                  <p className="max-w-md text-sm text-muted-foreground">
                    {catalogResult.error}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.refresh()}
                >
                  <RefreshCw aria-hidden="true" />
                  <span>Muat Ulang</span>
                </Button>
              </CardContent>
            </Card>
          ) : catalogResult.data.items.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <Compass
                  className="size-8 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h2 className="font-semibold">
                    Tidak ada anime yang sesuai filter
                  </h2>
                  <p className="max-w-md text-sm text-muted-foreground">
                    Coba ganti kombinasi genre, status tayang, atau format.
                  </p>
                </div>
                <Link
                  href="/discover?view=catalog"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Reset Filter
                </Link>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {catalogResult.data.items.map((anime, index) => (
                  <DiscoverAnimeCard
                    key={anime.mal_id}
                    anime={anime}
                    existing={entriesMap[anime.mal_id]}
                    isAuthenticated={isAuthenticated}
                    isAdding={Boolean(addingIds[anime.mal_id])}
                    currentPath={currentPath}
                    eager={index < 3}
                    onQuickAdd={handleQuickAdd}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                {catalogResult.data.currentPage > 1 ? (
                  <Link
                    href={buildCatalogHref({
                      ...catalogFilters,
                      page: catalogResult.data.currentPage - 1,
                    })}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <ChevronLeft aria-hidden="true" />
                    <span>Sebelumnya</span>
                  </Link>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    <ChevronLeft aria-hidden="true" />
                    <span>Sebelumnya</span>
                  </Button>
                )}

                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  Halaman{" "}
                  <strong className="text-foreground">
                    {catalogResult.data.currentPage}
                  </strong>
                  {catalogResult.data.lastVisiblePage > 0
                    ? ` dari ${catalogResult.data.lastVisiblePage}`
                    : ""}
                </span>

                {catalogResult.data.hasNextPage ? (
                  <Link
                    href={buildCatalogHref({
                      ...catalogFilters,
                      page: catalogResult.data.currentPage + 1,
                    })}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <span>Berikutnya</span>
                    <ChevronRight aria-hidden="true" />
                  </Link>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    <span>Berikutnya</span>
                    <ChevronRight aria-hidden="true" />
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-10">
          {shelves.map((shelf, shelfIndex) => (
            <section key={shelf.id} className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    {shelf.title}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {shelf.subtitle}
                  </p>
                </div>

                <Link
                  href={shelf.seeAllHref}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "shrink-0",
                  )}
                >
                  <span>Lihat Semua</span>
                  <ArrowRight aria-hidden="true" />
                </Link>
              </div>

              {!shelf.result.ok ? (
                <Card
                  className={cn(
                    shelf.result.isRateLimited
                      ? "border-amber-500/40 bg-amber-500/5"
                      : "border-destructive/40 bg-destructive/5",
                  )}
                >
                  <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                    <AlertTriangle
                      className={cn(
                        "size-6",
                        shelf.result.isRateLimited
                          ? "text-amber-400"
                          : "text-destructive",
                      )}
                      aria-hidden="true"
                    />
                    <p className="max-w-md text-sm text-muted-foreground">
                      {shelf.result.error}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.refresh()}
                    >
                      <RefreshCw aria-hidden="true" />
                      <span>Muat Ulang</span>
                    </Button>
                  </CardContent>
                </Card>
              ) : shelf.result.data.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center text-sm text-muted-foreground">
                    Belum ada data anime pada kategori ini.
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {shelf.result.data.map((anime, index) => (
                    <DiscoverAnimeCard
                      key={`${shelf.id}-${anime.mal_id}`}
                      anime={anime}
                      existing={entriesMap[anime.mal_id]}
                      isAuthenticated={isAuthenticated}
                      isAdding={Boolean(addingIds[anime.mal_id])}
                      currentPath={currentPath}
                      eager={shelfIndex === 0 && index < 3}
                      onQuickAdd={handleQuickAdd}
                    />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
