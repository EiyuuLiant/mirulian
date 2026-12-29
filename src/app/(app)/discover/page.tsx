import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/server";
import {
  DiscoverClient,
  DiscoverResultsSkeleton,
} from "./discover-client";

export const metadata: Metadata = {
  title: "Discover Anime — Mirulian",
  description: "Cari anime dari Jikan API dan simpan ke koleksimu.",
};

function DiscoverPageSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-full rounded-lg" />
      <DiscoverResultsSkeleton />
    </div>
  );
}

async function DiscoverLoader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: entries } = user
    ? await supabase
        .from("user_entries")
        .select("mal_id, status, rewatch_count")
        .eq("user_id", user.id)
    : { data: [] };

  return <DiscoverClient initialEntries={entries ?? []} />;
}

export default function DiscoverPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Discover Anime</h1>
        <p className="text-sm text-muted-foreground">
          Cari judul anime via Jikan API dan tambahkan langsung ke koleksimu.
        </p>
      </div>

      <Suspense fallback={<DiscoverPageSkeleton />}>
        <DiscoverLoader />
      </Suspense>
    </div>
  );
}
