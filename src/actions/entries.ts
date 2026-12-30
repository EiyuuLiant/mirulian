"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  deleteEntrySchema,
  incrementRewatchSchema,
  quickAddAnimeSchema,
  updateMemoryCardSchema,
  type DeleteEntryInput,
  type IncrementRewatchInput,
  type QuickAddAnimeInput,
  type UpdateMemoryCardInput,
} from "@/lib/validations";
import type { RewatchLog, UserEntry, WatchStatus } from "@/types/database";

async function revalidateEntryPaths(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  malId: number,
) {
  revalidatePath("/");
  revalidatePath("/discover");
  revalidatePath(`/anime/${malId}`);

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", userId)
    .maybeSingle();

  if (profile?.username) {
    revalidatePath(`/u/${profile.username}`);
  }
}

export type LibraryEntrySummary = {
  mal_id: number;
  status: WatchStatus;
  rewatch_count: number;
};

export type QuickAddResult =
  | { ok: true; alreadyExists?: boolean; entry: LibraryEntrySummary }
  | { ok: false; error: string };

export async function quickAddAnime(
  input: QuickAddAnimeInput,
): Promise<QuickAddResult> {
  const parsed = quickAddAnimeSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data anime tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "Sesi berakhir. Silakan masuk kembali.",
    };
  }

  const {
    mal_id,
    title,
    title_english,
    cover_url,
    total_episodes,
    release_year,
    genres,
    synopsis,
    format,
    airing_status,
    season,
    mal_score,
    status,
  } = parsed.data;

  const { error: cacheError } = await supabase.from("animes").upsert(
    {
      mal_id,
      media_type: "anime",
      title,
      title_english: title_english ?? null,
      cover_url: cover_url ?? null,
      total_episodes: total_episodes ?? null,
      release_year: release_year ?? null,
      genres,
      synopsis: synopsis ?? null,
      format: format ?? null,
      airing_status: airing_status ?? null,
      season: season ?? null,
      mal_score: mal_score ?? null,
      cached_at: new Date().toISOString(),
    },
    { onConflict: "mal_id" },
  );

  if (cacheError) {
    return {
      ok: false,
      error: "Gagal menyimpan metadata anime. Silakan coba lagi.",
    };
  }

  const { data: inserted, error: entryError } = await supabase
    .from("user_entries")
    .insert({
      user_id: user.id,
      mal_id,
      status,
    })
    .select("mal_id, status, rewatch_count")
    .single();

  if (entryError) {
    if (entryError.code === "23505") {
      const { data: existing } = await supabase
        .from("user_entries")
        .select("mal_id, status, rewatch_count")
        .eq("user_id", user.id)
        .eq("mal_id", mal_id)
        .maybeSingle();

      if (existing) {
        await revalidateEntryPaths(supabase, user.id, mal_id);
        return {
          ok: true,
          alreadyExists: true,
          entry: existing,
        };
      }
    }

    return {
      ok: false,
      error: "Gagal menambahkan anime ke koleksi. Silakan coba lagi.",
    };
  }

  await revalidateEntryPaths(supabase, user.id, mal_id);

  return {
    ok: true,
    entry: inserted,
  };
}

export type UpdateMemoryCardResult =
  | { ok: true; entry: UserEntry }
  | { ok: false; error: string };

export async function updateMemoryCard(
  input: UpdateMemoryCardInput,
): Promise<UpdateMemoryCardResult> {
  const parsed = updateMemoryCardSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data memory card tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "Sesi berakhir. Silakan masuk kembali.",
    };
  }

  const data = parsed.data;
  const uniqueTags = Array.from(new Set(data.tags.map((tag) => tag.trim()))).filter(
    Boolean,
  );

  const { data: updated, error } = await supabase
    .from("user_entries")
    .update({
      status: data.status,
      rewatch_status: data.rewatch_status,
      verdict: data.verdict,
      score: data.score,
      recap_text: data.recap_text?.trim() || null,
      opinion_text: data.opinion_text?.trim() || null,
      favorite_arc: data.favorite_arc?.trim() || null,
      is_spoiler_hidden: data.is_spoiler_hidden,
      is_private: data.is_private,
      tags: uniqueTags,
    })
    .eq("id", data.entry_id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !updated) {
    return {
      ok: false,
      error: "Gagal menyimpan Memory Card. Silakan coba lagi.",
    };
  }

  await revalidateEntryPaths(supabase, user.id, data.mal_id);

  return {
    ok: true,
    entry: updated,
  };
}

export type IncrementRewatchResult =
  | {
      ok: true;
      rewatch_count: number;
      last_watched_at: string;
      log: RewatchLog;
    }
  | { ok: false; error: string };

export async function incrementRewatch(
  input: IncrementRewatchInput,
): Promise<IncrementRewatchResult> {
  const parsed = incrementRewatchSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data rewatch tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "Sesi berakhir. Silakan masuk kembali.",
    };
  }

  const data = parsed.data;

  const { data: current, error: fetchError } = await supabase
    .from("user_entries")
    .select("rewatch_count")
    .eq("id", data.entry_id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !current) {
    return {
      ok: false,
      error: "Entry anime tidak ditemukan.",
    };
  }

  const nextCount = current.rewatch_count + 1;
  const watchedAt = new Date().toISOString();

  const { error: updateError } = await supabase
    .from("user_entries")
    .update({
      rewatch_count: nextCount,
      last_watched_at: watchedAt,
    })
    .eq("id", data.entry_id)
    .eq("user_id", user.id);

  if (updateError) {
    return {
      ok: false,
      error: "Gagal memperbarui jumlah rewatch. Silakan coba lagi.",
    };
  }

  const { data: log, error: logError } = await supabase
    .from("rewatch_logs")
    .insert({
      entry_id: data.entry_id,
      user_id: user.id,
      watched_at: watchedAt,
      note: data.note?.trim() || null,
    })
    .select("*")
    .single();

  if (logError || !log) {
    return {
      ok: false,
      error: "Rewatch bertambah, tapi gagal menyimpan catatan riwayat.",
    };
  }

  await revalidateEntryPaths(supabase, user.id, data.mal_id);

  return {
    ok: true,
    rewatch_count: nextCount,
    last_watched_at: watchedAt,
    log,
  };
}

export type DeleteEntryResult = { ok: true } | { ok: false; error: string };

export async function deleteEntry(
  input: DeleteEntryInput,
): Promise<DeleteEntryResult> {
  const parsed = deleteEntrySchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data entry tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "Sesi berakhir. Silakan masuk kembali.",
    };
  }

  const data = parsed.data;

  const { error } = await supabase
    .from("user_entries")
    .delete()
    .eq("id", data.entry_id)
    .eq("user_id", user.id);

  if (error) {
    return {
      ok: false,
      error: "Gagal menghapus anime dari koleksi. Silakan coba lagi.",
    };
  }

  await revalidateEntryPaths(supabase, user.id, data.mal_id);

  return { ok: true };
}
