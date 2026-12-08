-- ============================================================================
-- 0003_grants.sql
-- Hak akses (GRANT) level Postgres untuk schema `public` agar role Supabase
-- (`anon`, `authenticated`, `service_role`) dapat mengakses tabel/sequence/fungsi
-- sesuai kebijakan RLS pada `0002_rls_policies.sql`.
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Service role memiliki akses penuh ke seluruh tabel, sequence, dan fungsi di `public`
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;

-- Authenticated user mengakses tabel sesuai batasan RLS pada 0002_rls_policies.sql
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Anon (pengunjung) hanya diberi SELECT pada tabel konten publik (RLS tetap menyaring baris)
GRANT SELECT ON TABLE
  public.periode,
  public.jabatan,
  public.artikel,
  public.agenda,
  public.album,
  public.foto,
  public.dokumen
TO anon;

-- Pastikan tabel & sequence baru di masa depan otomatis mewarisi hak akses untuk service_role & authenticated
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO authenticated;
