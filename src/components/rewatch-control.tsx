"use client";

import { useState, useTransition } from "react";
import { CalendarDays, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { incrementRewatch } from "@/actions/entries";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDateId } from "@/lib/constants";
import type { RewatchLog } from "@/types/database";

interface RewatchControlProps {
  entryId: string;
  malId: number;
  initialCount: number;
  initialLastWatchedAt: string | null;
  initialLogs: RewatchLog[];
}

export function RewatchControl({
  entryId,
  malId,
  initialCount,
  initialLastWatchedAt,
  initialLogs,
}: RewatchControlProps) {
  const [count, setCount] = useState(initialCount);
  const [lastWatchedAt, setLastWatchedAt] = useState(initialLastWatchedAt);
  const [logs, setLogs] = useState<RewatchLog[]>(initialLogs);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [note, setNote] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleConfirmRewatch() {
    startTransition(async () => {
      const result = await incrementRewatch({
        entry_id: entryId,
        mal_id: malId,
        note: note.trim() || null,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      setCount(result.rewatch_count);
      setLastWatchedAt(result.last_watched_at);
      setLogs((prev) => [result.log, ...prev]);
      setNote("");
      setDialogOpen(false);
      toast.success("Rewatch +1 tercatat!");
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Rewatch Tracker</CardTitle>
          <CardDescription>
            Catat setiap kali kamu menonton ulang judul ini.
          </CardDescription>
        </div>

        <Button onClick={() => setDialogOpen(true)}>
          <RotateCcw aria-hidden="true" />
          <span>+1 Rewatch</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
            <p className="text-xs text-muted-foreground">Total Rewatch</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{count}x</p>
          </div>
          <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
            <p className="text-xs text-muted-foreground">Terakhir Ditonton</p>
            <p className="mt-1 text-sm font-semibold sm:text-base">
              {formatDateId(lastWatchedAt)}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-sm font-medium">Riwayat Rewatch</h3>
          {logs.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border/70 px-4 py-6 text-center text-sm text-muted-foreground">
              Belum ada riwayat rewatch tercatat.
            </p>
          ) : (
            <ul className="space-y-2">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-col gap-1 rounded-lg border border-border/60 bg-muted/20 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    <span>{formatDateId(log.watched_at)}</span>
                  </div>
                  {log.note && (
                    <p className="text-sm text-foreground">{log.note}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Catat +1 Rewatch</DialogTitle>
            <DialogDescription>
              Tambahkan catatan singkat opsional tentang sesi rewatch kali ini.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="rewatch-note">
              Catatan{" "}
              <span className="font-normal text-muted-foreground">
                (opsional)
              </span>
            </Label>
            <Textarea
              id="rewatch-note"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Contoh: Rewatch pas akhir pekan, masih merinding di episode 12..."
              maxLength={500}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleConfirmRewatch}
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw aria-hidden="true" />
              )}
              <span>Catat +1 Rewatch</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
