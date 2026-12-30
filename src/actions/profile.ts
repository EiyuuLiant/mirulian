"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  extractFieldErrors,
  updateProfileSchema,
  type UpdateProfileInput,
} from "@/lib/validations";
import type { Profile } from "@/types/database";

export type UpdateProfileResult =
  | { ok: true; profile: Profile }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export async function updateProfile(
  input: UpdateProfileInput,
): Promise<UpdateProfileResult> {
  const parsed = updateProfileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data profil tidak valid.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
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

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({
      username: data.username,
      display_name: data.display_name?.trim() || data.username,
      bio: data.bio?.trim() || null,
      avatar_url: data.avatar_url?.trim() || null,
      is_public: data.is_public,
    })
    .eq("id", user.id)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        error:
          "Username sudah digunakan pengguna lain. Silakan pilih username lain.",
        fieldErrors: { username: ["Username sudah digunakan."] },
      };
    }

    return {
      ok: false,
      error: "Gagal memperbarui profil. Silakan coba lagi.",
    };
  }

  if (!updated) {
    return {
      ok: false,
      error: "Profil tidak ditemukan.",
    };
  }

  const { data: userEntries } = await supabase
    .from("user_entries")
    .select("mal_id")
    .eq("user_id", user.id);

  revalidatePath("/profile");
  revalidatePath("/");
  revalidatePath(`/u/${updated.username}`);
  if (currentProfile?.username && currentProfile.username !== updated.username) {
    revalidatePath(`/u/${currentProfile.username}`);
  }
  for (const row of userEntries ?? []) {
    revalidatePath(`/anime/${row.mal_id}`);
  }

  return {
    ok: true,
    profile: updated,
  };
}
