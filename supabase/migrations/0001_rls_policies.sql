-- ============================================================================
-- Supabase Row Level Security (RLS) Setup
-- Catatan: File PRD.md belum tersedia di repositori, sehingga kebijakan di bawah
-- mengaktifkan RLS untuk semua tabel di schema `public` dan membatasi akses
-- tabel `kader` dan `alumni` hanya untuk peran `super_admin`.
--
-- PENTING: Periksa nama tabel (`profiles`, `kader`, `alumni`) dan mekanisme
-- penentuan peran `super_admin` sebelum menjalankan SQL ini di Supabase SQL Editor.
-- ============================================================================

-- 1. Aktifkan RLS di semua tabel yang sudah ada pada schema `public`
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', r.tablename);
  END LOOP;
END $$;

-- 2. Event trigger agar tabel baru di schema `public` otomatis mengaktifkan RLS
CREATE OR REPLACE FUNCTION public.rls_auto_enable()
RETURNS event_trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  cmd RECORD;
BEGIN
  FOR cmd IN SELECT * FROM pg_event_trigger_ddl_commands()
  LOOP
    IF cmd.object_type = 'table' AND cmd.schema_name = 'public' THEN
      EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY;', cmd.object_identity);
      RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
    END IF;
  END LOOP;
END;
$$;

DROP EVENT TRIGGER IF EXISTS tr_rls_auto_enable;
CREATE EVENT TRIGGER tr_rls_auto_enable
ON ddl_command_end
WHEN TAG IN ('CREATE TABLE', 'CREATE TABLE AS')
EXECUTE FUNCTION public.rls_auto_enable();

-- 3. Helper function untuk memeriksa peran `super_admin`
-- Opsi A (aktif): cek `app_metadata.role` pada JWT user yang sedang login
-- Opsi B (alternatif jika memakai tabel `public.profiles`): sesuaikan query di dalam fungsi ini
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(
    ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'super_admin',
    false
  );
  -- Jika peran disimpan di tabel `public.profiles(id, role)`, gunakan query ini:
  -- SELECT EXISTS (
  --   SELECT 1
  --   FROM public.profiles
  --   WHERE id = (select auth.uid())
  --     AND role = 'super_admin'
  -- );
$$;

-- 4. Policy RLS untuk tabel `kader` (hanya `super_admin` untuk semua operasi)
DO $$
BEGIN
  IF to_regclass('public.kader') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Super admin full access on kader" ON public.kader;
    CREATE POLICY "Super admin full access on kader"
      ON public.kader
      FOR ALL
      TO authenticated
      USING (public.is_super_admin())
      WITH CHECK (public.is_super_admin());
  END IF;
END $$;

-- 5. Policy RLS untuk tabel `alumni` (hanya `super_admin` untuk semua operasi)
DO $$
BEGIN
  IF to_regclass('public.alumni') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Super admin full access on alumni" ON public.alumni;
    CREATE POLICY "Super admin full access on alumni"
      ON public.alumni
      FOR ALL
      TO authenticated
      USING (public.is_super_admin())
      WITH CHECK (public.is_super_admin());
  END IF;
END $$;
