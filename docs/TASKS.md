# Implementation Roadmap & Checklist — Mirulian MVP

## Phase 1: Project Setup & Supabase Auth
- [x] Initialize Next.js (App Router, TypeScript, Tailwind CSS) & `shadcn/ui` (dark theme default).
- [x] Install `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `lucide-react`, `sonner`.
- [x] Setup `src/lib/supabase/client.ts`, `server.ts`, `middleware.ts`, and root `src/middleware.ts`.
- [x] Create TypeScript types in `src/types/database.ts` matching `supabase/schema.sql`.
- [x] Build `/login` and `/register` pages + Server Actions (`src/actions/auth.ts`).
- [x] Build responsive authenticated layout (`src/app/(app)/layout.tsx`) with Navbar (Desktop top bar, Mobile bottom bar) and Sign Out button.

## Phase 2: Jikan API Integration & Discover Page
- [x] Create typed Jikan API v4 helper in `src/lib/jikan.ts` (search & getById with 429 error handling).
- [x] Build Server Action `quickAddAnime` in `src/actions/entries.ts` (upsert `animes` cache -> insert `user_entries`).
- [x] Build `/discover` page with 450ms debounced search bar, skeleton loading, and results grid.
- [x] Cross-check search results against user's existing `user_entries` to display "Already in Library" status badge & link to `/anime/[mal_id]`.

## Phase 3: Anime Detail & Memory Card (`/anime/[mal_id]`)
- [x] Build Server Component page `/anime/[mal_id]` reading from Supabase (`user_entries` + `animes`), with Jikan fallback if uncached.
- [x] Build `MemoryCardForm` component: Watch Status, Rewatchability, Verdict, Score (1–10), Quick Recap, Opinion, Favorite Arc/Ep, Spoiler Toggle, and Preset + Custom Mood Tags.
- [x] Implement Spoiler Blur/Reveal behavior when `is_spoiler_hidden` is enabled.
- [x] Build `RewatchControl` component: `+1 Rewatch` button (optional short note modal/popover), auto-updating `rewatch_count`, `last_watched_at`, and displaying `rewatch_logs` list.
- [x] Add Delete Entry action with confirmation dialog.

## Phase 4: Library Dashboard (`/`)
- [x] Fetch all user's `user_entries` joined with `animes`.
- [x] Build `LibraryFilters` component:
  - Local instant search matching `animes.title`, `recap_text`, `opinion_text`, and `favorite_arc`.
  - Filter tabs/pills for `status`, `rewatch_status`, and `tags`.
  - Sort dropdown (`updated_at`, `rewatch_count`, `last_watched_at`, `score`).
- [x] Build responsive `AnimeCard` displaying poster, title, status badge, rewatchability badge, rewatch count, and snippet of `recap_text` (blurred if spoiler hidden).
- [x] Add empty states with CTA button pointing to `/discover`.

## Phase 5: Profile & Final Polish
- [x] Build `/profile` page showing summary stats (Completed count, Total Rewatches, Must Rewatch count).
- [x] Add edit profile form (`username`, `display_name`, `bio`, `is_public` toggle with "Coming in V2" note).
- [x] Verify mobile responsiveness on all 4 main routes.
- [x] Run `npx tsc --noEmit` and `npm run lint` and resolve all warnings/errors.
