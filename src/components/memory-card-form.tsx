"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Loader2, Lock, Plus, Save, ShieldAlert, X } from "lucide-react";
import { toast } from "sonner";
import { updateMemoryCard } from "@/actions/entries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  PRESET_MOOD_TAGS,
  REWATCH_STATUS_LABELS,
  REWATCH_STATUS_OPTIONS,
  VERDICT_LABELS,
  VERDICT_OPTIONS,
  WATCH_STATUS_LABELS,
  WATCH_STATUS_OPTIONS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import type {
  RewatchStatus,
  UserEntry,
  Verdict,
  WatchStatus,
} from "@/types/database";

const SCORE_OPTIONS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1] as const;
const PRESET_TAG_SET = new Set<string>(PRESET_MOOD_TAGS);

export function MemoryCardForm({ entry }: { entry: UserEntry }) {
  const [status, setStatus] = useState<WatchStatus>(entry.status);
  const [rewatchStatus, setRewatchStatus] = useState<RewatchStatus>(
    entry.rewatch_status,
  );
  const [verdict, setVerdict] = useState<Verdict | "none">(
    entry.verdict ?? "none",
  );
  const [score, setScore] = useState<string>(
    entry.score !== null ? String(entry.score) : "none",
  );
  const [recapText, setRecapText] = useState(entry.recap_text ?? "");
  const [opinionText, setOpinionText] = useState(entry.opinion_text ?? "");
  const [favoriteArc, setFavoriteArc] = useState(entry.favorite_arc ?? "");
  const [isSpoilerHidden, setIsSpoilerHidden] = useState(
    entry.is_spoiler_hidden,
  );
  const [isPrivate, setIsPrivate] = useState(entry.is_private);
  const [isSpoilerRevealed, setIsSpoilerRevealed] = useState(
    !entry.is_spoiler_hidden || (!entry.recap_text && !entry.opinion_text),
  );
  const [tags, setTags] = useState<string[]>(entry.tags ?? []);
  const [customTagInput, setCustomTagInput] = useState("");
  const [isSaving, startSaving] = useTransition();

  const hasSpoilerContent = Boolean(recapText.trim() || opinionText.trim());
  const isBlurred = isSpoilerHidden && !isSpoilerRevealed && hasSpoilerContent;
  const customTags = tags.filter((tag) => !PRESET_TAG_SET.has(tag));

  function toggleTag(tag: string) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }

  function handleAddCustomTag() {
    const trimmed = customTagInput.trim();
    if (!trimmed) return;

    if (trimmed.length > 40) {
      toast.error("Nama tag maksimal 40 karakter.");
      return;
    }

    if (tags.includes(trimmed)) {
      toast.info(`Tag "${trimmed}" sudah ada.`);
      setCustomTagInput("");
      return;
    }

    if (tags.length >= 20) {
      toast.error("Maksimal 20 tag per anime.");
      return;
    }

    setTags((prev) => [...prev, trimmed]);
    setCustomTagInput("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startSaving(async () => {
      const parsedScore = score === "none" ? null : Number(score);
      const result = await updateMemoryCard({
        entry_id: entry.id,
        mal_id: entry.mal_id,
        status,
        rewatch_status: rewatchStatus,
        verdict: verdict === "none" ? null : verdict,
        score: parsedScore,
        recap_text: recapText.trim() || null,
        opinion_text: opinionText.trim() || null,
        favorite_arc: favoriteArc.trim() || null,
        is_spoiler_hidden: isSpoilerHidden,
        is_private: isPrivate,
        tags,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success("Memory Card berhasil disimpan!");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Memory Card &amp; Tracking</CardTitle>
        <CardDescription>
          Catat status tontonan, ringkasan alur, opini jujur, dan alasan buat
          rewatch.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="watch-status">Status Tontonan</Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  if (!value) return;
                  setStatus(value as WatchStatus);
                }}
              >
                <SelectTrigger id="watch-status" className="w-full">
                  <span>{WATCH_STATUS_LABELS[status]}</span>
                </SelectTrigger>
                <SelectContent>
                  {WATCH_STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rewatch-status">Rewatchability</Label>
              <Select
                value={rewatchStatus}
                onValueChange={(value) => {
                  if (!value) return;
                  setRewatchStatus(value as RewatchStatus);
                }}
              >
                <SelectTrigger id="rewatch-status" className="w-full">
                  <span>{REWATCH_STATUS_LABELS[rewatchStatus]}</span>
                </SelectTrigger>
                <SelectContent>
                  {REWATCH_STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="verdict">Verdict</Label>
              <Select
                value={verdict}
                onValueChange={(value) => {
                  if (!value) return;
                  setVerdict(value as Verdict | "none");
                }}
              >
                <SelectTrigger id="verdict" className="w-full">
                  <span>
                    {verdict === "none"
                      ? "Belum dinilai"
                      : VERDICT_LABELS[verdict]}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Belum dinilai</SelectItem>
                  {VERDICT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="score">Skor (1–10)</Label>
              <Select
                value={score}
                onValueChange={(value) => {
                  if (!value) return;
                  setScore(value);
                }}
              >
                <SelectTrigger id="score" className="w-full">
                  <span>
                    {score === "none" ? "Tanpa skor" : `⭐ ${score} / 10`}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Tanpa skor</SelectItem>
                  {SCORE_OPTIONS.map((value) => (
                    <SelectItem key={value} value={String(value)}>
                      ⭐ {value} / 10
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Label htmlFor="spoiler-toggle" className="cursor-pointer">
                  Sembunyikan Spoiler (Blur Recap &amp; Opini)
                </Label>
              </div>
              <div className="flex items-center gap-3">
                {isSpoilerHidden && isSpoilerRevealed && hasSpoilerContent && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setIsSpoilerRevealed(false)}
                  >
                    <EyeOff aria-hidden="true" />
                    <span>Sembunyikan</span>
                  </Button>
                )}
                <Switch
                  id="spoiler-toggle"
                  checked={isSpoilerHidden}
                  onCheckedChange={(checked) => {
                    setIsSpoilerHidden(checked);
                    setIsSpoilerRevealed(!checked);
                  }}
                />
              </div>
            </div>

            <div className="relative rounded-xl">
              <div
                className={cn(
                  "space-y-4 transition-all duration-200",
                  isBlurred &&
                    "pointer-events-none select-none opacity-60 blur-md",
                )}
              >
                <div className="space-y-2">
                  <Label htmlFor="recap-text">Quick Recap (Alur Singkat)</Label>
                  <Textarea
                    id="recap-text"
                    rows={3}
                    value={recapText}
                    onChange={(event) => setRecapText(event.target.value)}
                    placeholder="2–4 baris ringkasan alur versi kamu sendiri biar nggak lupa..."
                    maxLength={2000}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="opinion-text">Kesan &amp; Opini Pribadi</Label>
                  <Textarea
                    id="opinion-text"
                    rows={5}
                    value={opinionText}
                    onChange={(event) => setOpinionText(event.target.value)}
                    placeholder="Apa kelebihan, kekurangan, atau perasaanmu setelah selesai nonton?"
                    maxLength={5000}
                  />
                </div>
              </div>

              {isBlurred && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-background/40 p-4 text-center">
                  <p className="text-sm font-medium">
                    Catatan dilindungi spoiler
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsSpoilerRevealed(true)}
                  >
                    <Eye aria-hidden="true" />
                    <span>Tampilkan Spoiler</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="favorite-arc">Arc / Episode Favorit</Label>
            <Input
              id="favorite-arc"
              type="text"
              value={favoriteArc}
              onChange={(event) => setFavoriteArc(event.target.value)}
              placeholder="Contoh: Langsung lompat ke Ep 12 - Arc Shibuya"
              maxLength={300}
            />
          </div>

          <Separator />

          <div className="space-y-3">
            <p className="text-sm font-medium leading-none">
              Mood / Vibe Tags
            </p>
            <div className="flex flex-wrap gap-2">
              {PRESET_MOOD_TAGS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            {customTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {customTags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1 pr-1">
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => toggleTag(tag)}
                      aria-label={`Hapus tag ${tag}`}
                      className="rounded-full p-0.5 transition-colors hover:bg-foreground/15"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <Input
                type="text"
                value={customTagInput}
                onChange={(event) => setCustomTagInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleAddCustomTag();
                  }
                }}
                placeholder="Tambah tag kustom (tekan Enter)..."
                aria-label="Tag kustom"
                maxLength={40}
                className="max-w-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddCustomTag}
              >
                <Plus aria-hidden="true" />
                <span>Tambah Tag</span>
              </Button>
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Lock
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Label htmlFor="privacy-toggle" className="cursor-pointer">
                  Sembunyikan dari Publik
                </Label>
              </div>
              <p className="text-xs text-muted-foreground">
                Catatan dan status anime ini hanya bisa dilihat olehmu, meskipun
                Profil Publik aktif.
              </p>
            </div>
            <Switch
              id="privacy-toggle"
              checked={isPrivate}
              onCheckedChange={setIsPrivate}
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Save aria-hidden="true" />
              )}
              <span>Simpan Memory Card</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
