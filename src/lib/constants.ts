import type { RewatchStatus, Verdict, WatchStatus } from "@/types/database";

export const WATCH_STATUS_LABELS: Record<WatchStatus, string> = {
  watching: "Watching",
  completed: "Completed",
  plan_to_watch: "Plan to Watch",
  on_hold: "On Hold",
  dropped: "Dropped",
};

export const WATCH_STATUS_OPTIONS: Array<{
  value: WatchStatus;
  label: string;
}> = [
  { value: "watching", label: "Watching" },
  { value: "completed", label: "Completed" },
  { value: "plan_to_watch", label: "Plan to Watch" },
  { value: "on_hold", label: "On Hold" },
  { value: "dropped", label: "Dropped" },
];

export const REWATCH_STATUS_LABELS: Record<RewatchStatus, string> = {
  must_rewatch: "Wajib Rewatch",
  one_time: "Cukup Sekali",
  skip: "Nggak Usah Diulang",
};

export const REWATCH_STATUS_OPTIONS: Array<{
  value: RewatchStatus;
  label: string;
}> = [
  { value: "must_rewatch", label: "Wajib Rewatch" },
  { value: "one_time", label: "Cukup Sekali" },
  { value: "skip", label: "Nggak Usah Diulang" },
];

export const VERDICT_LABELS: Record<Verdict, string> = {
  masterpiece: "Masterpiece",
  great: "Great",
  good: "Good",
  mid: "Mid",
  bad: "Bad",
};

export const VERDICT_OPTIONS: Array<{
  value: Verdict;
  label: string;
}> = [
  { value: "masterpiece", label: "Masterpiece" },
  { value: "great", label: "Great" },
  { value: "good", label: "Good" },
  { value: "mid", label: "Mid" },
  { value: "bad", label: "Bad" },
];

export const PRESET_MOOD_TAGS = [
  "Nemenin Makan",
  "Bikin Mikir",
  "Hype / Aksi",
  "Healing",
  "Plot Twist",
  "Ending Ngeselin",
] as const;

export interface AnimeGenreOption {
  id: string;
  label: string;
  anilist: string;
  isAnilistTag?: boolean;
}

export const ANIME_GENRE_OPTIONS: readonly AnimeGenreOption[] = [
  { id: "1", label: "Action", anilist: "Action" },
  { id: "2", label: "Adventure", anilist: "Adventure" },
  { id: "4", label: "Comedy", anilist: "Comedy" },
  { id: "8", label: "Drama", anilist: "Drama" },
  { id: "10", label: "Fantasy", anilist: "Fantasy" },
  { id: "14", label: "Horror", anilist: "Horror" },
  { id: "7", label: "Mystery", anilist: "Mystery" },
  { id: "22", label: "Romance", anilist: "Romance" },
  { id: "24", label: "Sci-Fi", anilist: "Sci-Fi" },
  { id: "36", label: "Slice of Life", anilist: "Slice of Life" },
  { id: "30", label: "Sports", anilist: "Sports" },
  { id: "37", label: "Supernatural", anilist: "Supernatural" },
  { id: "41", label: "Suspense", anilist: "Thriller" },
  { id: "18", label: "Mecha", anilist: "Mecha" },
  { id: "19", label: "Music", anilist: "Music" },
  { id: "40", label: "Psychological", anilist: "Psychological" },
  { id: "23", label: "School", anilist: "School", isAnilistTag: true },
  { id: "62", label: "Isekai", anilist: "Isekai", isAnilistTag: true },
];

export type CatalogAiringStatus = "all" | "airing" | "complete" | "upcoming";
export type CatalogFormat =
  | "all"
  | "tv"
  | "movie"
  | "ova"
  | "ona"
  | "special";
export type CatalogSort = "popularity" | "score" | "newest";

export const CATALOG_AIRING_STATUS_OPTIONS: Array<{
  value: CatalogAiringStatus;
  label: string;
}> = [
  { value: "all", label: "Semua Status" },
  { value: "airing", label: "Sedang Tayang" },
  { value: "complete", label: "Tamat" },
  { value: "upcoming", label: "Akan Tayang" },
];

export const CATALOG_FORMAT_OPTIONS: Array<{
  value: CatalogFormat;
  label: string;
}> = [
  { value: "all", label: "Semua Format" },
  { value: "tv", label: "TV" },
  { value: "movie", label: "Movie" },
  { value: "ova", label: "OVA" },
  { value: "ona", label: "ONA" },
  { value: "special", label: "Special" },
];

export const CATALOG_SORT_OPTIONS: Array<{
  value: CatalogSort;
  label: string;
}> = [
  { value: "popularity", label: "Terpopuler" },
  { value: "score", label: "Skor Tertinggi" },
  { value: "newest", label: "Terbaru" },
];

const SEASON_LABELS_ID: Record<string, string> = {
  winter: "Winter",
  spring: "Spring",
  summer: "Summer",
  fall: "Fall",
};

export function formatAiringStatusId(status: string | null): string | null {
  if (!status) return null;
  const normalized = status.trim().toLowerCase();
  switch (normalized) {
    case "currently airing":
    case "releasing":
    case "airing":
      return "Sedang Tayang";
    case "finished airing":
    case "finished":
    case "complete":
      return "Tamat";
    case "not yet aired":
    case "not_yet_released":
    case "upcoming":
      return "Akan Tayang";
    case "cancelled":
      return "Dibatalkan";
    case "hiatus":
      return "Hiatus";
    default:
      return status.trim();
  }
}

export function formatSeasonYearId(
  season: string | null,
  releaseYear: number | null,
): string | null {
  const seasonLabel = season
    ? SEASON_LABELS_ID[season.trim().toLowerCase()] ?? season.trim()
    : null;
  if (seasonLabel && releaseYear) return `${seasonLabel} ${releaseYear}`;
  if (releaseYear) return String(releaseYear);
  return seasonLabel;
}

const dateFormatterId = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function formatDateId(isoString: string | null): string {
  if (!isoString) return "Belum tercatat";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Belum tercatat";
  return dateFormatterId.format(date);
}
