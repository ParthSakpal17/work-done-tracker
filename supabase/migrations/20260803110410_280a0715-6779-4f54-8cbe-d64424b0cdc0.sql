ALTER TABLE public.job_descriptions
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS employment_type text NOT NULL DEFAULT 'unspecified',
  ADD COLUMN IF NOT EXISTS experience_level text NOT NULL DEFAULT 'unspecified',
  ADD COLUMN IF NOT EXISTS min_experience_years integer,
  ADD COLUMN IF NOT EXISTS education text,
  ADD COLUMN IF NOT EXISTS salary_min numeric,
  ADD COLUMN IF NOT EXISTS salary_max numeric,
  ADD COLUMN IF NOT EXISTS salary_currency text NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS salary_period text NOT NULL DEFAULT 'year',
  ADD COLUMN IF NOT EXISTS required_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS preferred_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS responsibilities jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS keywords jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS ai_summary text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_favorite boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS external_id text,
  ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS job_descriptions_user_created_idx
  ON public.job_descriptions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS job_descriptions_user_archived_idx
  ON public.job_descriptions (user_id, is_archived);
CREATE INDEX IF NOT EXISTS job_descriptions_user_favorite_idx
  ON public.job_descriptions (user_id, is_favorite);
CREATE INDEX IF NOT EXISTS job_descriptions_user_employment_idx
  ON public.job_descriptions (user_id, employment_type);

CREATE TABLE IF NOT EXISTS public.job_description_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_description_id uuid NOT NULL REFERENCES public.job_descriptions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  version integer NOT NULL,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  change_note text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (job_description_id, version)
);

GRANT SELECT, INSERT, DELETE ON public.job_description_versions TO authenticated;
GRANT ALL ON public.job_description_versions TO service_role;

ALTER TABLE public.job_description_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own job versions"
  ON public.job_description_versions FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own job versions"
  ON public.job_description_versions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own job versions"
  ON public.job_description_versions FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS job_description_versions_job_idx
  ON public.job_description_versions (job_description_id, version DESC);