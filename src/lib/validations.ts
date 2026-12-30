import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email("Format email tidak valid")),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username minimal 3 karakter")
    .max(24, "Username maksimal 24 karakter")
    .regex(
      /^[a-z0-9_]+$/,
      "Username hanya boleh berisi huruf kecil, angka, dan underscore",
    ),
  display_name: z
    .string()
    .trim()
    .max(50, "Nama tampilan maksimal 50 karakter")
    .optional(),
  email: z.string().trim().pipe(z.email("Format email tidak valid")),
  password: z
    .string()
    .min(6, "Password minimal 6 karakter")
    .max(72, "Password maksimal 72 karakter"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

export const watchStatusSchema = z.enum([
  "watching",
  "completed",
  "plan_to_watch",
  "on_hold",
  "dropped",
]);

export const quickAddAnimeSchema = z.object({
  mal_id: z.number().int().positive(),
  title: z.string().trim().min(1, "Judul anime wajib diisi"),
  title_english: z.string().trim().nullable().optional(),
  cover_url: z.url().nullable().optional(),
  total_episodes: z.number().int().nonnegative().nullable().optional(),
  release_year: z.number().int().min(1900).max(2100).nullable().optional(),
  genres: z.array(z.string().trim()).default([]),
  synopsis: z.string().nullable().optional(),
  format: z.string().trim().max(40).nullable().optional(),
  airing_status: z.string().trim().max(60).nullable().optional(),
  season: z.string().trim().max(40).nullable().optional(),
  mal_score: z.number().min(0).max(10).nullable().optional(),
  status: watchStatusSchema.optional().default("plan_to_watch"),
});

export type QuickAddAnimeInput = z.input<typeof quickAddAnimeSchema>;

export const rewatchStatusSchema = z.enum([
  "must_rewatch",
  "one_time",
  "skip",
]);

export const verdictSchema = z.enum([
  "masterpiece",
  "great",
  "good",
  "mid",
  "bad",
]);

export const updateMemoryCardSchema = z.object({
  entry_id: z.uuid("ID entry tidak valid"),
  mal_id: z.number().int().positive(),
  status: watchStatusSchema,
  rewatch_status: rewatchStatusSchema,
  verdict: verdictSchema.nullable(),
  score: z.number().int().min(1).max(10).nullable(),
  recap_text: z
    .string()
    .trim()
    .max(2000, "Quick recap maksimal 2000 karakter")
    .nullable(),
  opinion_text: z
    .string()
    .trim()
    .max(5000, "Opini maksimal 5000 karakter")
    .nullable(),
  favorite_arc: z
    .string()
    .trim()
    .max(300, "Arc favorit maksimal 300 karakter")
    .nullable(),
  is_spoiler_hidden: z.boolean(),
  is_private: z.boolean(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20, "Maksimal 20 tag"),
});

export type UpdateMemoryCardInput = z.infer<typeof updateMemoryCardSchema>;

export const incrementRewatchSchema = z.object({
  entry_id: z.uuid("ID entry tidak valid"),
  mal_id: z.number().int().positive(),
  note: z
    .string()
    .trim()
    .max(500, "Catatan maksimal 500 karakter")
    .nullable()
    .optional(),
});

export type IncrementRewatchInput = z.infer<typeof incrementRewatchSchema>;

export const deleteEntrySchema = z.object({
  entry_id: z.uuid("ID entry tidak valid"),
  mal_id: z.number().int().positive(),
});

export type DeleteEntryInput = z.infer<typeof deleteEntrySchema>;

export const updateProfileSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username minimal 3 karakter")
    .max(24, "Username maksimal 24 karakter")
    .regex(
      /^[a-z0-9_]+$/,
      "Username hanya boleh berisi huruf kecil, angka, dan underscore",
    ),
  display_name: z
    .string()
    .trim()
    .max(50, "Nama tampilan maksimal 50 karakter")
    .nullable(),
  bio: z
    .string()
    .trim()
    .max(300, "Bio maksimal 300 karakter")
    .nullable(),
  avatar_url: z
    .string()
    .trim()
    .max(500, "URL foto profil maksimal 500 karakter")
    .pipe(z.url("URL foto profil tidak valid"))
    .refine((val) => val.startsWith("https://"), {
      message: "URL foto profil wajib menggunakan https://",
    })
    .nullable(),
  is_public: z.boolean(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export function extractFieldErrors(
  issues: z.core.$ZodIssue[],
): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field !== "string") continue;

    if (!fieldErrors[field]) {
      fieldErrors[field] = [];
    }
    fieldErrors[field].push(issue.message);
  }

  return fieldErrors;
}
