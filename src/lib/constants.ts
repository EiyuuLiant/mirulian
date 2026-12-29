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
