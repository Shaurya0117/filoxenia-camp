-- Enable Row-Level Security (RLS) on all public Filoxenia tables.
-- Express + Prisma connects as the privileged `postgres` role (BYPASSRLS),
-- so backend API endpoints remain unaffected while direct Supabase Data API
-- (`anon` and `authenticated`) table access is completely locked down.

DO $$
DECLARE
  tbl RECORD;
BEGIN
  FOR tbl IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl.tablename);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated;', tbl.tablename);
    EXECUTE format('DROP POLICY IF EXISTS "Deny public API access" ON public.%I;', tbl.tablename);
    EXECUTE format(
      'CREATE POLICY "Deny public API access" ON public.%I FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);',
      tbl.tablename
    );
  END LOOP;

  REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
END $$;
