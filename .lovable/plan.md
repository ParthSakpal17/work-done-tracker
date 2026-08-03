# Project Assessment & Next Steps

## Current state

The repository is essentially a fresh TanStack Start template with no application logic yet.

- **Stack**: TanStack Start v1 + TanStack Router, React 19, TypeScript, Tailwind CSS v4, bun package manager.
- **Routes**: Only `src/routes/__root.tsx` and `src/routes/index.tsx` exist. `index.tsx` still renders the Lovable placeholder (`data-lovable-blank-page-placeholder="REMOVE_THIS"`).
- **Server**: `src/server.ts` and `src/start.ts` are present with basic error/CSRF middleware wiring.
- **Dependencies**: All shadcn/ui primitives and common libraries are installed (Radix, react-hook-form, zod, sonner, recharts, etc.), but no components are used yet.
- **No database / backend**: No Supabase/Lovable Cloud enabled, no server functions, no auth.
- **No tests**: No test scripts, no Playwright setup, no test framework.
- **CI**: No workflow in this repo yet. The uploaded `ci.yml` is from a different project (Prisma + SQLite + npm + Node 20) and does not match this stack.

## Recommended next steps

1. **Adapt the CI workflow** for the actual stack (bun, TanStack Start, no Prisma). Add jobs for install, lint, typecheck, and build. Add test scaffolding later once tests are written.
2. **Replace the placeholder index page** with a real landing page or app shell and add proper route-level head metadata.
3. **Decide on the first feature** to build. Since the project is blank, I suggest starting with a small, end-to-end feature to prove the stack: a **simple task tracker** with a home page, a server function, and a database table via Lovable Cloud.

## Proposed first feature direction

A minimal task tracker:

- Public landing page with a hero and CTA.
- `/tasks` route (protected or public depending on auth decision) listing tasks.
- `createServerFn` for adding tasks and toggling completion.
- Lovable Cloud PostgreSQL table `tasks` with RLS, GRANTs, and policies.
- Simple UI using existing shadcn/ui components (Card, Button, Input, Checkbox).

This gives a complete vertical slice (UI → server function → database) without over-engineering.

## Technical details for CI

- Use `oven-sh/setup-bun@v2` instead of `actions/setup-node`.
- Run `bun install` and cache `~/.bun/install/cache`.
- Run `bun run lint` and `bun run build` (TanStack Start build runs typecheck as part of Vite).
- Remove Prisma/SQLite/Playwright steps until tests are added.
- Add a `.github/workflows/ci.yml` file.

## Open questions

- Should the first feature include user authentication (Lovable Cloud auth), or keep it simple and public?
- Should the landing page be a marketing-style page or directly enter the app?
