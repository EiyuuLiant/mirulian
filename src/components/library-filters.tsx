"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Compass, RotateCcw, Search, X } from "lucide-react";
import { AnimeCard } from "@/components/anime-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  PRESET_MOOD_TAGS,
  REWATCH_STATUS_OPTIONS,
  WATCH_STATUS_OPTIONS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import type {
  RewatchStatus,
  UserEntryWithAnime,
  WatchStatus,
} from "@/types/database";

type SortOption = "updated_at" | "rewatch_count" | "last_watched_at" | "score";

const SORT_LABELS: Record<SortOption, string> = {
  updated_at: "Terakhir Diupdate",
  rewatch_count: "Paling Sering Direwatch",
  last_watched_at: "Paling Lama Tidak Ditonton",
  score: "Rating Tertinggi",
};

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "updated_at", label: SORT_LABELS.updated_at },
  { value: "rewatch_count", label: SORT_LABELS.rewatch_count },
  { value: "last_watched_at", label: SORT_LABELS.last_watched_at },
  { value: "score", label: SORT_LABELS.score },
];

export function LibraryFilters({
  entries,
}: {
  entries: UserEntryWithAnime[];
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<WatchStatus | "all">("all");
  const [rewatchFilter, setRewatchFilter] = useState<RewatchStatus | "all">(
    "all",
  );
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("updated_at");

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>(PRESET_MOOD_TAGS);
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
        const matched = haystacks.some((text) =>
          text?.toLowerCase().includes(q),
        );
        if (!matched) return false;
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
        case "last_watched_at": {
          if (a.last_watched_at && b.last_watched_at) {
            return a.last_watched_at.localeCompare(b.last_watched_at);
          }
          if (a.last_watched_at && !b.last_watched_at) return -1;
          if (!a.last_watched_at && b.last_watched_at) return 1;
          return a.updated_at.localeCompare(b.updated_at);
        }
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
        <CardContent className="flex flex-col items-center justify-center gap-4 py-14 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Compass className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">
              Koleksi Animemu Masih Kosong
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Mulai cari judul anime favoritmu, simpan ringkasan alur, dan catat
              mana yang wajib di-rewatch nanti.
            </p>
          </div>
          <Link href="/discover" className={buttonVariants()}>
            <Compass aria-hidden="true" />
            <span>Cari Anime di Discover</span>
          </Link>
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
            placeholder="Cari judul, isi recap, opini, atau arc favorit..."
            aria-label="Cari di koleksi dan catatan"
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
            setSortBy(value as SortOption);
          }}
        >
          <SelectTrigger
            aria-label="Urutkan koleksi"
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
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Menampilkan <strong className="text-foreground">{filteredAndSortedEntries.length}</strong>{" "}
          dari <strong className="text-foreground">{entries.length}</strong> anime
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
                koleksimu lagi.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button variant="outline" size="sm" onClick={resetFilters}>
                <RotateCcw aria-hidden="true" />
                <span>Reset Filter</span>
              </Button>
              <Link
                href="/discover"
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                <Compass aria-hidden="true" />
                <span>Cari Anime Baru</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAndSortedEntries.map((entry, index) => (
            <AnimeCard key={entry.id} entry={entry} eager={index < 3} />
          ))}
        </div>
      )}
    </div>
  );
}
