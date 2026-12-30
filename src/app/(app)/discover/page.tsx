import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getCachedCatalogPage,
  getCachedPopularShelf,
  getCachedSeasonNowShelf,
  getCachedTopRatedShelf,
  type CatalogResult,
} from "@/lib/anime-catalog";
import {
  ANIME_GENRE_OPTIONS,
  CATALOG_AIRING_STATUS_OPTIONS,
  CATALOG_FORMAT_OPTIONS,
  CATALOG_SORT_OPTIONS,
  type CatalogAiringStatus,
  type CatalogFormat,
  type CatalogSort,
} from "@/lib/constants";
import type { CatalogPageData, JikanAnime } from "@/lib/jikan";
import { createClient } from "@/lib/supabase/server";
import {
  DiscoverClient,
  DiscoverResultsSkeleton,
} from "./discover-client";

export const metadata: Metadata = {
  title: "Discover Anime — Mirulian",
  description:
    "Jelajahi anime sedang tayang, terpopuler, rating tertinggi, atau cari judul anime dan simpan ke koleksimu.",
};

const VALID_SORTS = new Set<string>(CATALOG_SORT_OPTIONS.map((o) => o.value));
const VALID_STATUSES = new Set<string>(
  CATALOG_AIRING_STATUS_OPTIONS.map((o) => o.value),
);
const VALID_FORMATS = new Set<string>(
  CATALOG_FORMAT_OPTIONS.map((o) => o.value),
);
const VALID_GENRES = new Set<string>(ANIME_GENRE_OPTIONS.map((o) => o.id));

function readParam(
  raw: string | string[] | undefined,
): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

function parseDiscoverParams(
  rawParams: Record<string, string | string[] | undefined>,
) {
  const viewParam = readParam(rawParams.view);
  const sortParam = readParam(rawParams.sort);
  const genreParam = readParam(rawParams.genre);
  const statusParam = readParam(rawParams.status);
  const typeParam = readParam(rawParams.type);
  const pageParam = readParam(rawParams.page);

  const isCatalogMode =
    viewParam === "catalog" ||
    Boolean(sortParam) ||
    Boolean(genreParam) ||
    Boolean(statusParam) ||
    Boolean(typeParam) ||
    Boolean(pageParam);

  const sort: CatalogSort =
    sortParam && VALID_SORTS.has(sortParam)
      ? (sortParam as CatalogSort)
      : "popularity";
  const genre =
    genreParam && VALID_GENRES.has(genreParam) ? genreParam : "all";
  const status: CatalogAiringStatus =
    statusParam && VALID_STATUSES.has(statusParam)
      ? (statusParam as CatalogAiringStatus)
      : "all";
  const format: CatalogFormat =
    typeParam && VALID_FORMATS.has(typeParam)
      ? (typeParam as CatalogFormat)
      : "all";

  const parsedPage = Number.parseInt(pageParam ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  return {
    isCatalogMode,
    filters: { sort, genre, status, format, page },
  };
}

function buildDiscoverCurrentPath(
  isCatalogMode: boolean,
  filters: {
    sort: CatalogSort;
    genre: string;
    status: CatalogAiringStatus;
    format: CatalogFormat;
    page: number;
  },
): string {
  if (!isCatalogMode) return "/discover";
  const sp = new URLSearchParams({ view: "catalog" });
  if (filters.sort !== "popularity") sp.set("sort", filters.sort);
  if (filters.genre !== "all") sp.set("genre", filters.genre);
  if (filters.status !== "all") sp.set("status", filters.status);
  if (filters.format !== "all") sp.set("type", filters.format);
  if (filters.page > 1) sp.set("page", String(filters.page));
  return `/discover?${sp.toString()}`;
}

function DiscoverPageSkeleton() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Skeleton className="h-10 flex-1 rounded-lg" />
        <Skeleton className="h-10 w-full rounded-lg sm:w-48" />
      </div>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-52" />
          <Skeleton className="h-5 w-28" />
        </div>
        <DiscoverResultsSkeleton />
      </div>
    </div>
  );
}

async function DiscoverLoader({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParamsPromise;
  const { isCatalogMode, filters } = parseDiscoverParams(rawParams);
  const currentPath = buildDiscoverCurrentPath(isCatalogMode, filters);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const entriesPromise = user
    ? supabase
        .from("user_entries")
        .select("mal_id, status, rewatch_count")
        .eq("user_id", user.id)
    : Promise.resolve({ data: [] });

  if (isCatalogMode) {
    const [{ data: entries }, catalogResult] = await Promise.all([
      entriesPromise,
      getCachedCatalogPage(
        filters.sort,
        filters.genre,
        filters.status,
        filters.format,
        filters.page,
      ),
    ]);

    return (
      <DiscoverClient
        isAuthenticated={Boolean(user)}
        initialEntries={entries ?? []}
        mode="catalog"
        currentPath={currentPath}
        catalogFilters={filters}
        catalogResult={catalogResult}
      />
    );
  }

  const [{ data: entries }, seasonNow, popular, topRated] = await Promise.all([
    entriesPromise,
    getCachedSeasonNowShelf(),
    getCachedPopularShelf(),
    getCachedTopRatedShelf(),
  ]);

  const shelves: Array<{
    id: string;
    title: string;
    subtitle: string;
    seeAllHref: string;
    result: CatalogResult<JikanAnime[]>;
  }> = [
    {
      id: "season-now",
      title: "Sedang Tayang Musim Ini",
      subtitle: "Anime yang sedang mengudara musim ini.",
      seeAllHref: "/discover?view=catalog&status=airing&sort=popularity",
      result: seasonNow,
    },
    {
      id: "popular",
      title: "Terpopuler",
      subtitle: "Judul paling banyak ditonton dan dibicarakan.",
      seeAllHref: "/discover?view=catalog&sort=popularity",
      result: popular,
    },
    {
      id: "top-rated",
      title: "Rating Tertinggi",
      subtitle: "Referensi skor global tertinggi di katalog.",
      seeAllHref: "/discover?view=catalog&sort=score",
      result: topRated,
    },
  ];

  const emptyCatalog: CatalogResult<CatalogPageData> = {
    ok: true,
    data: { items: [], currentPage: 1, lastVisiblePage: 1, hasNextPage: false },
  };

  return (
    <DiscoverClient
      isAuthenticated={Boolean(user)}
      initialEntries={entries ?? []}
      mode="shelves"
      currentPath={currentPath}
      catalogFilters={filters}
      catalogResult={emptyCatalog}
      shelves={shelves}
    />
  );
}

export default function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Discover Anime</h1>
        <p className="text-sm text-muted-foreground">
          Jelajahi katalog, baca opini komunitas, dan simpan anime pilihan ke
          koleksimu.
        </p>
      </div>

      <Suspense fallback={<DiscoverPageSkeleton />}>
        <DiscoverLoader searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
