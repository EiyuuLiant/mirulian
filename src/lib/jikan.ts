import {
  ANIME_GENRE_OPTIONS,
  type CatalogAiringStatus,
  type CatalogFormat,
  type CatalogSort,
} from "@/lib/constants";

const JIKAN_BASE_URL = "https://api.jikan.moe/v4";
const ANILIST_GRAPHQL_URL = "https://graphql.anilist.co";
const JIKAN_TIMEOUT_MS = 5000;

const OPTIMIZED_POSTER_HOSTS = new Set([
  "cdn.myanimelist.net",
  "s4.anilist.co",
]);

export function isOptimizedPosterUrl(url: string): boolean {
  try {
    return OPTIMIZED_POSTER_HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

export class JikanApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "JikanApiError";
    this.status = status;
  }

  get isRateLimited(): boolean {
    return this.status === 429;
  }
}

export interface JikanAnime {
  mal_id: number;
  title: string;
  title_english: string | null;
  cover_url: string | null;
  total_episodes: number | null;
  release_year: number | null;
  genres: string[];
  synopsis: string | null;
  format: string | null;
  airing_status: string | null;
  season: string | null;
  mal_score: number | null;
}

export interface CatalogQueryParams {
  sort: CatalogSort;
  genre: string;
  status: CatalogAiringStatus;
  format: CatalogFormat;
  page: number;
}

export interface CatalogPageData {
  items: JikanAnime[];
  currentPage: number;
  lastVisiblePage: number;
  hasNextPage: boolean;
}

interface JikanImageSet {
  image_url?: string | null;
  large_image_url?: string | null;
}

interface JikanRawAnime {
  mal_id: number;
  title: string;
  title_english?: string | null;
  type?: string | null;
  status?: string | null;
  season?: string | null;
  score?: number | null;
  images?: {
    jpg?: JikanImageSet;
    webp?: JikanImageSet;
  };
  episodes?: number | null;
  year?: number | null;
  aired?: {
    prop?: {
      from?: {
        year?: number | null;
      };
    };
  };
  genres?: Array<{ name?: string }>;
  synopsis?: string | null;
}

interface JikanPagination {
  last_visible_page?: number;
  has_next_page?: boolean;
  current_page?: number;
}

interface AniListRawMedia {
  idMal?: number | null;
  title?: {
    romaji?: string | null;
    english?: string | null;
    native?: string | null;
  } | null;
  format?: string | null;
  status?: string | null;
  season?: string | null;
  averageScore?: number | null;
  coverImage?: {
    extraLarge?: string | null;
    large?: string | null;
  } | null;
  episodes?: number | null;
  seasonYear?: number | null;
  startDate?: {
    year?: number | null;
  } | null;
  genres?: Array<string | null> | null;
  description?: string | null;
}

const ANILIST_MEDIA_FIELDS = `
  idMal
  title {
    romaji
    english
    native
  }
  format
  status
  season
  averageScore
  coverImage {
    extraLarge
    large
  }
  episodes
  seasonYear
  startDate {
    year
  }
  genres
  description(asHtml: false)
`;

const ANILIST_SEARCH_QUERY = `
  query SearchAnime($search: String!) {
    Page(page: 1, perPage: 15) {
      media(
        search: $search
        type: ANIME
        isAdult: false
        sort: [SEARCH_MATCH, POPULARITY_DESC]
      ) {
        ${ANILIST_MEDIA_FIELDS}
      }
    }
  }
`;

const ANILIST_BY_MAL_ID_QUERY = `
  query GetAnimeByMalId($idMal: Int!) {
    Media(idMal: $idMal, type: ANIME, isAdult: false) {
      ${ANILIST_MEDIA_FIELDS}
    }
  }
`;

const ANILIST_CATALOG_QUERY = `
  query CatalogAnime(
    $page: Int!
    $perPage: Int!
    $sort: [MediaSort]
    $status: MediaStatus
    $format: MediaFormat
    $genreIn: [String]
    $tagIn: [String]
  ) {
    Page(page: $page, perPage: $perPage) {
      pageInfo {
        currentPage
        lastPage
        hasNextPage
      }
      media(
        type: ANIME
        isAdult: false
        sort: $sort
        status: $status
        format: $format
        genre_in: $genreIn
        tag_in: $tagIn
      ) {
        ${ANILIST_MEDIA_FIELDS}
      }
    }
  }
`;

function createTimeoutSignal(
  timeoutMs: number,
  callerSignal?: AbortSignal,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort(
      new DOMException("Jikan request timed out", "TimeoutError"),
    );
  }, timeoutMs);

  const onCallerAbort = () => {
    controller.abort(callerSignal?.reason);
  };

  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort(callerSignal.reason);
    } else {
      callerSignal.addEventListener("abort", onCallerAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timeoutId);
      callerSignal?.removeEventListener("abort", onCallerAbort);
    },
  };
}

function cleanSynopsis(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&rsquo;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return cleaned || null;
}

function mapAniListFormat(format?: string | null): string | null {
  if (!format) return null;
  switch (format) {
    case "TV":
    case "TV_SHORT":
      return "TV";
    case "MOVIE":
      return "Movie";
    case "OVA":
      return "OVA";
    case "ONA":
      return "ONA";
    case "SPECIAL":
      return "Special";
    case "MUSIC":
      return "Music";
    default:
      return format;
  }
}

function mapAniListStatus(status?: string | null): string | null {
  if (!status) return null;
  switch (status) {
    case "RELEASING":
      return "Currently Airing";
    case "FINISHED":
      return "Finished Airing";
    case "NOT_YET_RELEASED":
      return "Not yet aired";
    case "CANCELLED":
      return "Cancelled";
    case "HIATUS":
      return "Hiatus";
    default:
      return status;
  }
}

function normalizeJikanAnime(raw: JikanRawAnime): JikanAnime {
  const coverCandidates = [
    raw.images?.webp?.large_image_url,
    raw.images?.jpg?.large_image_url,
    raw.images?.webp?.image_url,
    raw.images?.jpg?.image_url,
  ];
  const cover_url =
    coverCandidates
      .find((url) => typeof url === "string" && url.trim() !== "")
      ?.trim() ?? null;

  const genres = (raw.genres ?? [])
    .map((genre) => genre.name?.trim())
    .filter((name): name is string => Boolean(name));

  return {
    mal_id: raw.mal_id,
    title: raw.title,
    title_english: raw.title_english?.trim() || null,
    cover_url,
    total_episodes: typeof raw.episodes === "number" ? raw.episodes : null,
    release_year: raw.year ?? raw.aired?.prop?.from?.year ?? null,
    genres,
    synopsis: raw.synopsis?.trim() || null,
    format: raw.type?.trim() || null,
    airing_status: raw.status?.trim() || null,
    season: raw.season?.trim().toLowerCase() || null,
    mal_score:
      typeof raw.score === "number" && Number.isFinite(raw.score)
        ? Math.round(raw.score * 100) / 100
        : null,
  };
}

function normalizeAniListAnime(raw: AniListRawMedia): JikanAnime | null {
  if (typeof raw.idMal !== "number" || raw.idMal <= 0) {
    return null;
  }

  const title =
    raw.title?.romaji?.trim() ||
    raw.title?.english?.trim() ||
    raw.title?.native?.trim();

  if (!title) {
    return null;
  }

  const cover_url =
    raw.coverImage?.extraLarge?.trim() ||
    raw.coverImage?.large?.trim() ||
    null;

  const genres = (raw.genres ?? [])
    .map((genre) => genre?.trim())
    .filter((name): name is string => Boolean(name));

  return {
    mal_id: raw.idMal,
    title,
    title_english: raw.title?.english?.trim() || null,
    cover_url,
    total_episodes: typeof raw.episodes === "number" ? raw.episodes : null,
    release_year: raw.seasonYear ?? raw.startDate?.year ?? null,
    genres,
    synopsis: cleanSynopsis(raw.description),
    format: mapAniListFormat(raw.format),
    airing_status: mapAniListStatus(raw.status),
    season: raw.season?.trim().toLowerCase() || null,
    mal_score:
      typeof raw.averageScore === "number" && Number.isFinite(raw.averageScore)
        ? Math.round((raw.averageScore / 10) * 100) / 100
        : null,
  };
}

function dedupeJikanList(items: JikanRawAnime[], maxCount: number): JikanAnime[] {
  const seenIds = new Set<number>();
  const results: JikanAnime[] = [];

  for (const item of items) {
    if (seenIds.has(item.mal_id)) continue;
    seenIds.add(item.mal_id);
    results.push(normalizeJikanAnime(item));
    if (results.length >= maxCount) break;
  }

  return results;
}

function dedupeAniList(
  items: AniListRawMedia[],
  maxCount: number,
): JikanAnime[] {
  const seenIds = new Set<number>();
  const results: JikanAnime[] = [];

  for (const item of items) {
    const normalized = normalizeAniListAnime(item);
    if (!normalized || seenIds.has(normalized.mal_id)) continue;
    seenIds.add(normalized.mal_id);
    results.push(normalized);
    if (results.length >= maxCount) break;
  }

  return results;
}

async function fetchAniListGraphQL<TData>(
  query: string,
  variables: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<TData> {
  const { signal: timedSignal, cleanup } = createTimeoutSignal(
    JIKAN_TIMEOUT_MS + 2000,
    signal,
  );

  try {
    const response = await fetch(ANILIST_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query, variables }),
      signal: timedSignal,
    });

    if (response.status === 429) {
      throw new JikanApiError(
        "Batas permintaan API tercapai (Rate Limit 429). Tunggu beberapa detik lalu coba lagi.",
        429,
      );
    }

    if (!response.ok) {
      throw new JikanApiError(
        "Gagal memuat katalog anime dari Jikan maupun AniList API. Silakan coba lagi.",
        response.status,
      );
    }

    const json = (await response.json()) as {
      data?: TData;
      errors?: Array<{ message?: string }>;
    };

    if (!json.data) {
      throw new JikanApiError(
        "Respons dari AniList API tidak lengkap. Silakan coba lagi.",
        502,
      );
    }

    return json.data;
  } finally {
    cleanup();
  }
}

async function searchAnimeViaAniList(
  query: string,
  signal?: AbortSignal,
): Promise<JikanAnime[]> {
  const data = await fetchAniListGraphQL<{
    Page?: { media?: AniListRawMedia[] };
  }>(ANILIST_SEARCH_QUERY, { search: query }, signal);

  return dedupeAniList(data.Page?.media ?? [], 12);
}

async function getAnimeByIdViaAniList(
  malId: number,
): Promise<JikanAnime | null> {
  const data = await fetchAniListGraphQL<{
    Media?: AniListRawMedia | null;
  }>(ANILIST_BY_MAL_ID_QUERY, { idMal: malId });

  return data.Media ? normalizeAniListAnime(data.Media) : null;
}

function mapCatalogSortToAniList(sort: CatalogSort): string[] {
  switch (sort) {
    case "score":
      return ["SCORE_DESC"];
    case "newest":
      return ["START_DATE_DESC", "POPULARITY_DESC"];
    case "popularity":
    default:
      return ["POPULARITY_DESC"];
  }
}

function mapCatalogStatusToAniList(
  status: CatalogAiringStatus,
): string | undefined {
  switch (status) {
    case "airing":
      return "RELEASING";
    case "complete":
      return "FINISHED";
    case "upcoming":
      return "NOT_YET_RELEASED";
    case "all":
    default:
      return undefined;
  }
}

function mapCatalogFormatToAniList(format: CatalogFormat): string | undefined {
  switch (format) {
    case "tv":
      return "TV";
    case "movie":
      return "MOVIE";
    case "ova":
      return "OVA";
    case "ona":
      return "ONA";
    case "special":
      return "SPECIAL";
    case "all":
    default:
      return undefined;
  }
}

async function fetchCatalogViaAniList(
  params: CatalogQueryParams,
  perPage: number,
): Promise<CatalogPageData> {
  const variables: Record<string, unknown> = {
    page: params.page,
    perPage,
    sort: mapCatalogSortToAniList(params.sort),
  };

  const mappedStatus = mapCatalogStatusToAniList(params.status);
  if (mappedStatus) variables.status = mappedStatus;

  const mappedFormat = mapCatalogFormatToAniList(params.format);
  if (mappedFormat) variables.format = mappedFormat;

  if (params.genre && params.genre !== "all") {
    const genreOption = ANIME_GENRE_OPTIONS.find(
      (item) => item.id === params.genre,
    );
    if (genreOption) {
      if (genreOption.isAnilistTag) {
        variables.tagIn = [genreOption.anilist];
      } else {
        variables.genreIn = [genreOption.anilist];
      }
    }
  }

  const data = await fetchAniListGraphQL<{
    Page?: {
      pageInfo?: {
        currentPage?: number;
        lastPage?: number;
        hasNextPage?: boolean;
      };
      media?: AniListRawMedia[];
    };
  }>(ANILIST_CATALOG_QUERY, variables);

  const pageInfo = data.Page?.pageInfo;
  const items = dedupeAniList(data.Page?.media ?? [], perPage);
  const currentPage = pageInfo?.currentPage ?? params.page;
  const hasNextPage = Boolean(pageInfo?.hasNextPage);
  const lastVisiblePage = Math.max(
    currentPage,
    pageInfo?.lastPage ?? (hasNextPage ? currentPage + 1 : currentPage),
  );

  return {
    items,
    currentPage,
    lastVisiblePage,
    hasNextPage,
  };
}

export async function searchAnime(
  query: string,
  signal?: AbortSignal,
): Promise<JikanAnime[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  const { signal: jikanSignal, cleanup } = createTimeoutSignal(
    JIKAN_TIMEOUT_MS,
    signal,
  );

  try {
    const response = await fetch(
      `${JIKAN_BASE_URL}/anime?q=${encodeURIComponent(trimmed)}&limit=12&sfw=true`,
      { signal: jikanSignal },
    );

    if (response.ok) {
      const json = (await response.json()) as { data?: JikanRawAnime[] };
      return dedupeJikanList(json.data ?? [], 12);
    }
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
  } finally {
    cleanup();
  }

  return searchAnimeViaAniList(trimmed, signal);
}

export async function getAnimeById(malId: number): Promise<JikanAnime | null> {
  const { signal: jikanSignal, cleanup } = createTimeoutSignal(JIKAN_TIMEOUT_MS);

  try {
    const response = await fetch(`${JIKAN_BASE_URL}/anime/${malId}`, {
      signal: jikanSignal,
    });

    if (response.status === 404) {
      return null;
    }

    if (response.ok) {
      const json = (await response.json()) as { data?: JikanRawAnime };
      return json.data ? normalizeJikanAnime(json.data) : null;
    }
  } catch {
    // Fall back to AniList GraphQL on timeout, network error, or 429.
  } finally {
    cleanup();
  }

  return getAnimeByIdViaAniList(malId);
}

export async function fetchSeasonNowAnime(limit = 12): Promise<JikanAnime[]> {
  const { signal: jikanSignal, cleanup } = createTimeoutSignal(JIKAN_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${JIKAN_BASE_URL}/seasons/now?sfw=true&limit=${limit}`,
      { signal: jikanSignal },
    );

    if (response.ok) {
      const json = (await response.json()) as { data?: JikanRawAnime[] };
      const results = dedupeJikanList(json.data ?? [], limit);
      if (results.length > 0) return results;
    }
  } catch {
    // Fall back to AniList GraphQL on timeout, network error, or 429.
  } finally {
    cleanup();
  }

  const fallback = await fetchCatalogViaAniList(
    {
      sort: "popularity",
      genre: "all",
      status: "airing",
      format: "all",
      page: 1,
    },
    limit,
  );
  return fallback.items;
}

export async function fetchTopAnime(
  kind: "popularity" | "score",
  limit = 12,
): Promise<JikanAnime[]> {
  const filterParam = kind === "popularity" ? "&filter=bypopularity" : "";
  const { signal: jikanSignal, cleanup } = createTimeoutSignal(JIKAN_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${JIKAN_BASE_URL}/top/anime?sfw=true&limit=${limit}${filterParam}`,
      { signal: jikanSignal },
    );

    if (response.ok) {
      const json = (await response.json()) as { data?: JikanRawAnime[] };
      const results = dedupeJikanList(json.data ?? [], limit);
      if (results.length > 0) return results;
    }
  } catch {
    // Fall back to AniList GraphQL on timeout, network error, or 429.
  } finally {
    cleanup();
  }

  const fallback = await fetchCatalogViaAniList(
    {
      sort: kind === "score" ? "score" : "popularity",
      genre: "all",
      status: "all",
      format: "all",
      page: 1,
    },
    limit,
  );
  return fallback.items;
}

export async function fetchAnimeCatalogPage(
  params: CatalogQueryParams,
): Promise<CatalogPageData> {
  const perPage = 24;
  const search = new URLSearchParams({
    sfw: "true",
    limit: String(perPage),
    page: String(params.page),
    sort: "desc",
  });

  if (params.sort === "score") {
    search.set("order_by", "score");
  } else if (params.sort === "newest") {
    search.set("order_by", "start_date");
  } else {
    search.set("order_by", "members");
  }

  if (params.genre && params.genre !== "all") {
    search.set("genres", params.genre);
  }
  if (params.status && params.status !== "all") {
    search.set("status", params.status);
  }
  if (params.format && params.format !== "all") {
    search.set("type", params.format);
  }

  const { signal: jikanSignal, cleanup } = createTimeoutSignal(JIKAN_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${JIKAN_BASE_URL}/anime?${search.toString()}`,
      { signal: jikanSignal },
    );

    if (response.ok) {
      const json = (await response.json()) as {
        data?: JikanRawAnime[];
        pagination?: JikanPagination;
      };
      const items = dedupeJikanList(json.data ?? [], perPage);
      const currentPage = json.pagination?.current_page ?? params.page;
      const hasNextPage = Boolean(json.pagination?.has_next_page);
      const lastVisiblePage = Math.max(
        currentPage,
        json.pagination?.last_visible_page ??
          (hasNextPage ? currentPage + 1 : currentPage),
      );

      return {
        items,
        currentPage,
        lastVisiblePage,
        hasNextPage,
      };
    }
  } catch {
    // Fall back to AniList GraphQL on timeout, network error, or 429.
  } finally {
    cleanup();
  }

  return fetchCatalogViaAniList(params, perPage);
}
