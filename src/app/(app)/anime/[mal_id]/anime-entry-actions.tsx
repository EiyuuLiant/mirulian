"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteEntry, quickAddAnime } from "@/actions/entries";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Anime } from "@/types/database";

export function DeleteEntryButton({
  entryId,
  malId,
  animeTitle,
}: {
  entryId: string;
  malId: number;
  animeTitle: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isDeleting, startDeleting] = useTransition();

  function handleConfirmDelete() {
    startDeleting(async () => {
      const result = await deleteEntry({ entry_id: entryId, mal_id: malId });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success(`"${animeTitle}" dihapus dari koleksi.`);
      setOpen(false);
      router.push("/");
    });
  }

  return (
    <>
      <Button
        variant="destructive"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Trash2 aria-hidden="true" />
        <span>Hapus</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus dari Koleksi?</DialogTitle>
            <DialogDescription>
              Memory card dan semua riwayat rewatch untuk{" "}
              <strong className="text-foreground">{animeTitle}</strong> akan
              dihapus permanen dari koleksimu.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isDeleting}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 aria-hidden="true" />
              )}
              <span>Ya, Hapus</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AddUnlistedAnimeButton({ anime }: { anime: Anime }) {
  const router = useRouter();
  const [isAdding, startAdding] = useTransition();

  function handleAdd() {
    startAdding(async () => {
      const result = await quickAddAnime({
        mal_id: anime.mal_id,
        title: anime.title,
        title_english: anime.title_english,
        cover_url: anime.cover_url,
        total_episodes: anime.total_episodes,
        release_year: anime.release_year,
        genres: anime.genres,
        synopsis: anime.synopsis,
        format: anime.format,
        airing_status: anime.airing_status,
        season: anime.season,
        mal_score: anime.mal_score,
        status: "plan_to_watch",
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success(`"${anime.title}" ditambahkan ke koleksi!`);
      router.refresh();
    });
  }

  return (
    <Button onClick={handleAdd} disabled={isAdding}>
      {isAdding ? (
        <Loader2 className="animate-spin" aria-hidden="true" />
      ) : (
        <Plus aria-hidden="true" />
      )}
      <span>Tambah ke Koleksi</span>
    </Button>
  );
}
