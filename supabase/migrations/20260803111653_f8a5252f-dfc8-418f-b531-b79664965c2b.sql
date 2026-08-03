ALTER TABLE public.analyses
  ADD COLUMN IF NOT EXISTS project_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS grammar_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS formatting_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS readability_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS action_verb_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS missing_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS weak_sections jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS weaknesses jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS priority_improvements jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS analyses_user_created_idx ON public.analyses (user_id, created_at DESC);