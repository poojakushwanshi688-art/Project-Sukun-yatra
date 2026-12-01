CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  language text NOT NULL DEFAULT 'en',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile read" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, language)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', ''), COALESCE(NEW.raw_user_meta_data->>'language', 'en'))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.bus_routes (id text PRIMARY KEY, service text NOT NULL, name text NOT NULL);
CREATE TABLE public.bus_stops (id text PRIMARY KEY, name text NOT NULL);
GRANT SELECT ON public.bus_routes, public.bus_stops TO anon, authenticated;
GRANT ALL ON public.bus_routes, public.bus_stops TO service_role;
ALTER TABLE public.bus_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bus_stops ENABLE ROW LEVEL SECURITY;
CREATE POLICY "routes readable" ON public.bus_routes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "stops readable" ON public.bus_stops FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.bus_routes VALUES ('24','AMTS','Route 24 (sample)'),('42','AMTS','Route 42 (sample)'),('56','AMTS','Route 56 (sample)'),('112','AMTS','Route 112 (sample)'),('BRTS 1','BRTS','BRTS 1 (sample)'),('BRTS 7','BRTS','BRTS 7 (sample)');
INSERT INTO public.bus_stops VALUES ('lal-darwaja','Lal Darwaja'),('paldi','Paldi'),('maninagar','Maninagar'),('naroda','Naroda'),('iskcon','ISKCON Cross Road'),('shivranjani','Shivranjani'),('vasna','Vasna'),('kalupur','Kalupur');

CREATE TABLE public.trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  route text NOT NULL,
  boarding_stop text,
  destination_stop text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX trips_user_idx ON public.trips (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trips TO authenticated;
GRANT ALL ON public.trips TO service_role;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own trips select" ON public.trips FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "own trips insert" ON public.trips FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own trips update" ON public.trips FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own trips delete" ON public.trips FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  route text NOT NULL,
  stop text NOT NULL,
  direction text,
  category text NOT NULL,
  transcript text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT 'typed',
  photo_path text,
  observed_at timestamptz NOT NULL DEFAULT now(),
  withdrawn boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reports_observed_idx ON public.reports (observed_at DESC);
CREATE INDEX reports_user_idx ON public.reports (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read active or own" ON public.reports FOR SELECT TO authenticated USING (withdrawn = false OR (select auth.uid()) = user_id);
CREATE POLICY "insert own" ON public.reports FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "owner withdraws" ON public.reports FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE public.report_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  response text NOT NULL CHECK (response IN ('still','not','unsure')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (report_id, user_id)
);
CREATE INDEX report_responses_user_idx ON public.report_responses (user_id);
GRANT SELECT, INSERT, UPDATE ON public.report_responses TO authenticated;
GRANT ALL ON public.report_responses TO service_role;
ALTER TABLE public.report_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "responses readable" ON public.report_responses FOR SELECT TO authenticated USING (true);
CREATE POLICY "respond as self" ON public.report_responses FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "change own response" ON public.report_responses FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "photos read signed-in" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'report-photos');
CREATE POLICY "photos upload own folder" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'report-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);