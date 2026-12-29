# AGENTS.md — AI Coding Agent Rules

## Role & Context
You are building **Mirulian**, a personal-first, public-ready Anime Watchlist, Memory Card, and Rewatch Tracker web application.
Before writing any code, always read:
1. `docs/PRD.md`
2. `docs/ARCHITECTURE.md`
3. `docs/TASKS.md`
4. `supabase/schema.sql`

## Tech Stack (Strict)
- **Framework:** Next.js (App Router, TypeScript strict mode)
- **Styling:** Tailwind CSS + `shadcn/ui` + `lucide-react`
- **Database & Auth:** Supabase (`@supabase/supabase-js` & `@supabase/ssr`)
- **Validation:** `zod`
- **External API:** Jikan API v4 (`https://api.jikan.moe/v4`) — no API key required

## Core Engineering Rules
1. **No Over-Engineering:** Do NOT add Redux, Prisma, Docker, or a separate backend server. Use Next.js Server Components, Server Actions, and Supabase client directly.
2. **Jikan API Rate Limit Protection:**
   - Always debounce search inputs by `450ms`.
   - Handle HTTP `429 Too Many Requests` gracefully with a user-friendly retry message.
   - NEVER call Jikan API on `/` (Library) or `/anime/[mal_id]` if the anime metadata already exists in the Supabase `animes` table. Always read from Supabase cache first.
3. **Security & Auth:**
   - Never expose `SUPABASE_SERVICE_ROLE_KEY` in client components.
   - Rely on Supabase RLS policies defined in `supabase/schema.sql`.
   - Validate all Server Action inputs with `zod`.
4. **UI/UX Standards:**
   - Mobile-first responsive design, dark mode by default.
   - Spoiler protection: `recap_text` and `opinion_text` must respect the `is_spoiler_hidden` toggle (blur/collapse when hidden).
   - Fast feedback: use optimistic updates or clean loading skeletons (`shadcn/ui` Skeleton) and toast notifications (`sonner`).

## Execution Workflow
- Work strictly one Phase at a time following `docs/TASKS.md`.
- After finishing each Phase, run `npm run lint` and `npx tsc --noEmit` to ensure zero TypeScript or lint errors.
- Mark completed items with `[x]` in `docs/TASKS.md` before moving to the next phase.
- Do NOT implement V2 features unless explicitly instructed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
