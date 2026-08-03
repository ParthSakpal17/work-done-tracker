CREATE OR REPLACE FUNCTION public.increment_analysis_usage(_user_id uuid, _period_start date)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  _used integer;
BEGIN
  INSERT INTO public.usage_counters (user_id, period_start, analyses_used)
  VALUES (_user_id, _period_start, 1)
  ON CONFLICT (user_id, period_start)
  DO UPDATE SET analyses_used = public.usage_counters.analyses_used + 1,
                updated_at = now()
  RETURNING analyses_used INTO _used;

  RETURN _used;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_analysis_usage(uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_analysis_usage(uuid, date) TO authenticated, service_role;