# ResumeRank AI — Architecture

This document describes how ResumeRank AI is structured, based on the code in this repository.

- [System overview](#system-overview)
- [Layers](#layers)
- [Request flow](#request-flow)
- [AI provider adapters](#ai-provider-adapters)
- [MCP integration](#mcp-integration)
- [Payment provider abstraction](#payment-provider-abstraction)
- [Configuration](#configuration)
- [Security model](#security-model)
- [Known gaps](#known-gaps)

## System overview

ResumeRank AI is a full-stack TypeScript application built on TanStack Start (React 19, Vite, Nitro). Pages are server-rendered, and all privileged work runs in typed server functions. Data, authentication and file storage are provided by Lovable Cloud (PostgreSQL with row-level security).

```mermaid
flowchart TD
    subgraph Client["Browser"]
        Routes["Routes<br/>src/routes"]
        Components["Components<br/>src/components"]
        Hooks["Hooks (TanStack Query)<br/>src/hooks"]
    end

    subgraph Server["Server (TanStack Start)"]
        Fns["Server functions<br/>src/lib/*.functions.ts"]
        AuthMw["Auth middleware<br/>requireSupabaseAuth"]
        Services["Services<br/>src/lib/services"]
        Repos["Repositories<br/>src/lib/repositories"]
        AiRegistry["AI provider registry<br/>src/lib/ai/registry.server.ts"]
        AiAdapter["OpenAI-compatible adapter<br/>src/lib/ai/adapters"]
        PayRegistry["Payment provider registry<br/>src/lib/payments/registry.server.ts"]
        Mcp["MCP server /mcp<br/>src/lib/mcp"]
    end

    subgraph Cloud["Lovable Cloud"]
        Db[("PostgreSQL + RLS")]
        Auth["Authentication + OAuth server"]
        Storage["File storage (resumes)"]
    end

    subgraph External["External"]
        AiVendors["AI vendors<br/>Lovable AI, OpenAI, Gemini,<br/>Claude, DeepSeek, Ollama"]
        Agents["MCP clients<br/>ChatGPT, Claude, Cursor"]
    end

    Routes --> Components --> Hooks
    Hooks -->|typed RPC| Fns
    Fns --> AuthMw
    AuthMw --> Auth
    Fns --> Services
    Services --> Repos
    Services --> AiRegistry --> AiAdapter --> AiVendors
    Services --> PayRegistry
    Repos --> Db
    Repos --> Storage
    Agents -->|OAuth bearer token| Mcp
    Mcp --> Auth
    Mcp -->|user-scoped client| Db
```

## Layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| UI | `src/routes`, `src/components`, `src/hooks` | Rendering, interaction, client state, loading / skeleton / empty / error / success states (`src/components/data-states.tsx`, `src/components/page-shell.tsx`). |
| Server functions | `src/lib/*.functions.ts` | Typed RPC entry points created with `createServerFn`. Each one applies the auth middleware, validates input with Zod (`src/lib/schemas.ts`) and returns a typed DTO (`src/lib/dto.ts`). |
| Services | `src/lib/services/*.service.server.ts` | Business rules and orchestration: usage limits, analysis workflow, optimizer revisions, billing, settings, account export and deletion. |
| Repositories | `src/lib/repositories/*.repository.server.ts` | The only code that talks to the database driver and file storage. Rows are mapped to plain DTOs here. |
| Database | Lovable Cloud (`supabase/migrations`) | PostgreSQL tables with row-level security, authentication and the resume storage bucket. |

Supporting modules:

- `src/lib/analysis` — score calculation, scorecard, fallback metrics and the improvement checklist.
- `src/lib/optimizer` — optimization actions, text diffing, heuristics and metrics.
- `src/lib/jobs` — rich-text sanitisation, keyword extraction and import adapters.
- `src/lib/resumes/extract.server.ts` — PDF (`unpdf`) and DOCX (`mammoth`) text extraction.
- `src/lib/report.server.ts` — PDF report generation with `pdf-lib`.
- `src/config` — client-safe (`app.config.ts`) and server-only (`server.config.ts`) configuration.

### Routes

| Path | File | Purpose |
| --- | --- | --- |
| `/` | `src/routes/index.tsx` | Landing page |
| `/auth`, `/auth-callback`, `/reset-password` | `src/routes/auth*.tsx`, `reset-password.tsx` | Sign-in, OAuth return and password reset |
| `/dashboard` | `_authenticated/dashboard.tsx` | Usage and recent analyses |
| `/resumes` | `_authenticated/resumes.tsx` | Resume management |
| `/jobs` | `_authenticated/jobs.tsx` | Job description management |
| `/analyze` | `_authenticated/analyze.tsx` | Three-step analysis workflow |
| `/analysis/$analysisId` | `_authenticated/analysis.$analysisId.tsx` | Analysis report |
| `/optimizer`, `/optimizer/$sessionId` | `_authenticated/optimizer/` | Resume optimizer |
| `/history` | `_authenticated/history.tsx` | Analysis history and comparison |
| `/billing` | `_authenticated/billing.tsx` | Plans, credits and invoices |
| `/settings` | `_authenticated/settings.tsx` | Account and preferences |
| `/admin` | `_authenticated/admin.tsx` | Admin metrics |
| `/mcp` | `src/routes/mcp.ts` | MCP server endpoint |

Everything under `_authenticated/` is guarded by the layout in `src/routes/_authenticated/route.tsx`. The guard protects navigation only; every server function checks authentication itself.

## Request flow

The example below is "load one analysis report".

```mermaid
sequenceDiagram
    participant UI as Route / hook
    participant Fn as Server function<br/>getAnalysisDetail
    participant Mw as requireSupabaseAuth
    participant Svc as analysisService
    participant Repo as analysisRepository
    participant DB as PostgreSQL (RLS)

    UI->>Fn: call with { id }
    Fn->>Mw: verify session token
    Mw-->>Fn: userId + user-scoped client
    Fn->>Fn: validate input (Zod)
    Fn->>Svc: getDetail(client, userId, id)
    Svc->>Repo: query analysis
    Repo->>DB: select (row-level security applies)
    DB-->>Repo: rows
    Repo-->>Svc: typed DTO
    Svc-->>Fn: AnalysisDetail
    Fn-->>UI: typed response
```

Key points:

1. Hooks call server functions; components never import `*.server.ts` modules.
2. Server functions load services with a dynamic import inside the handler, which keeps server-only code out of the client bundle.
3. The database client passed down the layers carries the signed-in user's token, so row-level security is enforced on every query.
4. Repositories return plain objects, and server functions declare their return type explicitly.

## AI provider adapters

Business logic depends on one contract, `AiTextProvider` in `src/lib/ai/provider.ts`:

```ts
type AiTextProvider = {
  readonly id: AiProviderId;
  readonly defaultModel: string;
  generateStructured(request): Promise<StructuredResponse>;
};
```

```mermaid
flowchart LR
    Svc["analysis / optimizer / job services"] --> Workflows["src/lib/ai/*.server.ts<br/>analysis, optimizer, job-insights"]
    Workflows --> Registry["resolveAiProvider()<br/>registry.server.ts"]
    Config["getAiProviderConfig()<br/>server.config.ts"] --> Registry
    Registry --> Adapter["createOpenAiCompatibleProvider()"]
    Adapter --> Vendor["Configured vendor endpoint"]
    Workflows -. "provider unavailable" .-> Fallback["Mechanical fallback metrics<br/>src/lib/analysis/fallback.ts"]
```

- **Registry** — `src/lib/ai/registry.server.ts` maps each provider id to a factory. All six providers are reached through one OpenAI-compatible adapter (`src/lib/ai/adapters/openai-compatible.adapter.server.ts`) built on the AI SDK; they differ only in base URL, model, credentials and whether strict structured output is enabled.
- **Configuration** — `getAiProviderConfig()` reads `AI_PROVIDER`, then optional `AI_<PROVIDER>_BASE_URL`, `AI_<PROVIDER>_MODEL` and `AI_ANALYSIS_MODEL` overrides. An unknown or missing provider id falls back to `lovable`.
- **Errors** — vendor failures are normalised to `AiProviderError` with a `kind` (`rate_limited`, `payment_required`, `unauthorized`, `bad_request`, `unavailable`, `invalid_output`), so the UI shows the same messages whichever vendor is used.
- **Resilience** — retryable failures are retried with backoff, prose-wrapped JSON is salvaged, and if the provider stays unavailable the analysis is completed with mechanically computed metrics.

| Provider id | Credential variable | Required |
| --- | --- | --- |
| `lovable` | `LOVABLE_API_KEY` | Yes |
| `openai` | `OPENAI_API_KEY` | Yes |
| `gemini` | `GEMINI_API_KEY` | Yes |
| `claude` | `ANTHROPIC_API_KEY` | Yes |
| `deepseek` | `DEEPSEEK_API_KEY` | Yes |
| `ollama` | `OLLAMA_API_KEY` | No |

To add a provider: add its id to `AI_PROVIDER_IDS`, its defaults to `PROVIDER_DEFAULTS` and a factory to the registry. Services and pages do not change.

## MCP integration

The app exposes a Model Context Protocol server so AI agents can work with a user's data.

```mermaid
sequenceDiagram
    participant Agent as MCP client
    participant Mcp as /mcp
    participant Auth as OAuth authorization server
    participant Consent as /.lovable/oauth/consent
    participant DB as PostgreSQL (RLS)

    Agent->>Mcp: request without token
    Mcp-->>Agent: 401 + resource metadata URL
    Agent->>Auth: discover + dynamic client registration
    Agent->>Consent: user signs in and approves
    Auth-->>Agent: access token
    Agent->>Mcp: tool call + bearer token
    Mcp->>Mcp: verify token (issuer, audience)
    Mcp->>DB: query as the signed-in user
    DB-->>Mcp: user's rows only
    Mcp-->>Agent: tool result
```

- **Definition** — `src/lib/mcp/index.ts` uses `defineMcp` from `@lovable.dev/mcp-js`, with OAuth issuer verification.
- **Endpoint** — `src/routes/mcp.ts` (generated by the Vite plugin registered in `vite.config.ts`), plus `/.well-known/oauth-protected-resource` for discovery.
- **Consent** — `src/routes/[.]lovable.oauth.consent.tsx`.
- **Data access** — `src/lib/mcp/supabase.ts` creates a database client that forwards the verified OAuth token, so tools can only reach rows the connected user is allowed to see.

| Tool | File | Access |
| --- | --- | --- |
| `list_resumes` | `tools/list-resumes.ts` | Read |
| `list_job_descriptions` | `tools/list-job-descriptions.ts` | Read |
| `list_analyses` | `tools/list-analyses.ts` | Read |
| `get_analysis` | `tools/get-analysis.ts` | Read |
| `create_job_description` | `tools/create-job-description.ts` | Write |

## Payment provider abstraction

`src/lib/payments/provider.ts` defines a `PaymentProvider` contract and `src/lib/payments/registry.server.ts` resolves the active one from `PAYMENT_PROVIDER`. Only the `manual` adapter is implemented. `stripe`, `paddle`, `lemonsqueezy`, `razorpay` and `cashfree` resolve to an "unconfigured" adapter, so **no real payment is processed today**. The plan catalog lives in `src/lib/payments/plans.ts`.

## Configuration

- Browser-safe values use the `VITE_` prefix and are read through `src/config/app.config.ts`.
- Server-only values are read lazily inside handlers through `src/config/server.config.ts`.
- `.env.example` lists variable names with placeholders. Private credentials must never use a `VITE_` prefix.

## Security model

- Every server function runs behind `requireSupabaseAuth`.
- Row-level security on every user table limits access to the owner's rows.
- Resume files are stored in a private bucket and read through `storage.repository.server.ts`.
- API keys created in Settings are stored hashed.
- MCP tools act as the connected user, never with elevated privileges.

## Known gaps

- No automated tests and no `test` script.
- No CI workflow.
- Real payment processing is not configured.
- Improvement-checklist progress is stored in the browser only.
