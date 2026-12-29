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
}

interface JikanImageSet {
  image_url?: string | null;
  large_image_url?: string | null;
}

interface JikanRawAnime {
  mal_id: number;
  title: string;
  title_english?: string | null;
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

interface AniListRawMedia {
  idMal?: number | null;
  title?: {
    romaji?: string | null;
    english?: string | null;
    native?: string | null;
  } | null;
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

const ANILIST_SEARCH_QUERY = `
  query SearchAnime($search: String!) {
    Page(page: 1, perPage: 15) {
      media(
        search: $search
        type: ANIME
        isAdult: false
        sort: [SEARCH_MATCH, POPULARITY_DESC]
      ) {
        idMal
        title {
          romaji
          english
          native
        }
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
      }
    }
  }
`;

const ANILIST_BY_MAL_ID_QUERY = `
  query GetAnimeByMalId($idMal: Int!) {
    Media(idMal: $idMal, type: ANIME, isAdult: false) {
      idMal
      title {
        romaji
        english
        native
      }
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
    }
  }
`;

function createTimeoutSignal(
  timeoutMs: number,
  callerSignal?: AbortSignal,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort(new DOMException("Jikan request timed out", "TimeoutError"));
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
  };
}

async function searchAnimeViaAniList(
  query: string,
  signal?: AbortSignal,
): Promise<JikanAnime[]> {
  const response = await fetch(ANILIST_GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      query: ANILIST_SEARCH_QUERY,
      variables: { search: query },
    }),
    signal,
  });

  if (response.status === 429) {
    throw new JikanApiError(
      "Batas pencarian API tercapai (Rate Limit 429). Tunggu beberapa detik lalu coba lagi.",
      429,
    );
  }

  if (!response.ok) {
    throw new JikanApiError(
      "Gagal mencari anime dari Jikan maupun AniList API. Silakan coba lagi.",
      response.status,
    );
  }

  const json = (await response.json()) as {
    data?: { Page?: { media?: AniListRawMedia[] } };
  };

  const seenIds = new Set<number>();
  const results: JikanAnime[] = [];

  for (const item of json.data?.Page?.media ?? []) {
    const normalized = normalizeAniListAnime(item);
    if (!normalized || seenIds.has(normalized.mal_id)) continue;
    seenIds.add(normalized.mal_id);
    results.push(normalized);
    if (results.length >= 12) break;
  }

  return results;
}

async function getAnimeByIdViaAniList(
  malId: number,
): Promise<JikanAnime | null> {
  const response = await fetch(ANILIST_GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      query: ANILIST_BY_MAL_ID_QUERY,
      variables: { idMal: malId },
    }),
    next: { revalidate: 3600 },
  });

  if (response.status === 404) {
    return null;
  }

  if (response.status === 429) {
    throw new JikanApiError(
      "Server API sedang sibuk (Rate Limit 429). Tunggu beberapa detik lalu muat ulang.",
      429,
    );
  }

  if (!response.ok) {
    throw new JikanApiError(
      "Gagal memuat detail anime dari Jikan maupun AniList API.",
      response.status,
    );
  }

  const json = (await response.json()) as {
    data?: { Media?: AniListRawMedia | null };
  };

  return json.data?.Media ? normalizeAniListAnime(json.data.Media) : null;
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

    if (response.status === 429) {
      throw new JikanApiError(
        "Terlalu banyak permintaan ke server Jikan (Rate Limit 429). Tunggu beberapa detik lalu coba lagi.",
        429,
      );
    }

    if (response.ok) {
      const json = (await response.json()) as { data?: JikanRawAnime[] };
      const seenIds = new Set<number>();
      const results: JikanAnime[] = [];

      for (const item of json.data ?? []) {
        if (seenIds.has(item.mal_id)) continue;
        seenIds.add(item.mal_id);
        results.push(normalizeJikanAnime(item));
      }

      return results;
    }
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    if (err instanceof JikanApiError && err.isRateLimited) {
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
      next: { revalidate: 3600 },
    });

    if (response.status === 404) {
      return null;
    }

    if (response.status === 429) {
      throw new JikanApiError(
        "Server Jikan sedang sibuk (Rate Limit 429). Tunggu beberapa detik lalu muat ulang.",
        429,
      );
    }

    if (response.ok) {
      const json = (await response.json()) as { data?: JikanRawAnime };
      return json.data ? normalizeJikanAnime(json.data) : null;
    }
  } catch (err) {
    if (err instanceof JikanApiError && err.isRateLimited) {
      throw err;
    }
  } finally {
    cleanup();
  }

  return getAnimeByIdViaAniList(malId);
}
