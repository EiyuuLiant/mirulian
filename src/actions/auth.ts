"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sanitizeNextPath } from "@/lib/utils";
import {
  extractFieldErrors,
  loginSchema,
  registerSchema,
} from "@/lib/validations";

export type AuthActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function signIn(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: "Mohon periksa kembali email dan password kamu.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  let errorMessage: string | undefined;

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);

    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        errorMessage = "Email atau password salah.";
      } else if (error.message.includes("Email not confirmed")) {
        errorMessage =
          "Email belum diverifikasi. Silakan cek inbox email kamu.";
      } else {
        errorMessage = "Gagal masuk. Silakan coba beberapa saat lagi.";
      }
    }
  } catch {
    errorMessage = "Terjadi kesalahan koneksi. Silakan coba lagi.";
  }

  if (errorMessage) {
    return { error: errorMessage };
  }

  const safeNext = sanitizeNextPath(formData.get("next")?.toString(), "/");
  revalidatePath("/", "layout");
  redirect(safeNext);
}

export async function signUp(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const rawDisplayName = formData.get("display_name");
  const parsed = registerSchema.safeParse({
    username: formData.get("username"),
    display_name:
      typeof rawDisplayName === "string" && rawDisplayName.trim() !== ""
        ? rawDisplayName
        : undefined,
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: "Mohon periksa kembali data pendaftaran kamu.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  let errorMessage: string | undefined;
  let requiresEmailConfirmation = false;

  const safeNext = sanitizeNextPath(formData.get("next")?.toString(), "/");

  try {
    const headerList = await headers();
    const origin = headerList.get("origin");
    const supabase = await createClient();

    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          username: parsed.data.username,
          display_name: parsed.data.display_name || parsed.data.username,
        },
        ...(origin
          ? {
              emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
            }
          : {}),
      },
    });

    if (error) {
      if (
        error.message.includes("Database error saving new user") ||
        error.message.includes("duplicate key") ||
        error.message.includes("profiles_username_key")
      ) {
        errorMessage =
          "Username sudah digunakan. Silakan pilih username lain.";
      } else if (error.message.includes("User already registered")) {
        errorMessage = "Email sudah terdaftar. Silakan masuk.";
      } else {
        errorMessage = "Gagal mendaftar. Silakan coba beberapa saat lagi.";
      }
    } else if (data.user?.identities?.length === 0) {
      errorMessage = "Email sudah terdaftar. Silakan masuk.";
    } else if (!data.session) {
      requiresEmailConfirmation = true;
    }
  } catch {
    errorMessage = "Terjadi kesalahan koneksi. Silakan coba lagi.";
  }

  if (errorMessage) {
    return { error: errorMessage };
  }

  if (requiresEmailConfirmation) {
    return {
      success:
        "Akun berhasil dibuat! Silakan cek email kamu untuk verifikasi sebelum masuk.",
    };
  }

  revalidatePath("/", "layout");
  redirect(safeNext);
}

export async function signOut(): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Tetap lanjut redirect ke /discover agar state client bersih.
  }

  revalidatePath("/", "layout");
  redirect("/discover");
}
