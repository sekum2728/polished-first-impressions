CREATE TABLE public.visit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  institution text NOT NULL DEFAULT '',
  phone text NOT NULL,
  phone_digits text NOT NULL,
  purpose text NOT NULL,
  meet_with text NOT NULL,
  notes text NOT NULL DEFAULT '',
  planned_date date NOT NULL,
  status text NOT NULL DEFAULT 'Diterima' CHECK (status IN ('Diterima','Diproses','Disetujui','Ditolak')),
  approved_date date,
  reply text NOT NULL DEFAULT '',
  checked_out_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX visit_requests_created_at_idx ON public.visit_requests (created_at DESC, id);
CREATE INDEX visit_requests_status_idx ON public.visit_requests (status);

GRANT SELECT, UPDATE, DELETE ON public.visit_requests TO authenticated;
GRANT ALL ON public.visit_requests TO service_role;

ALTER TABLE public.visit_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can read visit requests" ON public.visit_requests
  FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can update visit requests" ON public.visit_requests
  FOR UPDATE TO authenticated USING ((select auth.uid()) IS NOT NULL) WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can delete visit requests" ON public.visit_requests
  FOR DELETE TO authenticated USING ((select auth.uid()) IS NOT NULL);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER visit_requests_set_updated_at
  BEFORE UPDATE ON public.visit_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();