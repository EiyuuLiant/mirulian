"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  MessageSquareText,
  RotateCcw,
  Star,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { UserAvatar } from "@/components/user-avatar";
import {
  formatDateId,
  REWATCH_STATUS_LABELS,
  VERDICT_LABELS,
  WATCH_STATUS_LABELS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CommunityOpinionEntry } from "@/types/database";

function OpinionCard({
  item,
  isOwn,
}: {
  item: CommunityOpinionEntry;
  isOwn: boolean;
}) {
  const [isRevealed, setIsRevealed] = useState(!item.is_spoiler_hidden);
  const author = item.profiles;
  const displayName = author.display_name?.trim() || author.username;
  const hasSpoilerText = Boolean(
    item.opinion_text?.trim() || item.recap_text?.trim(),
  );
  const isBlurred = item.is_spoiler_hidden && !isRevealed && hasSpoilerText;

  return (
    <Card className="py-4">
      <CardContent className="space-y-4 px-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Link
            href={`/u/${author.username}`}
            className="group flex min-w-0 items-center gap-3"
          >
            <UserAvatar
              avatarUrl={author.avatar_url}
              displayName={displayName}
              username={author.username}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-semibold transition-colors group-hover:text-primary">
                  {displayName}
                </span>
                {isOwn && (
                  <Badge variant="secondary" className="text-[10px]">
                    Catatanmu
                  </Badge>
                )}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                @{author.username} • {formatDateId(item.updated_at)}
              </p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-1.5">
            {item.score !== null && (
              <Badge variant="outline" className="gap-1 font-semibold">
                <Star
                  className="size-3 fill-amber-400 text-amber-400"
                  aria-hidden="true"
                />
                <span>{item.score}/10</span>
              </Badge>
            )}
            {item.verdict && (
              <Badge variant="secondary">{VERDICT_LABELS[item.verdict]}</Badge>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline">{WATCH_STATUS_LABELS[item.status]}</Badge>
          <Badge
            variant={
              item.rewatch_status === "must_rewatch" ? "default" : "outline"
            }
          >
            {REWATCH_STATUS_LABELS[item.rewatch_status]}
          </Badge>
          {item.rewatch_count > 0 && (
            <Badge variant="outline" className="gap-1 text-muted-foreground">
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Rewatch {item.rewatch_count}x</span>
            </Badge>
          )}
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </div>

        {item.favorite_arc?.trim() && (
          <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
            <p className="text-[11px] font-medium text-muted-foreground">
              Arc / Episode Favorit
            </p>
            <p className="mt-0.5 text-sm text-foreground">
              {item.favorite_arc}
            </p>
          </div>
        )}

        {hasSpoilerText && (
          <div className="space-y-2.5">
            {item.is_spoiler_hidden && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {isRevealed
                    ? "Catatan spoiler sedang dibuka."
                    : "Mengandung potensi spoiler"}
                </span>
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
              {item.opinion_text?.trim() && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Kesan &amp; Opini
                  </p>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                    {item.opinion_text}
                  </p>
                </div>
              )}

              {item.recap_text?.trim() && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Quick Recap
                  </p>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {item.recap_text}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function CommunityOpinions({
  opinions,
  currentUserId,
}: {
  opinions: CommunityOpinionEntry[];
  currentUserId: string | null;
}) {
  return (
    <section aria-labelledby="community-opinions-heading" className="space-y-4">
      <div>
        <h2
          id="community-opinions-heading"
          className="text-xl font-bold tracking-tight"
        >
          Opini Komunitas
        </h2>
        <p className="text-sm text-muted-foreground">
          Perspektif jujur dari pengguna dengan Profil Publik aktif.
        </p>
      </div>

      {opinions.length === 0 ? (
        <Card>
          <CardHeader className="items-center text-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <MessageSquareText className="size-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-base">
              Belum Ada Opini Komunitas
            </CardTitle>
            <CardDescription className="max-w-md">
              Belum ada Memory Card publik berisi catatan, verdict, atau skor
              untuk judul ini. Jadilah yang pertama berbagi kesanmu!
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="space-y-3">
          {opinions.map((item) => (
            <OpinionCard
              key={item.id}
              item={item}
              isOwn={currentUserId === item.user_id}
            />
          ))}
        </div>
      )}
    </section>
  );
}
