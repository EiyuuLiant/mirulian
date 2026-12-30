import "server-only";
import { cacheLife } from "next/cache";
import type {
  CatalogAiringStatus,
  CatalogFormat,
  CatalogSort,
} from "@/lib/constants";
import {
  fetchAnimeCatalogPage,
  fetchSeasonNowAnime,
  fetchTopAnime,
  getAnimeById,
  JikanApiError,
  type CatalogPageData,
  type JikanAnime,
} from "@/lib/jikan";

export type CatalogResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; isRateLimited: boolean };

const SUCCESS_CACHE_PROFILE = {
  stale: 300,
  revalidate: 14400, // 4 hours
  expire: 86400, // 1 day
} as const;

const ERROR_CACHE_PROFILE = {
  stale: 30,
  revalidate: 60, // 1 minute so transient outages recover fast
  expire: 120,
} as const;

function toCatalogError<T>(err: unknown, fallbackMessage: string): CatalogResult<T> {
  if (err instanceof JikanApiError) {
    return {
      ok: false,
      error: err.message,
      isRateLimited: err.isRateLimited,
    };
  }

  return {
    ok: false,
    error: fallbackMessage,
    isRateLimited: false,
  };
}

export async function getCachedSeasonNowShelf(): Promise<
  CatalogResult<JikanAnime[]>
> {
  "use cache";
  try {
    const items = await fetchSeasonNowAnime(12);
    cacheLife(SUCCESS_CACHE_PROFILE);
    return { ok: true, data: items };
  } catch (err) {
    cacheLife(ERROR_CACHE_PROFILE);
    return toCatalogError(
      err,
      "Gagal memuat anime yang sedang tayang musim ini.",
    );
  }
}

export async function getCachedPopularShelf(): Promise<
  CatalogResult<JikanAnime[]>
> {
  "use cache";
  try {
    const items = await fetchTopAnime("popularity", 12);
    cacheLife(SUCCESS_CACHE_PROFILE);
    return { ok: true, data: items };
  } catch (err) {
    cacheLife(ERROR_CACHE_PROFILE);
    return toCatalogError(err, "Gagal memuat daftar anime terpopuler.");
  }
}

export async function getCachedTopRatedShelf(): Promise<
  CatalogResult<JikanAnime[]>
> {
  "use cache";
  try {
    const items = await fetchTopAnime("score", 12);
    cacheLife(SUCCESS_CACHE_PROFILE);
    return { ok: true, data: items };
  } catch (err) {
    cacheLife(ERROR_CACHE_PROFILE);
    return toCatalogError(err, "Gagal memuat daftar anime rating tertinggi.");
  }
}

export async function getCachedCatalogPage(
  sort: CatalogSort,
  genre: string,
  status: CatalogAiringStatus,
  format: CatalogFormat,
  page: number,
): Promise<CatalogResult<CatalogPageData>> {
  "use cache";
  try {
    const data = await fetchAnimeCatalogPage({
      sort,
      genre,
      status,
      format,
      page,
    });
    cacheLife(SUCCESS_CACHE_PROFILE);
    return { ok: true, data };
  } catch (err) {
    cacheLife(ERROR_CACHE_PROFILE);
    return toCatalogError(err, "Gagal memuat katalog anime. Silakan coba lagi.");
  }
}

export async function getCachedAnimeById(
  malId: number,
): Promise<CatalogResult<JikanAnime | null>> {
  "use cache";
  try {
    const anime = await getAnimeById(malId);
    cacheLife(SUCCESS_CACHE_PROFILE);
    return { ok: true, data: anime };
  } catch (err) {
    cacheLife(ERROR_CACHE_PROFILE);
    return toCatalogError(
      err,
      "Gagal memuat metadata anime dari API eksternal.",
    );
  }
}
