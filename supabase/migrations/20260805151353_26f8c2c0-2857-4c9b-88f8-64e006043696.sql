CREATE TABLE public.optimization_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  job_description_id UUID REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT '',
  resume_name TEXT NOT NULL DEFAULT '',
  job_title TEXT NOT NULL DEFAULT '',
  base_content TEXT NOT NULL DEFAULT '',
  current_revision_id UUID,
  revision_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.optimization_sessions TO authenticated;
GRANT ALL ON public.optimization_sessions TO service_role;
ALTER TABLE public.optimization_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own optimization sessions"
  ON public.optimization_sessions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER optimization_sessions_set_updated_at
  BEFORE UPDATE ON public.optimization_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX optimization_sessions_user_created_idx
  ON public.optimization_sessions (user_id, created_at DESC);

CREATE TABLE public.optimization_revisions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.optimization_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  version INTEGER NOT NULL,
  action TEXT NOT NULL DEFAULT 'base',
  label TEXT NOT NULL DEFAULT '',
  variant_label TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  changes JSONB NOT NULL DEFAULT '[]'::jsonb,
  keywords_added JSONB NOT NULL DEFAULT '[]'::jsonb,
  weak_words_removed JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  model TEXT NOT NULL DEFAULT '',
  provider TEXT NOT NULL DEFAULT '',
  parent_revision_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (session_id, version)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.optimization_revisions TO authenticated;
GRANT ALL ON public.optimization_revisions TO service_role;
ALTER TABLE public.optimization_revisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own optimization revisions"
  ON public.optimization_revisions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX optimization_revisions_session_version_idx
  ON public.optimization_revisions (session_id, version DESC);