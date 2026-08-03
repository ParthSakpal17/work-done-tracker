ALTER TABLE public.analyses ADD COLUMN IF NOT EXISTS is_favorite boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS analyses_user_created_idx ON public.analyses (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS analyses_user_favorite_idx ON public.analyses (user_id, is_favorite);
CREATE INDEX IF NOT EXISTS analyses_user_resume_idx ON public.analyses (user_id, resume_id);
CREATE INDEX IF NOT EXISTS analyses_user_job_idx ON public.analyses (user_id, job_description_id);

DROP POLICY IF EXISTS "Users can update their own analyses" ON public.analyses;
CREATE POLICY "Users can update their own analyses"
ON public.analyses
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());