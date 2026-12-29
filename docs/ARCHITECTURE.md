   # Architecture & Technical Blueprint — Mirulian

## 1. Directory Structure
```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (app)/
│   │   ├── layout.tsx              # Authenticated navbar + mobile bottom nav
│   │   ├── page.tsx                # Library Dashboard (/)
│   │   ├── discover/page.tsx       # Jikan Search & Quick Add
│   │   ├── anime/[mal_id]/page.tsx # Detail & Memory Card
│   │   └── profile/page.tsx        # User Profile & Stats
│   ├── auth/callback/route.ts      # Supabase auth callback
│   ├── layout.tsx                  # Root layout (dark mode, Toaster)
│   └── globals.css
├── actions/
│   ├── auth.ts                     # signIn, signUp, signOut
│   ├── entries.ts                  # upsertEntry, updateMemoryCard, incrementRewatch, deleteEntry
│   └── profile.ts                  # updateProfile
├── components/
│   ├── ui/                         # shadcn/ui components
│   ├── anime-card.tsx              # Library & Discover card
│   ├── library-filters.tsx         # Search, status, rewatchability, tag filters
│   ├── memory-card-form.tsx        # Recap, opinion, spoiler toggle, tags
│   ├── rewatch-control.tsx         # +1 Rewatch button & log history
│   └── navbar.tsx                  # Responsive top/bottom navigation
├── lib/
│   ├── supabase/
│   │   ├── client.ts               # Browser client (@supabase/ssr)
│   │   ├── server.ts               # Server component/action client
│   │   └── middleware.ts           # Session refresh & route protection
│   ├── jikan.ts                    # Jikan API v4 typed fetch wrapper
│   └── validations.ts              # Zod schemas for all forms/actions
├── types/
│   └── database.ts                 # TypeScript types matching supabase/schema.sql
└── middleware.ts                   # Protects /(app) routes, redirects unauth to /login
```

## 2. Data Flow & Caching Strategy (Jikan API -> Supabase)
1. **Searching (`/discover`):**
   - Client component debounces input (`450ms`) and fetches `GET https://api.jikan.moe/v4/anime?q=...&limit=12&sfw=true`.
   - Simultaneously, the page loads a lightweight Set/Map of `{ mal_id, status, rewatch_count }` from the user's existing `user_entries` in Supabase to show the "Already in Library" badge instantly.
2. **Adding to Library (`Quick Add`):**
   - Server Action receives selected Jikan anime payload.
   - Step 1: `UPSERT` into `public.animes` (`onConflict: 'mal_id'`).
   - Step 2: `INSERT` into `public.user_entries` with default status (e.g., `plan_to_watch` or user's chosen status).
   - Step 3: `revalidatePath('/')` and `revalidatePath('/discover')`.
3. **Viewing Detail (`/anime/[mal_id]`):**
   - Server Component queries `user_entries` joined with `animes` for the current `user_id` and `mal_id`.
   - Fallback: If `animes` row doesn't exist yet (e.g., direct URL visit), fetch once from Jikan `/v4/anime/{mal_id}`, cache into `animes`, then render.

## 3. Environment Variables (`.env.local`)
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## 4. Key Dependencies to Install
- `@supabase/supabase-js` `@supabase/ssr`
- `zod`
- `lucide-react`
- `sonner` (for toast feedback)
- `shadcn/ui` components: `button`, `input`, `textarea`, `card`, `badge`, `select`, `switch`, `dialog`, `tabs`, `skeleton`, `label`, `separator`
