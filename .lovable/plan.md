# ResumeRank AI — Architecture & Build Plan

An AI resume-vs-job-description scoring SaaS: upload a resume, paste a job description, get an ATS score with keyword/skills/experience/education breakdowns and improvement suggestions. Free tier with limited analyses, Pro tier via subscription.

## Stack decisions (and two substitutions)

| Requested | What we build with | Why |
| --- | --- | --- |
| Lovable frontend | TanStack Start v1, React 19, Tailwind v4, shadcn/ui | The project's fixed stack |
| Supabase backend/DB/Auth/Storage | Lovable Cloud (managed Postgres, Auth, Storage) | Same capabilities, zero external setup |
| Supabase Edge Functions | `createServerFn` + server routes | TanStack Start already has a server runtime |
| OpenAI integration | Lovable AI Gateway (`google/gemini-3.6-flash`) | No user API key needed, billed via workspace credits. Can switch to an OpenAI model on request |
| Stripe payments | Lovable's built-in Stripe payments | No Stripe account or key required |

PDF/DOCX text extraction runs in a Cloudflare Worker, so we use Worker-safe pure-JS parsers (`unpdf` for PDF, `mammoth` for DOCX) — not `pdf-parse` or native binaries.

## Architecture

```text
Browser (TanStack Router + Query + shadcn/ui + next-themes-style theme toggle)
   |  useServerFn / useSuspenseQuery
   v
Server functions (src/lib/*.functions.ts)  --  requireSupabaseAuth middleware
   |                    |                        |
   v                    v                        v
Lovable Cloud       AI Gateway              Stripe (checkout + webhook)
Postgres + RLS      Gemini analysis         subscription state
Auth + Storage
   ^
   |  /api/public/webhooks/stripe  (signature-verified server route)
```

Layering: **routes** render only; **`*.functions.ts`** are thin RPC wrappers; **`*.server.ts`** hold business logic (AI prompts, scoring, extraction, PDF report generation); **`*.schemas.ts`** hold zod contracts shared by client forms and server validators.

## Routes

| URL | Purpose | Access |
| --- | --- | --- |
| `/` | Marketing landing: hero, how it works, pricing, CTA | Public |
| `/auth` | Email + Google sign-in/up, forgot password | Public |
| `/reset-password` | Set new password from recovery link | Public |
| `/pricing` | Plan comparison, checkout buttons | Public |
| `/dashboard` | Stats, ATS score cards, recent analyses | Protected |
| `/resumes` | Upload + list + delete resumes | Protected |
| `/jobs` | Job description CRUD | Protected |
| `/analyze` | Pick resume + job, run analysis | Protected |
| `/history` | All past analyses, filter/search | Protected |
| `/history/$id` | Full report + PDF download | Protected |
| `/billing` | Current plan, usage, upgrade/manage | Protected |
| `/settings` | Profile, theme, account | Protected |
| `/admin` | Users, analytics, subscriptions | Admin only |

Protected routes live under `src/routes/_authenticated/`; admin under a nested `_authenticated/_admin/` layout gated by `has_role(auth.uid(), 'admin')`. Every public route gets its own `head()` metadata.

## Database schema (one migration, RLS + GRANTs on every table)

- **`profiles`** — `id` (FK `auth.users`, cascade), `full_name`, `avatar_url`, `created_at`. Auto-created by an `on auth.users insert` trigger. Users read/update only their own.
- **`app_role`** enum (`admin`, `user`) + **`user_roles`** table + `public.has_role(uuid, app_role)` security-definer function. Roles are never stored on `profiles` (privilege-escalation risk).
- **`resumes`** — `id`, `user_id`, `file_name`, `storage_path`, `file_type`, `file_size`, `extracted_text`, `created_at`.
- **`job_descriptions`** — `id`, `user_id`, `title`, `company`, `description`, `created_at`, `updated_at`.
- **`analyses`** — `id`, `user_id`, `resume_id`, `job_description_id`, `ats_score` (int 0–100), `keyword_score`, `skills_score`, `experience_score`, `education_score`, `matched_keywords` (jsonb), `missing_keywords` (jsonb), `suggestions` (jsonb), `summary`, `model`, `created_at`.
- **`subscriptions`** — `id`, `user_id` (unique), `plan` (`free`/`pro`), `status`, `stripe_customer_id`, `stripe_subscription_id`, `current_period_end`.
- **`usage_counters`** — `user_id`, `period_start`, `analyses_used`. Free plan cap enforced server-side (default 3/month).

Policies: every table is `user_id = auth.uid()` for select/insert/update/delete, plus admin-read policies via `has_role`. Storage bucket **`resumes`** is **private**, with `storage.objects` policies restricting every operation to paths prefixed `{auth.uid()}/`.

## Server functions

`src/lib/resumes.functions.ts` — `listResumes`, `createResumeRecord` (after client upload; extracts text server-side), `deleteResume` (row + storage object), `getResumeSignedUrl`.

`src/lib/jobs.functions.ts` — `listJobs`, `getJob`, `createJob`, `updateJob`, `deleteJob`.

`src/lib/analyses.functions.ts` — `runAnalysis` (checks quota → loads resume text + JD → calls AI → persists), `listAnalyses`, `getAnalysis`, `deleteAnalysis`.

`src/lib/billing.functions.ts` — `getSubscription`, `getUsage`, `createCheckoutSession`, `createPortalSession`.

`src/lib/admin.functions.ts` — `listUsers`, `getPlatformStats`, `listSubscriptions`; each verifies `has_role(userId,'admin')` via `context.supabase` **before** touching the admin client.

`src/routes/api/public/webhooks/stripe.ts` — HMAC-verified server route that syncs `subscriptions` on subscription lifecycle events.

## AI analysis service

`src/lib/ai/analysis.server.ts` holds the prompt and calls the AI SDK through the Lovable Gateway provider helper with a zod-backed structured output schema:

```ts
{ ats_score, keyword_score, skills_score, experience_score, education_score,
  matched_keywords: string[], missing_keywords: string[],
  suggestions: { title, detail, priority }[], summary }
```

Retries once on schema-validation failure, surfaces `429` (rate limit) and `402` (credits exhausted) as distinct user-facing errors, never returns a fabricated score.

## PDF reports

`src/lib/reports/report.server.ts` builds the report with `pdf-lib` (pure JS, Worker-safe) and a `createServerFn` returns it as a base64 payload the client downloads. Includes score gauges, breakdown table, matched/missing keywords, and suggestions.

## UI & design system

- Custom Tailwind v4 token set in `src/styles.css` (oklch), light + dark values; `.dark` toggled by a `ThemeToggle` that reads/writes `localStorage` inside `useEffect`. No hardcoded color utilities anywhere.
- Distinctive direction: deep slate/ink surfaces, a single confident accent, tight type scale, generous card radii — not the default purple-on-white AI look.
- Shared shell: collapsible shadcn `Sidebar` (icon mini-collapse) + header with trigger, theme toggle, account menu that reflects session state.
- Reusable components: `ScoreGauge`, `ScoreBreakdown`, `KeywordChips`, `AnalysisCard`, `UsageMeter`, `EmptyState`, `LoadingSkeleton`, `FileDropzone`, `ConfirmDialog`.
- Every list has explicit loading skeleton and empty state; every mutation gives a `sonner` toast. Accessible labels, focus rings, keyboard-navigable dialogs.

## Security

RLS on all tables with `auth.uid()` scoping; private storage bucket with per-user path policies; zod validation on every server function input; file type/size limits (PDF/DOCX, ≤10MB); roles in a separate table behind a security-definer function; secrets read only inside handlers; Stripe webhook signature verified with timing-safe compare; CSRF middleware already present.

## Build order

1. Enable Lovable Cloud; configure email + Google auth.
2. Migration: all tables, enum, role function, triggers, RLS, GRANTs; create private `resumes` bucket + storage policies.
3. Design tokens, theme toggle, app shell, sidebar, `_authenticated` scaffolding, landing page replacing the placeholder.
4. Auth pages: `/auth`, `/reset-password`, session-aware header.
5. Resumes: upload + extraction + list/delete.
6. Job descriptions CRUD.
7. AI analysis service + `/analyze` + result view.
8. Dashboard, history list/detail.
9. PDF report generation + download.
10. Enable Stripe payments, create Free/Pro products, checkout + webhook + `/billing` + quota enforcement.
11. Admin area.
12. CI workflow (`bun install`, lint, build) adapted from your uploaded `ci.yml`; final security scan and pass over loading/empty/error states.

## Decisions I need from you

1. **Free plan limit** — 3 analyses/month, or a different number?
2. **Pro pricing** — what monthly price (and an annual option)?
3. **Scope of first delivery** — everything above in one pass, or stop after step 9 (full product minus billing/admin) so you can try it before payments go in?
