CREATE TABLE public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school text NOT NULL CHECK (school IN ('riverside', 'makambako')),
  parent_name text NOT NULL CHECK (char_length(parent_name) BETWEEN 2 AND 100),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 7 AND 30),
  email text CHECK (email IS NULL OR char_length(email) <= 255),
  message text NOT NULL CHECK (char_length(message) BETWEEN 5 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX enquiries_school_created_idx ON public.enquiries (school, created_at DESC);
GRANT INSERT ON public.enquiries TO anon, authenticated;
GRANT ALL ON public.enquiries TO service_role;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can send an enquiry" ON public.enquiries
  FOR INSERT TO anon, authenticated
  WITH CHECK (school IN ('riverside', 'makambako'));

CREATE TABLE public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school text NOT NULL CHECK (school IN ('riverside', 'makambako')),
  child_name text NOT NULL CHECK (char_length(child_name) BETWEEN 2 AND 100),
  date_of_birth date NOT NULL,
  gender text NOT NULL CHECK (gender IN ('girl', 'boy')),
  class_applying text NOT NULL CHECK (char_length(class_applying) BETWEEN 1 AND 40),
  previous_school text CHECK (previous_school IS NULL OR char_length(previous_school) <= 150),
  parent_name text NOT NULL CHECK (char_length(parent_name) BETWEEN 2 AND 100),
  relationship text NOT NULL CHECK (char_length(relationship) BETWEEN 2 AND 40),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 7 AND 30),
  email text CHECK (email IS NULL OR char_length(email) <= 255),
  address text NOT NULL CHECK (char_length(address) BETWEEN 2 AND 300),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX applications_school_created_idx ON public.applications (school, created_at DESC);
GRANT INSERT ON public.applications TO anon, authenticated;
GRANT ALL ON public.applications TO service_role;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can send an application" ON public.applications
  FOR INSERT TO anon, authenticated
  WITH CHECK (school IN ('riverside', 'makambako'));