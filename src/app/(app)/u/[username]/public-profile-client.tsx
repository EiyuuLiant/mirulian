"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Copy,
  Eye,
  EyeOff,
  Film,
  RotateCcw,
  Search,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  formatDateId,
  REWATCH_STATUS_LABELS,
  REWATCH_STATUS_OPTIONS,
  VERDICT_LABELS,
  WATCH_STATUS_LABELS,
  WATCH_STATUS_OPTIONS,
} from "@/lib/constants";
import { isOptimizedPosterUrl } from "@/lib/jikan";
import { cn } from "@/lib/utils";
import type {
  PublicEntryWithAnimeAndLogs,
  RewatchStatus,
  WatchStatus,
} from "@/types/database";

type PublicSortOption = "updated_at" | "rewatch_count" | "score";

const SORT_LABELS: Record<PublicSortOption, string> = {
  updated_at: "Terbaru Diupdate",
  rewatch_count: "Paling Sering Direwatch",
  score: "Skor Tertinggi",
};

const SORT_OPTIONS: Array<{ value: PublicSortOption; label: string }> = [
  { value: "updated_at", label: SORT_LABELS.updated_at },
  { value: "rewatch_count", label: SORT_LABELS.rewatch_count },
  { value: "score", label: SORT_LABELS.score },
];

export function ShareProfileButton({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      const fullUrl = new URL(
        `/u/${username}`,
        window.location.origin,
      ).toString();
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast.success("Link profil berhasil disalin!");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin link profil.");
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={handleCopy}>
      {copied ? (
        <Check aria-hidden="true" />
      ) : (
        <Copy aria-hidden="true" />
      )}
      <span>{copied ? "Link Disalin" : "Salin Link Profil"}</span>
    </Button>
  );
}

function PublicEntryCard({
  entry,
  eager = false,
  onOpenDetail,
}: {
  entry: PublicEntryWithAnimeAndLogs;
  eager?: boolean;
  onOpenDetail: (entry: PublicEntryWithAnimeAndLogs) => void;
}) {
  const [isRevealed, setIsRevealed] = useState(false);
  const anime = entry.animes;
  const hasRecap = Boolean(entry.recap_text?.trim());
  const isBlurred = entry.is_spoiler_hidden && !isRevealed && hasRecap;

  const metaParts = [
    anime.release_year ? String(anime.release_year) : null,
    anime.format ?? null,
    anime.total_episodes ? `${anime.total_episodes} ep` : "? ep",
  ].filter(Boolean);

  const visibleTags = entry.tags.slice(0, 3);
  const extraTagCount = entry.tags.length - visibleTags.length;

  return (
    <Card className="flex h-full flex-col justify-between gap-0 py-4">
      <div className="flex gap-3.5 px-4">
        <Link
          href={`/anime/${anime.mal_id}`}
          aria-label={`Buka halaman ${anime.title}`}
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

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="space-y-1">
            <Link
              href={`/anime/${anime.mal_id}`}
              className="line-clamp-2 text-sm font-semibold leading-snug transition-colors hover:text-primary"
              title={anime.title}
            >
              {anime.title}
            </Link>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              <span>{metaParts.join(" • ")}</span>
              {entry.score !== null && (
                <span className="inline-flex items-center gap-0.5 font-medium text-foreground">
                  <Star
                    className="size-3 fill-amber-400 text-amber-400"
                    aria-hidden="true"
                  />
                  {entry.score}/10
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">
              {WATCH_STATUS_LABELS[entry.status]}
            </Badge>
            <Badge
              variant={
                entry.rewatch_status === "must_rewatch" ? "default" : "outline"
              }
            >
              {REWATCH_STATUS_LABELS[entry.rewatch_status]}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
            <RotateCcw className="size-3 shrink-0" aria-hidden="true" />
            <span>Rewatch {entry.rewatch_count}x</span>
            {entry.verdict && <span>• {VERDICT_LABELS[entry.verdict]}</span>}
          </div>

          {visibleTags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {visibleTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-muted/70 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
              {extraTagCount > 0 && (
                <span className="rounded-md bg-muted/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  +{extraTagCount}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 space-y-2.5 border-t border-border/60 px-4 pt-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground">
            <span>Quick Recap</span>
            {hasRecap && entry.is_spoiler_hidden && (
              <button
                type="button"
                onClick={() => setIsRevealed((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
              >
                {isRevealed ? (
                  <>
                    <EyeOff className="size-3" aria-hidden="true" />
                    <span>Sembunyikan</span>
                  </>
                ) : (
                  <>
                    <Eye className="size-3" aria-hidden="true" />
                    <span>Lihat Spoiler</span>
                  </>
                )}
              </button>
            )}
          </div>

          {hasRecap ? (
            <p
              className={cn(
                "line-clamp-2 text-xs leading-relaxed text-muted-foreground transition-all",
                isBlurred && "select-none opacity-65 blur-sm",
              )}
            >
              {entry.recap_text}
            </p>
          ) : (
            <p className="text-xs italic text-muted-foreground/70">
              Belum ada quick recap.
            </p>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => onOpenDetail(entry)}
        >
          <BookOpen aria-hidden="true" />
          <span>Baca Memory Card</span>
        </Button>
      </div>
    </Card>
  );
}

function MemoryCardDialogBody({
  entry,
}: {
  entry: PublicEntryWithAnimeAndLogs;
}) {
  const [isRevealed, setIsRevealed] = useState(!entry.is_spoiler_hidden);
  const anime = entry.animes;
  const hasSpoilerText = Boolean(
    entry.opinion_text?.trim() || entry.recap_text?.trim(),
  );
  const isBlurred = entry.is_spoiler_hidden && !isRevealed && hasSpoilerText;

  const metaParts = [
    anime.release_year ? String(anime.release_year) : null,
    anime.format ?? null,
    anime.total_episodes ? `${anime.total_episodes} Episode` : "? Episode",
  ].filter(Boolean);

  return (
    <>
      <DialogHeader className="pr-8">
        <div className="flex gap-3.5">
          <div className="relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-20">
            {anime.cover_url ? (
              <Image
                src={anime.cover_url}
                alt={anime.title}
                fill
                sizes="80px"
                className="object-cover"
                unoptimized={!isOptimizedPosterUrl(anime.cover_url)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                <Film className="size-5" aria-hidden="true" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <DialogTitle className="leading-snug">{anime.title}</DialogTitle>
            <DialogDescription>{metaParts.join(" • ")}</DialogDescription>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Badge variant="secondary">
                {WATCH_STATUS_LABELS[entry.status]}
              </Badge>
              <Badge
                variant={
                  entry.rewatch_status === "must_rewatch"
                    ? "default"
                    : "outline"
                }
              >
                {REWATCH_STATUS_LABELS[entry.rewatch_status]}
              </Badge>
              {entry.verdict && (
                <Badge variant="outline">{VERDICT_LABELS[entry.verdict]}</Badge>
              )}
              {entry.score !== null && (
                <Badge variant="outline" className="gap-1">
                  <Star
                    className="size-3 fill-amber-400 text-amber-400"
                    aria-hidden="true"
                  />
                  <span>{entry.score}/10</span>
                </Badge>
              )}
            </div>
          </div>
        </div>
      </DialogHeader>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg border border-border/60 bg-muted/25 p-2.5">
            <p className="text-muted-foreground">Rewatch</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums">
              {entry.rewatch_count}x
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-muted/25 p-2.5">
            <p className="text-muted-foreground">Terakhir Ditonton</p>
            <p className="mt-0.5 text-sm font-semibold">
              {formatDateId(entry.last_watched_at)}
            </p>
          </div>
        </div>

        {entry.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {entry.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {entry.favorite_arc?.trim() && (
          <div className="space-y-1 rounded-lg border border-border/60 bg-muted/20 p-3">
            <p className="text-xs font-medium text-muted-foreground">
              Arc / Episode Favorit
            </p>
            <p className="text-sm text-foreground">{entry.favorite_arc}</p>
          </div>
        )}

        {hasSpoilerText && (
          <div className="space-y-3">
            {entry.is_spoiler_hidden && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  {isRevealed
                    ? "Catatan spoiler sedang ditampilkan."
                    : "Catatan dilindungi spoiler oleh penulis."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setIsRevealed((prev) => !prev)}
                >
                  {isRevealed ? (
                    <>
                      <EyeOff aria-hidden="true" />
                      <span>Sembunyikan</span>
                    </>
                  ) : (
                    <>
                      <Eye aria-hidden="true" />
                      <span>Tampilkan Spoiler</span>
                    </>
                  )}
                </Button>
              </div>
            )}

            <div
              className={cn(
                "space-y-3 transition-all",
                isBlurred && "select-none opacity-60 blur-md",
              )}
            >
              {entry.opinion_text?.trim() && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    Kesan &amp; Opini
                  </p>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                    {entry.opinion_text}
                  </p>
                </div>
              )}

              {entry.recap_text?.trim() && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    Quick Recap
                  </p>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {entry.recap_text}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {!hasSpoilerText && !entry.favorite_arc?.trim() && (
          <p className="rounded-lg border border-dashed border-border/70 px-4 py-6 text-center text-sm text-muted-foreground">
            Belum ada catatan teks pada Memory Card ini.
          </p>
        )}

        <Separator />

        <div className="space-y-2">
          <h3 className="text-xs font-medium text-muted-foreground">
            Riwayat Rewatch ({entry.rewatch_logs.length})
          </h3>
          {entry.rewatch_logs.length === 0 ? (
            <p className="text-xs italic text-muted-foreground/80">
              Belum ada riwayat rewatch tercatat.
            </p>
          ) : (
            <ul className="space-y-2">
              {entry.rewatch_logs.map((log) => (
                <li
                  key={log.id}
                  className="space-y-0.5 rounded-lg border border-border/60 bg-muted/20 px-3 py-2"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <CalendarDays className="size-3" aria-hidden="true" />
                    <span>{formatDateId(log.watched_at)}</span>
                  </div>
                  {log.note && (
                    <p className="text-xs text-foreground">{log.note}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <DialogFooter>
        <Link
          href={`/anime/${anime.mal_id}`}
          className={cn(buttonVariants({ size: "sm" }), "w-full sm:w-auto")}
        >
          <span>Buka Halaman Anime</span>
          <ArrowRight aria-hidden="true" />
        </Link>
      </DialogFooter>
    </>
  );
}

export function PublicProfileClient({
  entries,
  displayName,
}: {
  entries: PublicEntryWithAnimeAndLogs[];
  displayName: string;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<WatchStatus | "all">("all");
  const [rewatchFilter, setRewatchFilter] = useState<RewatchStatus | "all">(
    "all",
  );
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<PublicSortOption>("updated_at");
  const [selectedEntry, setSelectedEntry] =
    useState<PublicEntryWithAnimeAndLogs | null>(null);

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const entry of entries) {
      for (const tag of entry.tags) {
        if (tag.trim()) tagSet.add(tag);
      }
    }
    return Array.from(tagSet);
  }, [entries]);

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    statusFilter !== "all" ||
    rewatchFilter !== "all" ||
    tagFilter !== "all";

  const filteredAndSortedEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = entries.filter((entry) => {
      if (statusFilter !== "all" && entry.status !== statusFilter) {
        return false;
      }
      if (rewatchFilter !== "all" && entry.rewatch_status !== rewatchFilter) {
        return false;
      }
      if (tagFilter !== "all" && !entry.tags.includes(tagFilter)) {
        return false;
      }
      if (q) {
        const haystacks = [
          entry.animes.title,
          entry.animes.title_english,
          entry.recap_text,
          entry.opinion_text,
          entry.favorite_arc,
        ];
        if (!haystacks.some((text) => text?.toLowerCase().includes(q))) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case "rewatch_count":
          return (
            b.rewatch_count - a.rewatch_count ||
            b.updated_at.localeCompare(a.updated_at)
          );
        case "score": {
          if (a.score !== null && b.score !== null) {
            return (
              b.score - a.score || b.updated_at.localeCompare(a.updated_at)
            );
          }
          if (a.score !== null && b.score === null) return -1;
          if (a.score === null && b.score !== null) return 1;
          return b.updated_at.localeCompare(a.updated_at);
        }
        case "updated_at":
        default:
          return b.updated_at.localeCompare(a.updated_at);
      }
    });

    return sorted;
  }, [entries, searchQuery, statusFilter, rewatchFilter, tagFilter, sortBy]);

  function resetFilters() {
    setSearchQuery("");
    setStatusFilter("all");
    setRewatchFilter("all");
    setTagFilter("all");
  }

  if (entries.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-14 text-center">
          <BookOpen
            className="size-8 text-muted-foreground/60"
            aria-hidden="true"
          />
          <h2 className="font-semibold">Belum Ada Koleksi Publik</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            {displayName} belum membagikan catatan anime publik.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="text"
            inputMode="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Cari judul, recap, opini, atau arc favorit..."
            aria-label="Cari di koleksi publik"
            className="h-10 pl-9 pr-9"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <Select
          value={sortBy}
          onValueChange={(value) => {
            if (!value) return;
            setSortBy(value as PublicSortOption);
          }}
        >
          <SelectTrigger
            aria-label="Urutkan koleksi publik"
            className="h-10 w-full shrink-0 sm:w-56"
          >
            <span>{SORT_LABELS[sortBy]}</span>
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2.5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter status tontonan"
        >
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            aria-pressed={statusFilter === "all"}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              statusFilter === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            Semua
          </button>
          {WATCH_STATUS_OPTIONS.map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter rewatchability"
        >
          <button
            type="button"
            onClick={() => setRewatchFilter("all")}
            aria-pressed={rewatchFilter === "all"}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              rewatchFilter === "all"
                ? "border-foreground bg-secondary text-foreground"
                : "border-border/70 bg-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            )}
          >
            Semua Rewatch
          </button>
          {REWATCH_STATUS_OPTIONS.map((option) => {
            const active = rewatchFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setRewatchFilter(option.value)}
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-foreground bg-secondary text-foreground"
                    : "border-border/70 bg-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {availableTags.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter mood tags"
          >
            <button
              type="button"
              onClick={() => setTagFilter("all")}
              aria-pressed={tagFilter === "all"}
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                tagFilter === "all"
                  ? "border-foreground/50 bg-muted text-foreground"
                  : "border-border/60 bg-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground",
              )}
            >
              Semua Tag
            </button>
            {availableTags.map((tag) => {
              const active = tagFilter === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTagFilter(active ? "all" : tag)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                    active
                      ? "border-foreground/50 bg-muted text-foreground"
                      : "border-border/60 bg-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                  )}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Menampilkan{" "}
          <strong className="text-foreground">
            {filteredAndSortedEntries.length}
          </strong>{" "}
          dari <strong className="text-foreground">{entries.length}</strong>{" "}
          anime publik
        </span>
        {hasActiveFilter && (
          <Button variant="ghost" size="xs" onClick={resetFilters}>
            <RotateCcw aria-hidden="true" />
            <span>Reset Filter</span>
          </Button>
        )}
      </div>

      {filteredAndSortedEntries.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Search
              className="size-8 text-muted-foreground/60"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="font-semibold">Tidak ada anime yang cocok</h2>
              <p className="max-w-md text-sm text-muted-foreground">
                Coba ubah kata kunci pencarian atau reset filter untuk melihat
                koleksi publik lainnya.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={resetFilters}>
              <RotateCcw aria-hidden="true" />
              <span>Reset Filter</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAndSortedEntries.map((entry, index) => (
            <PublicEntryCard
              key={entry.id}
              entry={entry}
              eager={index < 3}
              onOpenDetail={setSelectedEntry}
            />
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(selectedEntry)}
        onOpenChange={(open) => {
          if (!open) setSelectedEntry(null);
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
          {selectedEntry && (
            <MemoryCardDialogBody
              key={selectedEntry.id}
              entry={selectedEntry}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
