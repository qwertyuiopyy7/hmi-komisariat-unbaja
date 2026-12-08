-- ============================================================================
-- 0005_tahap4_struktur_anggota.sql
-- Tahap 4 PRD: Penyempurnaan skema & RLS `anggota`, `periode`, `jabatan`,
-- view publik `struktur_publik`, dan tabel audit `log_akses_anggota`.
-- Idempoten & aman dijalankan ulang.
-- ============================================================================

-- 1. Penyempurnaan `public.anggota`
-- Catatan: Tidak ada kolom NIK di `public.anggota`.
ALTER TABLE public.anggota
  ADD COLUMN IF NOT EXISTS persetujuan_struktur boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'anggota_angkatan_range_check'
  ) THEN
    ALTER TABLE public.anggota
      ADD CONSTRAINT anggota_angkatan_range_check
      CHECK (angkatan IS NULL OR (angkatan >= 1947 AND angkatan <= 2100));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'anggota_tahun_lk1_range_check'
  ) THEN
    ALTER TABLE public.anggota
      ADD CONSTRAINT anggota_tahun_lk1_range_check
      CHECK (tahun_lk1 IS NULL OR (tahun_lk1 >= 1947 AND tahun_lk1 <= 2100));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_anggota_nama_lower
  ON public.anggota (lower(nama));

CREATE INDEX IF NOT EXISTS idx_anggota_prodi_lower
  ON public.anggota (lower(prodi));

CREATE UNIQUE INDEX IF NOT EXISTS idx_anggota_unique_identitas
  ON public.anggota (
    lower(trim(nama)),
    COALESCE(angkatan, 0),
    lower(trim(COALESCE(prodi, '')))
  );

CREATE UNIQUE INDEX IF NOT EXISTS idx_anggota_unique_kontak
  ON public.anggota (lower(trim(kontak)))
  WHERE kontak IS NOT NULL AND trim(kontak) <> '';

-- 2. Penyempurnaan `public.periode` & `public.jabatan`
-- Maksimal 1 periode aktif dalam satu waktu
CREATE UNIQUE INDEX IF NOT EXISTS idx_periode_single_active
  ON public.periode (is_aktif)
  WHERE is_aktif = true;

ALTER TABLE public.jabatan
  ADD COLUMN IF NOT EXISTS anggota_id uuid REFERENCES public.anggota(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS tampil_publik boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_jabatan_anggota_id
  ON public.jabatan (anggota_id);

-- Ubah FK `jabatan.periode_id` ke ON DELETE RESTRICT agar arsip periode yang
-- sudah memiliki jabatan tidak terhapus tanpa sengaja.
DO $$
DECLARE
  fk_name text;
BEGIN
  SELECT tc.constraint_name INTO fk_name
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
  WHERE tc.table_schema = 'public'
    AND tc.table_name = 'jabatan'
    AND tc.constraint_type = 'FOREIGN KEY'
    AND kcu.column_name = 'periode_id'
  LIMIT 1;

  IF fk_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.jabatan DROP CONSTRAINT %I;', fk_name);
  END IF;

  ALTER TABLE public.jabatan
    ADD CONSTRAINT jabatan_periode_id_fkey
    FOREIGN KEY (periode_id) REFERENCES public.periode(id) ON DELETE RESTRICT;
END $$;

-- Pengetatan RLS `jabatan`: pengunjung hanya melihat baris dengan `tampil_publik = true`
DROP POLICY IF EXISTS "Jabatan public read" ON public.jabatan;
CREATE POLICY "Jabatan public read"
  ON public.jabatan
  FOR SELECT
  TO anon
  USING (tampil_publik = true);

DROP POLICY IF EXISTS "Jabatan authenticated read" ON public.jabatan;
CREATE POLICY "Jabatan authenticated read"
  ON public.jabatan
  FOR SELECT
  TO authenticated
  USING (tampil_publik = true OR public.is_admin_konten_or_above());

-- View publik aman (hanya kolom aman, tanpa kontak pribadi atau `anggota_id`)
CREATE OR REPLACE VIEW public.struktur_publik
WITH (security_invoker = true) AS
SELECT
  j.id,
  j.periode_id,
  p.tahun_periode,
  p.nama_periode,
  p.is_aktif,
  j.bidang,
  j.jabatan,
  j.nama_pengurus,
  j.foto_url,
  j.urutan
FROM public.jabatan j
JOIN public.periode p ON p.id = j.periode_id
WHERE j.tampil_publik = true;

GRANT SELECT ON public.struktur_publik TO anon, authenticated;

-- 3. Tabel audit `public.log_akses_anggota` (tulis-saja untuk server/super_admin, baca hanya super_admin)
CREATE TABLE IF NOT EXISTS public.log_akses_anggota (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  aksi text NOT NULL CHECK (aksi IN ('lihat', 'ekspor', 'impor', 'hapus')),
  jumlah_baris integer NOT NULL DEFAULT 0 CHECK (jumlah_baris >= 0),
  keterangan text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_log_akses_anggota_created_at
  ON public.log_akses_anggota (created_at DESC);

ALTER TABLE public.log_akses_anggota ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Log akses anggota super_admin select" ON public.log_akses_anggota;
CREATE POLICY "Log akses anggota super_admin select"
  ON public.log_akses_anggota
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());

DROP POLICY IF EXISTS "Log akses anggota super_admin insert" ON public.log_akses_anggota;
CREATE POLICY "Log akses anggota super_admin insert"
  ON public.log_akses_anggota
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_super_admin()
    AND user_id = (select auth.uid())
  );

GRANT SELECT, INSERT ON TABLE public.log_akses_anggota TO authenticated;
GRANT ALL ON TABLE public.log_akses_anggota TO service_role;
