-- ============================================================================
-- 0004_tahap3_agenda_galeri_unduhan.sql
-- Penambahan kolom, indeks, batasan bucket Storage, dan pengetatan RLS
-- untuk Tahap 3 PRD (Agenda, Galeri, Unduhan). Idempoten & aman dijalankan ulang.
-- ============================================================================

-- 1. Penambahan kolom & indeks pada `public.agenda`
ALTER TABLE public.agenda
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS poster_url text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'draf';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'agenda_status_check'
  ) THEN
    ALTER TABLE public.agenda
      ADD CONSTRAINT agenda_status_check CHECK (status IN ('draf', 'terbit'));
  END IF;
END $$;

UPDATE public.agenda SET slug = id::text WHERE slug IS NULL;
ALTER TABLE public.agenda ALTER COLUMN slug SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_agenda_slug_unique ON public.agenda (slug);
CREATE INDEX IF NOT EXISTS idx_agenda_status_waktu ON public.agenda (status, waktu DESC);

-- 2. Penambahan kolom & indeks pada `public.album`
ALTER TABLE public.album
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS sampul_url text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'draf';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'album_status_check'
  ) THEN
    ALTER TABLE public.album
      ADD CONSTRAINT album_status_check CHECK (status IN ('draf', 'terbit'));
  END IF;
END $$;

UPDATE public.album SET slug = id::text WHERE slug IS NULL;
ALTER TABLE public.album ALTER COLUMN slug SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_album_slug_unique ON public.album (slug);
CREATE INDEX IF NOT EXISTS idx_album_status_tanggal ON public.album (status, tanggal DESC);

-- 3. Penambahan kolom & indeks pada `public.dokumen`
ALTER TABLE public.dokumen
  ADD COLUMN IF NOT EXISTS deskripsi text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tipe_file text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ukuran_file bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'draf';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'dokumen_status_check'
  ) THEN
    ALTER TABLE public.dokumen
      ADD CONSTRAINT dokumen_status_check CHECK (status IN ('draf', 'terbit'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_dokumen_status_visibilitas
  ON public.dokumen (status, visibilitas, created_at DESC);

-- 4. Bucket Storage `agenda-poster` + batas ukuran & tipe MIME untuk bucket terkait
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'agenda-poster',
    'agenda-poster',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id IN ('galeri', 'artikel-sampul', 'pengurus-foto');

UPDATE storage.buckets
SET file_size_limit = 10485760,
    allowed_mime_types = ARRAY[
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
WHERE id IN ('dokumen-publik', 'dokumen-internal');

-- 5. Pengetatan kebijakan RLS agar publik hanya membaca item berstatus `terbit`
-- 5.1 `agenda`
DROP POLICY IF EXISTS "Agenda public read" ON public.agenda;
CREATE POLICY "Agenda public read"
  ON public.agenda
  FOR SELECT
  TO anon
  USING (status = 'terbit');

DROP POLICY IF EXISTS "Agenda authenticated read" ON public.agenda;
CREATE POLICY "Agenda authenticated read"
  ON public.agenda
  FOR SELECT
  TO authenticated
  USING (status = 'terbit' OR public.is_admin_konten_or_above());

-- 5.2 `album` & `foto`
DROP POLICY IF EXISTS "Album public read" ON public.album;
CREATE POLICY "Album public read"
  ON public.album
  FOR SELECT
  TO anon
  USING (status = 'terbit');

DROP POLICY IF EXISTS "Album authenticated read" ON public.album;
CREATE POLICY "Album authenticated read"
  ON public.album
  FOR SELECT
  TO authenticated
  USING (status = 'terbit' OR public.is_admin_konten_or_above());

DROP POLICY IF EXISTS "Foto public read" ON public.foto;
CREATE POLICY "Foto public read"
  ON public.foto
  FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.album a
      WHERE a.id = album_id AND a.status = 'terbit'
    )
  );

DROP POLICY IF EXISTS "Foto authenticated read" ON public.foto;
CREATE POLICY "Foto authenticated read"
  ON public.foto
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_konten_or_above()
    OR EXISTS (
      SELECT 1 FROM public.album a
      WHERE a.id = album_id AND a.status = 'terbit'
    )
  );

-- 5.3 `dokumen`
DROP POLICY IF EXISTS "Dokumen anon read public" ON public.dokumen;
CREATE POLICY "Dokumen anon read public"
  ON public.dokumen
  FOR SELECT
  TO anon
  USING (status = 'terbit' AND visibilitas = 'publik');

DROP POLICY IF EXISTS "Dokumen authenticated read" ON public.dokumen;
CREATE POLICY "Dokumen authenticated read"
  ON public.dokumen
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_konten_or_above()
    OR (status = 'terbit' AND (visibilitas = 'publik' OR public.is_active_staff()))
  );

-- 5.4 Storage `storage.objects` (tambahkan `agenda-poster`)
DROP POLICY IF EXISTS "Storage public buckets read" ON storage.objects;
CREATE POLICY "Storage public buckets read"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id IN ('artikel-sampul', 'galeri', 'pengurus-foto', 'dokumen-publik', 'agenda-poster'));

DROP POLICY IF EXISTS "Storage admin full access" ON storage.objects;
CREATE POLICY "Storage admin full access"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id IN ('artikel-sampul', 'galeri', 'pengurus-foto', 'dokumen-publik', 'dokumen-internal', 'agenda-poster')
    AND public.is_admin_konten_or_above()
  )
  WITH CHECK (
    bucket_id IN ('artikel-sampul', 'galeri', 'pengurus-foto', 'dokumen-publik', 'dokumen-internal', 'agenda-poster')
    AND public.is_admin_konten_or_above()
  );
