"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  Eye,
  EyeOff,
  Film,
  Lock,
  RotateCcw,
  Star,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  REWATCH_STATUS_LABELS,
  VERDICT_LABELS,
  WATCH_STATUS_LABELS,
} from "@/lib/constants";
import { isOptimizedPosterUrl } from "@/lib/jikan";
import { cn } from "@/lib/utils";
import type { UserEntryWithAnime } from "@/types/database";

export function AnimeCard({
  entry,
  eager = false,
}: {
  entry: UserEntryWithAnime;
  eager?: boolean;
}) {
  const [isRevealed, setIsRevealed] = useState(false);
  const anime = entry.animes;
  const href = `/anime/${anime.mal_id}`;
  const hasRecap = Boolean(entry.recap_text?.trim());
  const isBlurred = entry.is_spoiler_hidden && !isRevealed && hasRecap;

  const metaParts = [
    anime.release_year ? String(anime.release_year) : null,
    anime.total_episodes ? `${anime.total_episodes} ep` : "? ep",
  ].filter(Boolean);

  const visibleTags = entry.tags.slice(0, 3);
  const extraTagCount = entry.tags.length - visibleTags.length;

  return (
    <Card className="flex h-full flex-col justify-between gap-0 py-4">
      <div className="flex gap-3.5 px-4">
        <Link
          href={href}
          className="relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-28"
          aria-label={`Buka detail ${anime.title}`}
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
              href={href}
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
            {entry.is_private && (
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <Lock className="size-3" aria-hidden="true" />
                <span>Privat</span>
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
            <RotateCcw className="size-3 shrink-0" aria-hidden="true" />
            <span>Rewatch {entry.rewatch_count}x</span>
            {entry.verdict && (
              <span>• {VERDICT_LABELS[entry.verdict]}</span>
            )}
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

        <Link
          href={href}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "w-full",
          )}
        >
          <BookOpen aria-hidden="true" />
          <span>Buka Memory Card</span>
        </Link>
      </div>
    </Card>
  );
}
