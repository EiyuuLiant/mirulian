import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { LibraryFilters } from "@/components/library-filters";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import type { UserEntryWithAnime } from "@/types/database";

export const metadata: Metadata = {
  title: "Koleksi Anime — Mirulian",
  description: "Semua anime, memory card, dan catatan rewatch pribadimu.",
};

function LibraryPageSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Skeleton className="h-10 flex-1 rounded-lg" />
        <Skeleton className="h-10 w-full rounded-lg sm:w-56" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-7 w-20 rounded-full" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index} className="py-4">
            <CardContent className="space-y-3 px-4">
              <div className="flex gap-3.5">
                <Skeleton className="aspect-[2/3] w-24 shrink-0 rounded-lg sm:w-28" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-3 w-1/2" />
                  <div className="flex gap-1.5">
                    <Skeleton className="h-5 w-16 rounded-4xl" />
                    <Skeleton className="h-5 w-20 rounded-4xl" />
                  </div>
                </div>
              </div>
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-7 w-full rounded-lg" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

async function LibraryLoader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <LibraryFilters entries={[]} />;
  }

  const { data } = await supabase
    .from("user_entries")
    .select("*, animes(*)")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  const entries: UserEntryWithAnime[] = (data ?? []).filter(
    (row): row is UserEntryWithAnime =>
      row.animes !== null && !Array.isArray(row.animes),
  );

  return <LibraryFilters entries={entries} />;
}

export default function LibraryPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Koleksi Anime</h1>
          <p className="text-sm text-muted-foreground">
            Semua anime, memory card, dan catatan rewatch pribadimu.
          </p>
        </div>

        <Link
          href="/discover"
          className={cn(buttonVariants({ size: "sm" }))}
        >
          <Plus aria-hidden="true" />
          <span>Tambah Anime</span>
        </Link>
      </div>

      <Suspense fallback={<LibraryPageSkeleton />}>
        <LibraryLoader />
      </Suspense>
    </div>
  );
}
