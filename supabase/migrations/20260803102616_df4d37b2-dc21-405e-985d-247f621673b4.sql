CREATE POLICY "Users can create their own usage counter"
  ON public.usage_counters FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own usage counter"
  ON public.usage_counters FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all usage counters"
  ON public.usage_counters FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));