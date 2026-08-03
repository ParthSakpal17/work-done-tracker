-- 1. Resume metadata: display title + favourite flag
ALTER TABLE public.resumes
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS is_favorite boolean NOT NULL DEFAULT false;

UPDATE public.resumes SET title = file_name WHERE title IS NULL;
ALTER TABLE public.resumes ALTER COLUMN title SET NOT NULL;

CREATE INDEX IF NOT EXISTS resumes_user_created_idx ON public.resumes (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS resumes_user_favorite_idx ON public.resumes (user_id, is_favorite);

-- 2. Parsed data stored separately from the original file record
CREATE TABLE IF NOT EXISTS public.resume_parsed_data (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  resume_id uuid NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  content text NOT NULL DEFAULT '',
  char_count integer NOT NULL DEFAULT 0,
  word_count integer NOT NULL DEFAULT 0,
  parser text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (resume_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.resume_parsed_data TO authenticated;
GRANT ALL ON public.resume_parsed_data TO service_role;

ALTER TABLE public.resume_parsed_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own parsed resume data"
  ON public.resume_parsed_data FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE TRIGGER resume_parsed_data_set_updated_at
  BEFORE UPDATE ON public.resume_parsed_data
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS resume_parsed_data_user_idx ON public.resume_parsed_data (user_id);

-- 3. Move existing extracted text into the new table, then drop the old column
INSERT INTO public.resume_parsed_data (resume_id, user_id, content, char_count, word_count, parser)
SELECT r.id, r.user_id, COALESCE(r.extracted_text, ''),
       length(COALESCE(r.extracted_text, '')),
       COALESCE(array_length(regexp_split_to_array(btrim(COALESCE(r.extracted_text, '')), '\s+'), 1), 0),
       r.file_type
FROM public.resumes r
WHERE r.extracted_text IS NOT NULL
ON CONFLICT (resume_id) DO NOTHING;

ALTER TABLE public.resumes DROP COLUMN IF EXISTS extracted_text;