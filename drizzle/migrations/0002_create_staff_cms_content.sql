CREATE TABLE public.school_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school text NOT NULL CHECK (school IN ('riverside', 'makambako')),
  section text NOT NULL CHECK (section IN ('admissions')),
  title_en text NOT NULL CHECK (char_length(title_en) BETWEEN 1 AND 180),
  title_sw text NOT NULL CHECK (char_length(title_sw) BETWEEN 1 AND 180),
  body_en text NOT NULL CHECK (char_length(body_en) BETWEEN 1 AND 2000),
  body_sw text NOT NULL CHECK (char_length(body_sw) BETWEEN 1 AND 2000),
  UNIQUE (school, section)
);
GRANT SELECT ON public.school_content TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.school_content TO authenticated;
GRANT ALL ON public.school_content TO service_role;
ALTER TABLE public.school_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can read school content" ON public.school_content
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Staff can manage school content" ON public.school_content
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.news_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school text NOT NULL CHECK (school IN ('riverside', 'makambako')),
  title_en text NOT NULL CHECK (char_length(title_en) BETWEEN 1 AND 180),
  title_sw text NOT NULL CHECK (char_length(title_sw) BETWEEN 1 AND 180),
  body_en text NOT NULL CHECK (char_length(body_en) BETWEEN 1 AND 10000),
  body_sw text NOT NULL CHECK (char_length(body_sw) BETWEEN 1 AND 10000),
  published_on date NOT NULL DEFAULT current_date,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.news_posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_posts TO authenticated;
GRANT ALL ON public.news_posts TO service_role;
ALTER TABLE public.news_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can read published news" ON public.news_posts
  FOR SELECT TO anon, authenticated USING (is_published);
CREATE POLICY "Staff can manage news" ON public.news_posts
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.fee_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school text NOT NULL CHECK (school IN ('riverside', 'makambako')),
  label_en text NOT NULL CHECK (char_length(label_en) BETWEEN 1 AND 120),
  label_sw text NOT NULL CHECK (char_length(label_sw) BETWEEN 1 AND 120),
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  details_en text NOT NULL DEFAULT '' CHECK (char_length(details_en) <= 500),
  details_sw text NOT NULL DEFAULT '' CHECK (char_length(details_sw) <= 500),
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.fee_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fee_items TO authenticated;
GRANT ALL ON public.fee_items TO service_role;
ALTER TABLE public.fee_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can read published fees" ON public.fee_items
  FOR SELECT TO anon, authenticated USING (is_published);
CREATE POLICY "Staff can manage fees" ON public.fee_items
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school text NOT NULL CHECK (school IN ('riverside', 'makambako')),
  storage_path text NOT NULL UNIQUE CHECK (char_length(storage_path) BETWEEN 1 AND 500),
  caption_en text NOT NULL DEFAULT '' CHECK (char_length(caption_en) <= 200),
  caption_sw text NOT NULL DEFAULT '' CHECK (char_length(caption_sw) <= 200),
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.gallery_photos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_photos TO authenticated;
GRANT ALL ON public.gallery_photos TO service_role;
ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can read published photos" ON public.gallery_photos
  FOR SELECT TO anon, authenticated USING (is_published);
CREATE POLICY "Staff can manage photo details" ON public.gallery_photos
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "School photos are publicly visible" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'school-photos');
CREATE POLICY "Staff can upload school photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'school-photos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Staff can change school photos" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'school-photos' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'school-photos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Staff can remove school photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'school-photos' AND public.has_role(auth.uid(), 'admin'));

INSERT INTO public.school_content (school, section, title_en, title_sw, body_en, body_sw) VALUES
  ('riverside', 'admissions', 'Joining Riverside is simple', 'Kujiunga na Riverside ni rahisi', 'We welcome children into pre-primary and into Standard I to VII. Here is how it works.', 'Tunapokea watoto wa awali na wa Darasa la Kwanza hadi la Saba. Hivi ndivyo inavyofanyika.'),
  ('makambako', 'admissions', 'Joining Juviki Makambako is simple', 'Kujiunga na Juviki Makambako ni rahisi', 'We welcome children into pre-primary and into Standard I to VII. Here is how it works.', 'Tunapokea watoto wa awali na wa Darasa la Kwanza hadi la Saba. Hivi ndivyo inavyofanyika.');