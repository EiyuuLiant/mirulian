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

---

# Implementation Roadmap & Checklist — Mirulian V2

## V2 Phase 1: Database Migration, RLS, Types & Validations
- [x] Apply additive Supabase migration (`is_private` on `user_entries`, metadata columns on `animes`, tightened RLS policies, partial indexes, and OAuth-ready `handle_new_user()` trigger).
- [x] Verify migration tables, policies, and security advisories on live Supabase project.
- [x] Sync `supabase/schema.sql` with all V2 schema additions, RLS policies, indexes, and trigger.
- [x] Update TypeScript types in `src/types/database.ts` (`Anime`, `UserEntry`, `PublicAuthorProfile`, `CommunityOpinionEntry`, `PublicEntryWithAnimeAndLogs`).
- [x] Add `sanitizeNextPath` helper in `src/lib/utils.ts` to guard against Open Redirects.
- [x] Extend Zod schemas in `src/lib/validations.ts` (`quickAddAnimeSchema`, `updateMemoryCardSchema`, `updateProfileSchema`).
- [x] Run `npx tsc --noEmit` and `npm run lint` with zero errors.

## V2 Phase 2: Guest Routing, Google OAuth, Contextual Redirect (`?next=`), & Adaptive Navbar
- [x] Update `src/lib/supabase/middleware.ts` with V2 route matrix (`/` -> `/discover` for Guest, public `/discover`, `/anime/[mal_id]`, `/u/[username]`, protected `/profile` with `?next=`).
- [x] Update `src/app/auth/callback/route.ts` and `src/actions/auth.ts` (`?next=` handling + `signOut` redirect to `/discover`).
- [x] Create `src/components/google-oauth-button.tsx` for 1-click Google OAuth login/signup.
- [x] Update `/login`, `/register`, and `(auth)/layout.tsx` (Google OAuth button, `<Suspense>` around `useSearchParams`, `?next=` preserved across links/forms, logo link to `/discover`).
- [x] Update `src/components/navbar.tsx` and `src/app/(app)/layout.tsx` for adaptive Guest vs Login navigation and mobile bottom padding.
- [x] Run `npx tsc --noEmit` and `npm run lint` with zero errors.

## V2 Phase 3: Rich Discover (`/discover` — 3 Curated Shelves + Mode "Jelajah Semua")
- [x] Add static catalog filter constants & display labels in `src/lib/constants.ts`.
- [x] Extend `src/lib/jikan.ts` normalizers (`format`, `airing_status`, `season`, `mal_score`), AniList fallback on `429`/timeout, and catalog/shelf fetch helpers.
- [x] Create `src/lib/anime-catalog.ts` (`server-only`) with Next.js `'use cache'` and conditional `cacheLife`.
- [x] Persist V2 metadata fields in `quickAddAnime` (`src/actions/entries.ts`).
- [x] Rebuild `/discover` (`page.tsx` & `discover-client.tsx`) supporting 3 curated shelves, URL-driven "Jelajah Semua" filter + pagination, 450ms debounced client search, clickable poster/title links, and guest add redirect.
- [x] Run `npx tsc --noEmit` and `npm run lint` with zero errors.

## V2 Phase 4: Public Profile (`/u/[username]`), `<UserAvatar>`, & Profile Settings (`/profile`)
- [x] Create `src/components/user-avatar.tsx` (`https://` check, `referrerPolicy="no-referrer"`, `onError` initial fallback).
- [x] Update `src/actions/profile.ts` to persist `avatar_url` and revalidate old/new `/u/[username]` and related `/anime/[mal_id]`.
- [x] Update `/profile` (`page.tsx` & `profile-form.tsx`) with `<UserAvatar>`, `avatar_url` input with live preview, and active public profile toggle + copy link & preview actions (remove "Coming in V2").
- [x] Build `/u/[username]` (`page.tsx` & `public-profile-client.tsx`) with case-insensitive lookup, owner preview banner, unified private/not-found state, 3 public stats, filterable collection, and Full Read Memory Card Dialog with spoiler protection & rewatch logs.
- [x] Run `npx tsc --noEmit` and `npm run lint` with zero errors.

## V2 Phase 5: Community Stats, Public Opinions (`/anime/[mal_id]`), Per-Anime Privacy (`is_private`), & Final Verification
- [x] Add `is_private` ("Sembunyikan dari Publik") switch to `src/components/memory-card-form.tsx`, persist & revalidate `/u/[username]` in `src/actions/entries.ts`, and show subtle `"Privat"` badge on own `AnimeCard` when hidden.
- [x] Update `/anime/[mal_id]` (`page.tsx`) with Rule #2 guest-safe cache lookup, `preload` poster image, enriched metadata + secondary MAL score, Mirulian Community Stats summary card, and guest CTA card.
- [x] Create `src/app/(app)/anime/[mal_id]/community-opinions.tsx` for read-only public opinions with author links, `"Catatanmu"` badge, Mood Tags, favorite arc, and per-card spoiler blur/reveal.
- [x] Run final verification: `npx tsc --noEmit`, `npm run lint`, `npm run build`, and Supabase security advisories check.
