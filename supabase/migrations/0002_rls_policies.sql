-- ============================================================================
-- 0002_rls_policies.sql
-- Row Level Security (RLS) untuk seluruh tabel & Storage sesuai PRD.md
-- Urutan eksekusi: jalankan SETELAH 0001_schema.sql.
--
-- 4 Peran sesuai PRD:
--   1. Pengunjung   -> role Postgres `anon` (tanpa login)
--   2. Penulis      -> `profiles.peran = 'penulis'` (status_aktif = true)
--   3. Admin konten -> `profiles.peran = 'admin_konten'` (status_aktif = true)
--   4. Super admin  -> `profiles.peran = 'super_admin'` (status_aktif = true)
-- ============================================================================

-- 1. Aktifkan RLS pada semua tabel di schema `public`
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

-- 3. Fungsi helper peran (SECURITY DEFINER agar bebas rekursi RLS)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.peran
  FROM public.profiles p
  WHERE p.id = (select auth.uid())
    AND p.status_aktif = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.current_user_role() = 'super_admin', false);
$$;

CREATE OR REPLACE FUNCTION public.is_admin_konten_or_above()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.current_user_role() IN ('admin_konten', 'super_admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.current_user_role() IN ('penulis', 'admin_konten', 'super_admin'), false);
$$;

-- ============================================================================
-- 4. Kebijakan RLS per Tabel
-- ============================================================================

-- 4.1 `profiles`
-- - User dapat melihat & mengedit profilnya sendiri (kecuali `peran` & `status_aktif`
--   yang dikunci oleh trigger `trg_profiles_protect_role`).
-- - Super admin dapat mengelola semua profil.
DROP POLICY IF EXISTS "Profiles select own or super_admin" ON public.profiles;
CREATE POLICY "Profiles select own or super_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = (select auth.uid()) OR public.is_super_admin());

DROP POLICY IF EXISTS "Profiles insert super_admin only" ON public.profiles;
CREATE POLICY "Profiles insert super_admin only"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Profiles update own or super_admin" ON public.profiles;
CREATE POLICY "Profiles update own or super_admin"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((id = (select auth.uid()) AND status_aktif = true) OR public.is_super_admin())
  WITH CHECK ((id = (select auth.uid()) AND status_aktif = true) OR public.is_super_admin());

DROP POLICY IF EXISTS "Profiles delete super_admin only" ON public.profiles;
CREATE POLICY "Profiles delete super_admin only"
  ON public.profiles
  FOR DELETE
  TO authenticated
  USING (public.is_super_admin());

-- 4.2 `anggota` (Database Kader & Alumni)
-- - HANYA `super_admin` yang boleh membaca/menambah/mengubah/menghapus.
-- - Tidak ada akses untuk `anon`, `penulis`, maupun `admin_konten`.
DROP POLICY IF EXISTS "Anggota super_admin only" ON public.anggota;
CREATE POLICY "Anggota super_admin only"
  ON public.anggota
  FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 4.3 `periode` & `jabatan` (Halaman Struktur Publik)
-- - Pengunjung & user login bisa membaca struktur (nama & foto pengurus di `jabatan`).
-- - Hanya `admin_konten` dan `super_admin` yang bisa mengelola.
DROP POLICY IF EXISTS "Periode public read" ON public.periode;
CREATE POLICY "Periode public read"
  ON public.periode
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Periode admin write" ON public.periode;
CREATE POLICY "Periode admin write"
  ON public.periode
  FOR ALL
  TO authenticated
  USING (public.is_admin_konten_or_above())
  WITH CHECK (public.is_admin_konten_or_above());

DROP POLICY IF EXISTS "Jabatan public read" ON public.jabatan;
CREATE POLICY "Jabatan public read"
  ON public.jabatan
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Jabatan admin write" ON public.jabatan;
CREATE POLICY "Jabatan admin write"
  ON public.jabatan
  FOR ALL
  TO authenticated
  USING (public.is_admin_konten_or_above())
  WITH CHECK (public.is_admin_konten_or_above());

-- 4.4 `artikel`
-- - Pengunjung (`anon`) hanya membaca artikel berstatus 'terbit'.
-- - Penulis hanya bisa membaca, membuat, mengedit, dan menghapus DRAF miliknya sendiri
--   (tidak bisa mengubah status ke 'terbit' atau mengisi `tanggal_terbit`).
-- - Admin konten & Super admin memiliki akses penuh (termasuk menerbitkan).
DROP POLICY IF EXISTS "Artikel anon read published" ON public.artikel;
CREATE POLICY "Artikel anon read published"
  ON public.artikel
  FOR SELECT
  TO anon
  USING (status = 'terbit');

DROP POLICY IF EXISTS "Artikel authenticated read" ON public.artikel;
CREATE POLICY "Artikel authenticated read"
  ON public.artikel
  FOR SELECT
  TO authenticated
  USING (
    status = 'terbit'
    OR (public.is_active_staff() AND penulis_id = (select auth.uid()))
    OR public.is_admin_konten_or_above()
  );

DROP POLICY IF EXISTS "Artikel penulis insert own draft" ON public.artikel;
CREATE POLICY "Artikel penulis insert own draft"
  ON public.artikel
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.current_user_role() = 'penulis'
    AND penulis_id = (select auth.uid())
    AND status = 'draf'
    AND tanggal_terbit IS NULL
  );

DROP POLICY IF EXISTS "Artikel penulis update own draft" ON public.artikel;
CREATE POLICY "Artikel penulis update own draft"
  ON public.artikel
  FOR UPDATE
  TO authenticated
  USING (
    public.current_user_role() = 'penulis'
    AND penulis_id = (select auth.uid())
    AND status = 'draf'
  )
  WITH CHECK (
    public.current_user_role() = 'penulis'
    AND penulis_id = (select auth.uid())
    AND status = 'draf'
    AND tanggal_terbit IS NULL
  );

DROP POLICY IF EXISTS "Artikel penulis delete own draft" ON public.artikel;
CREATE POLICY "Artikel penulis delete own draft"
  ON public.artikel
  FOR DELETE
  TO authenticated
  USING (
    public.current_user_role() = 'penulis'
    AND penulis_id = (select auth.uid())
    AND status = 'draf'
  );

DROP POLICY IF EXISTS "Artikel admin full access" ON public.artikel;
CREATE POLICY "Artikel admin full access"
  ON public.artikel
  FOR ALL
  TO authenticated
  USING (public.is_admin_konten_or_above())
  WITH CHECK (public.is_admin_konten_or_above());

-- 4.5 `agenda`
-- - Publik bisa membaca; `admin_konten` & `super_admin` bisa mengelola.
DROP POLICY IF EXISTS "Agenda public read" ON public.agenda;
CREATE POLICY "Agenda public read"
  ON public.agenda
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Agenda admin write" ON public.agenda;
CREATE POLICY "Agenda admin write"
  ON public.agenda
  FOR ALL
  TO authenticated
  USING (public.is_admin_konten_or_above())
  WITH CHECK (public.is_admin_konten_or_above());

-- 4.6 `album` & `foto` (Galeri)
-- - Publik bisa membaca; `admin_konten` & `super_admin` bisa mengelola.
DROP POLICY IF EXISTS "Album public read" ON public.album;
CREATE POLICY "Album public read"
  ON public.album
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Album admin write" ON public.album;
CREATE POLICY "Album admin write"
  ON public.album
  FOR ALL
  TO authenticated
  USING (public.is_admin_konten_or_above())
  WITH CHECK (public.is_admin_konten_or_above());

DROP POLICY IF EXISTS "Foto public read" ON public.foto;
CREATE POLICY "Foto public read"
  ON public.foto
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Foto admin write" ON public.foto;
CREATE POLICY "Foto admin write"
  ON public.foto
  FOR ALL
  TO authenticated
  USING (public.is_admin_konten_or_above())
  WITH CHECK (public.is_admin_konten_or_above());

-- 4.7 `dokumen` (Unduhan)
-- - Pengunjung (`anon`) hanya membaca dokumen dengan visibilitas = 'publik'.
-- - Staf aktif (`penulis`, `admin_konten`, `super_admin`) dapat membaca dokumen 'internal'.
-- - `admin_konten` & `super_admin` mengelola semua dokumen.
DROP POLICY IF EXISTS "Dokumen anon read public" ON public.dokumen;
CREATE POLICY "Dokumen anon read public"
  ON public.dokumen
  FOR SELECT
  TO anon
  USING (visibilitas = 'publik');

DROP POLICY IF EXISTS "Dokumen authenticated read" ON public.dokumen;
CREATE POLICY "Dokumen authenticated read"
  ON public.dokumen
  FOR SELECT
  TO authenticated
  USING (visibilitas = 'publik' OR public.is_active_staff());

DROP POLICY IF EXISTS "Dokumen admin write" ON public.dokumen;
CREATE POLICY "Dokumen admin write"
  ON public.dokumen
  FOR ALL
  TO authenticated
  USING (public.is_admin_konten_or_above())
  WITH CHECK (public.is_admin_konten_or_above());

-- ============================================================================
-- 5. Kebijakan RLS Supabase Storage (`storage.objects`)
-- ============================================================================

-- Pengunjung hanya bisa membaca berkas di bucket publik
DROP POLICY IF EXISTS "Storage public buckets read" ON storage.objects;
CREATE POLICY "Storage public buckets read"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id IN ('artikel-sampul', 'galeri', 'pengurus-foto', 'dokumen-publik'));

-- Staf aktif bisa membaca berkas di bucket `dokumen-internal`
DROP POLICY IF EXISTS "Storage internal docs staff read" ON storage.objects;
CREATE POLICY "Storage internal docs staff read"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'dokumen-internal' AND public.is_active_staff());

-- Penulis boleh mengunggah/mengubah/menghapus sampul artikel di folder UID miliknya sendiri
DROP POLICY IF EXISTS "Storage penulis manage own artikel-sampul" ON storage.objects;
CREATE POLICY "Storage penulis manage own artikel-sampul"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id = 'artikel-sampul'
    AND public.current_user_role() = 'penulis'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'artikel-sampul'
    AND public.current_user_role() = 'penulis'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Admin konten & Super admin memiliki akses penuh ke seluruh bucket media & dokumen
DROP POLICY IF EXISTS "Storage admin full access" ON storage.objects;
CREATE POLICY "Storage admin full access"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id IN ('artikel-sampul', 'galeri', 'pengurus-foto', 'dokumen-publik', 'dokumen-internal')
    AND public.is_admin_konten_or_above()
  )
  WITH CHECK (
    bucket_id IN ('artikel-sampul', 'galeri', 'pengurus-foto', 'dokumen-publik', 'dokumen-internal')
    AND public.is_admin_konten_or_above()
  );
