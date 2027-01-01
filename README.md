# ResumeRank AI

**AI-assisted resume analysis, ATS scoring, and resume optimization for modern job applications.**

ResumeRank AI helps candidates understand how well a resume matches a job description. It combines document management, structured AI analysis, actionable recommendations, revision tracking, and agent integrations in one full-stack SaaS application.

![TanStack Start](https://img.shields.io/badge/TanStack_Start-v1-FF4154?logo=reactquery&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Lovable_Cloud-4169E1?logo=postgresql&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-4-3E67B1?logo=zod&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-package_manager-000000?logo=bun&logoColor=white)
![MCP](https://img.shields.io/badge/MCP-OAuth_server-6E56CF)

[Live Application](https://work-done-tracker.lovable.app) · [GitHub Repository](https://github.com/ParthSakpal17/resumerank-ai) · [Architecture](./docs/architecture.md) · [Author](https://github.com/ParthSakpal17) · [LinkedIn](https://www.linkedin.com/in/parth-sakpal-694125357/)

---

## Project Overview

ResumeRank AI provides a complete resume-to-job matching workflow:

1. Create an account and securely sign in.
2. Upload and manage PDF or DOCX resumes.
3. Create and organize job descriptions.
4. Run an AI-assisted ATS analysis against a selected resume and job.
5. Review scores, keyword gaps, weak sections, and prioritized recommendations.
6. Optimize resume content while preserving a revision history.
7. Revisit, compare, export, and manage previous analyses.

The application is built with **TanStack Start**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Lovable Cloud**. Its server-side business logic is separated into service and repository layers, with provider adapters for AI and payment integrations.

## Key Features

### Authentication and User Experience

- Email/password authentication and Google sign-in.
- Password reset and authenticated application routes.
- User-scoped access to resumes, jobs, analyses, settings, and optimization sessions.
- Dashboard with usage information, recent analyses, and headline metrics.
- Loading, skeleton, empty, error, and success states across core workflows.
- Account, appearance, notification, security, privacy, session, and audit settings.

### Resume Management

- PDF and DOCX resume upload and text extraction.
- Gallery and list views.
- Search, filtering, sorting, and pagination.
- Favorite, duplicate, replace, preview, and delete actions.
- Resume metadata and parsed-document storage.
- Optimistic interface updates for management actions.

### Job Description Management

- Create, edit, duplicate, archive, favorite, and delete job descriptions.
- Search and filtering for saved jobs.
- Rich-text editing, tags, skills, keywords, and role metadata.
- AI-assisted job insights.
- Job description version history.

### AI ATS Analysis

- Guided resume → job → analysis workflow.
- ATS, keyword, skills, experience, and related scorecard metrics.
- Matched and missing keyword identification.
- Weak-section detection and prioritized improvement suggestions.
- Structured analysis reports with charts, comparisons, and improvement checklists.
- Retry handling and fallback parsing for unusable AI responses.
- Mechanical fallback metrics when an AI provider remains unavailable.

### AI Resume Optimization

- Resume rewriting and ATS-friendly wording suggestions.
- Multiple optimization actions for sections, bullets, keywords, and tone.
- Side-by-side original and optimized content comparison.
- Revision timeline with undo/history support.
- Live metric deltas between revisions.
- Provider-agnostic optimization logic.

### Analysis History and Reports

- Searchable and filterable analysis history.
- Timeline and grid presentations.
- Bulk actions, re-run, and comparison workflows.
- Virtualized history list for longer collections.
- Detailed analysis report with scorecards, matches, suggestions, previews, and checklist.
- PDF download, print, and share actions.

### Billing and Administration

- Billing interface with plans, credits, subscription details, invoices, and payment history.
- Provider abstraction for manual, Stripe, Razorpay, Paddle, Lemon Squeezy, and Cashfree integrations.
- Trial, upgrade, downgrade, and cancellation workflows at the service/interface level.
- Admin dashboard with platform usage, subscriber, resume, analysis, and user activity metrics.

> **Billing status:** the billing interface and provider abstraction exist, but real payment processing is not configured. See [Current Limitations](#current-limitations).

### Agent Integration

- OAuth-protected Model Context Protocol (MCP) server.
- User-scoped tool access using the signed-in user's permissions.
- Five tools for reading resumes, jobs, and analyses, and for creating job descriptions.

## Screenshots

Captured from the running application with a temporary test account and fictional sample data.

### Dashboard

![Dashboard with the latest match score, monthly usage and recent analyses](./screenshots/dashboard.png)

### Resume Management

![Resume library with upload area, search, filters and resume cards](./screenshots/resumes.png)

### Job Descriptions

![Job description library with extracted keywords](./screenshots/jobs.png)

### AI Analysis Report

![Analysis report with ATS score, overview, strengths and weaknesses](./screenshots/analysis-report.png)

### Resume Optimizer

![Optimizer workspace with the working copy, keyword changes and rewrite actions](./screenshots/optimizer.png)

### Analysis History

![Analysis history timeline with filters and scores](./screenshots/history.png)

### Billing

![Billing page with plan, usage, credits and plan comparison](./screenshots/billing.png)

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, TanStack Router, TanStack Query |
| Full-stack framework | TanStack Start, Vite, Nitro |
| Styling | Tailwind CSS v4, Radix UI primitives, Lucide icons |
| Backend | Lovable Cloud: PostgreSQL, authentication, and file storage |
| Validation | Zod schemas and typed DTOs |
| Document processing | `unpdf`, `pdf-lib`, and Mammoth |
| AI integration | AI SDK with OpenAI-compatible provider adapters |
| Charts and reporting | Recharts and custom SVG visualizations |
| Agent integration | Model Context Protocol through `@lovable.dev/mcp-js` |
| Tooling | Bun, ESLint, Prettier |

## Architecture Overview

> A full write-up with diagrams is in [docs/architecture.md](./docs/architecture.md).

The project separates presentation, business logic, and persistence. UI code does not directly contain database business rules; server functions validate requests and delegate to services, while repositories own data access.

```text
React routes, components, and hooks
                │
                ▼
Typed server functions and input validation
                │
                ▼
        Business logic services
                │
                ▼
       Data-access repositories
                │
                ▼
 PostgreSQL, authentication, and file storage
```

### Request Flow

```text
User action
   → Route/component hook
   → Typed server function
   → Service-layer business rule
   → Repository query or mutation
   → Lovable Cloud
   → Typed DTO returned to the UI
```

### Project Structure

```text
src/
├── components/                 # Reusable UI and feature components
├── config/                     # Client-safe and server-side configuration
├── hooks/                      # Client-side state and workflow hooks
├── routes/                     # TanStack file-based routes
└── lib/
    ├── ai/                     # AI provider contract, adapters, and workflows
    ├── analysis/               # Scoring, fallback, and checklist logic
    ├── jobs/                   # Job-specific helpers
    ├── mcp/                    # MCP server and tool definitions
    ├── optimizer/              # Optimization actions, diffs, and metrics
    ├── payments/               # Payment provider contract and adapters
    ├── repositories/           # Database and storage access
    ├── services/               # Business logic and orchestration
    ├── dto.ts                  # Shared typed data-transfer objects
    ├── schemas.ts              # Shared validation schemas
    └── *.functions.ts          # Typed server-function entry points
```

### Design Principles

- **UI layer:** rendering, interaction, and client state.
- **Server-function layer:** authenticated entry points, input validation, and typed responses.
- **Service layer:** reusable business rules and workflow orchestration.
- **Repository layer:** persistence and storage operations.
- **Provider adapters:** vendor-specific AI and payment transport isolated from business logic.
- **Shared schemas and DTOs:** consistent validation and typed data contracts across layers.

## AI Provider Flexibility

AI functionality is implemented behind a common `AiTextProvider` contract. Services request structured, schema-validated output without depending on a vendor's transport format.

Supported provider IDs:

| Provider | `AI_PROVIDER` value | Server-side credential variable |
| --- | --- | --- |
| Lovable AI | `lovable` | `LOVABLE_API_KEY` |
| OpenAI | `openai` | `OPENAI_API_KEY` |
| Google Gemini | `gemini` | `GEMINI_API_KEY` |
| Anthropic Claude | `claude` | `ANTHROPIC_API_KEY` |
| DeepSeek | `deepseek` | `DEEPSEEK_API_KEY` |
| Ollama (self-hosted) | `ollama` | `OLLAMA_API_KEY` (optional) |

Provider defaults and environment resolution are defined in `src/config/server.config.ts`. Models and base URLs can be overridden with provider-specific `AI_<PROVIDER>_MODEL` and `AI_<PROVIDER>_BASE_URL` variables; `AI_ANALYSIS_MODEL` is also supported as a model override.

Private AI credentials are server-only and must never use a `VITE_` prefix.

## MCP Integration

ResumeRank AI exposes an OAuth-protected MCP server at `/mcp`. On the live application, the endpoint is:

```text
https://work-done-tracker.lovable.app/mcp
```

Each tool runs in the context of the connected user, so users can access only their own permitted data.

| Tool | Type | Purpose |
| --- | --- | --- |
| `list_resumes` | Read | List the signed-in user's uploaded resumes, with optional limit and search. |
| `list_job_descriptions` | Read | List saved job descriptions, with search and archived-job options. |
| `list_analyses` | Read | List resume analyses and headline scores, optionally limited to favorites. |
| `get_analysis` | Read | Retrieve a complete analysis report, including scores, keyword gaps, weak sections, and suggestions. |
| `create_job_description` | Write | Save a new job description for later resume analysis. |

The MCP server definition is in `src/lib/mcp/index.ts`, and individual tools are in `src/lib/mcp/tools/`.

## Installation and Local Setup

### Prerequisites

- [Bun](https://bun.sh/) — the repository includes `bun.lock` and `bunfig.toml`.
- Access to the configured Lovable Cloud backend or an equivalent local environment.
- Credentials for the AI provider you intend to use.

### 1. Clone the Repository

```bash
git clone https://github.com/ParthSakpal17/resumerank-ai.git
cd resumerank-ai
```

### 2. Install Dependencies

```bash
bun install
```

### 3. Configure the Environment

Create a local override file from the checked-in template:

```bash
cp .env.example .env.local
```

Replace the placeholders in `.env.local` with the values for your environment. Add the AI provider selection and provider-specific server credentials described in [AI Provider Flexibility](#ai-provider-flexibility).

Do not commit real credentials. Values prefixed with `VITE_` are exposed to the browser and must not contain private keys.

### 4. Start the Development Server

```bash
bun run dev
```

Open the local URL printed by the development server.

### 5. Build and Preview

```bash
bun run build
bun run preview
```

### Other Available Scripts

```bash
bun run lint       # Run ESLint
bun run format     # Format project files with Prettier
bun run build:dev  # Create a development-mode build
```

There is currently no automated test script in `package.json`.

## Environment Configuration

Use [`.env.example`](./.env.example) as the canonical checked-in template. It contains variable names and placeholder values only.

The template covers:

- Lovable Cloud connection settings and their browser-safe `VITE_` equivalents.
- Application name, support email, and resume storage configuration.
- Resume size and monthly analysis limits.
- Payment provider, billing currency, trial, plan, and credit settings.

Additional server-side AI settings are resolved by `src/config/server.config.ts`, including `AI_PROVIDER`, provider credential variables, and optional model/base-URL overrides. Keep these values in your local environment or your hosting provider's secret configuration; never expose them in client-side variables or documentation.

## Current Limitations

- **Real payments are not configured.** The billing interface, plan catalog, service logic, and provider abstraction are present, but live charging and production subscription activation require a configured payment provider.
- **Automated tests are not yet implemented.** The repository currently has no test suite or `test` script.
- **Lint does not pass yet.** `bun run lint` currently reports formatting differences across the codebase (fixable with `bun run format`) plus a small number of code-style findings. The production build (`bun run build`) succeeds.
- **CI workflow is pending.** No GitHub Actions workflow is currently included for automated linting, type checking, building, or testing.
- **Improvement checklist persistence is browser-only.** Checklist completion is stored in the browser's local storage and is not synchronized across browsers or devices.

## Future Roadmap

- Configure a production payment provider, including checkout confirmation and webhook handling.
- Add unit, integration, and end-to-end tests for scoring, optimization, permissions, and core user workflows.
- Add CI for dependency installation, linting, type checking, testing, and production builds.
- Persist improvement checklist progress per user and analysis.
- Add recruiter/team workspaces and candidate comparison workflows.
- Expand MCP with tools for running analyses and creating optimization revisions.
- Add more export formats and multi-language report support.
- Add operational monitoring for AI usage, failures, and provider costs.

## Author

**Parth Sakpal**

- GitHub: [@ParthSakpal17](https://github.com/ParthSakpal17)
- LinkedIn: [Parth Sakpal](https://www.linkedin.com/in/parth-sakpal-694125357/)

---

Built with a focus on clean architecture, typed workflows, provider flexibility, and practical AI-assisted resume improvement.
