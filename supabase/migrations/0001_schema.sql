-- ============================================================================
-- 0001_schema.sql
-- Skema Database Website HMI Komisariat UNBAJA (diselaraskan dengan PRD.md)
-- Urutan eksekusi: jalankan file ini PERTAMA, lalu 0002_rls_policies.sql.
-- ============================================================================

-- 1. Fungsi utilitas timestamp `updated_at`
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. Entitas: User -> `public.profiles`
-- Terhubung 1:1 dengan `auth.users`.
-- Peran: 'penulis' | 'admin_konten' | 'super_admin'
-- (Peran 'pengunjung' direpresentasikan oleh role `anon` tanpa login.)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama text NOT NULL DEFAULT '',
  email text NOT NULL UNIQUE,
  peran text NOT NULL DEFAULT 'penulis'
    CHECK (peran IN ('penulis', 'admin_konten', 'super_admin')),
  status_aktif boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Trigger otomatis membuat baris `profiles` saat user baru dibuat di `auth.users`
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, nama, email, peran, status_aktif)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'nama', NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.email, ''),
    'penulis',
    true
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Trigger pengaman: user non-super_admin tidak dapat mengubah `peran` atau `status_aktif`
-- Catatan: pengecekan dilewati bila `auth.uid()` NULL (mis. eksekusi langsung dari SQL Editor / service_role).
CREATE OR REPLACE FUNCTION public.protect_profile_role_and_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller_id uuid := auth.uid();
  caller_is_super_admin boolean := false;
BEGIN
  -- Koneksi langsung (SQL Editor / migrasi): tidak ada klaim JWT → izinkan
  IF COALESCE(current_setting('request.jwt.claims', true), '') = '' THEN
    RETURN NEW;
  END IF;

  -- Proses backend dengan service_role → izinkan
  IF COALESCE(auth.jwt() ->> 'role', '') = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF caller_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = caller_id
      AND p.peran = 'super_admin'
      AND p.status_aktif = true
  ) INTO caller_is_super_admin;

  IF NOT caller_is_super_admin THEN
    IF NEW.peran IS DISTINCT FROM OLD.peran THEN
      RAISE EXCEPTION 'Anda tidak diizinkan mengubah peran sendiri.';
    END IF;
    IF NEW.status_aktif IS DISTINCT FROM OLD.status_aktif THEN
      RAISE EXCEPTION 'Anda tidak diizinkan mengubah status aktif.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_role ON public.profiles;
CREATE TRIGGER trg_profiles_protect_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_role_and_status();

-- 3. Entitas: Anggota (Database Kader & Alumni)
-- Hanya boleh diakses oleh `super_admin` (sesuai PRD Bagian 3 & 8; tanpa kolom NIK).
CREATE TABLE IF NOT EXISTS public.anggota (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL,
  angkatan integer,
  fakultas text,
  prodi text,
  tahun_lk1 integer,
  status text NOT NULL DEFAULT 'kader'
    CHECK (status IN ('kader', 'alumni')),
  kontak text,
  pekerjaan text,
  persetujuan_pdp boolean NOT NULL DEFAULT false,
  persetujuan_at timestamptz NOT NULL,
  persetujuan_cara text NOT NULL
    CHECK (persetujuan_cara IN ('formulir_online', 'formulir_kertas', 'lisan_tercatat')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_anggota_status_angkatan
  ON public.anggota (status, angkatan);

DROP TRIGGER IF EXISTS trg_anggota_updated_at ON public.anggota;
CREATE TRIGGER trg_anggota_updated_at
  BEFORE UPDATE ON public.anggota
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Entitas: Periode dan Jabatan (Struktur Pengurus Publik)
-- Nama dan foto pengurus disimpan langsung di `jabatan` agar halaman Struktur
-- publik tidak pernah menyentuh tabel `anggota`.
CREATE TABLE IF NOT EXISTS public.periode (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tahun_periode text NOT NULL UNIQUE,
  nama_periode text,
  is_aktif boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_periode_updated_at ON public.periode;
CREATE TRIGGER trg_periode_updated_at
  BEFORE UPDATE ON public.periode
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.jabatan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_id uuid NOT NULL REFERENCES public.periode(id) ON DELETE CASCADE,
  bidang text NOT NULL,
  jabatan text NOT NULL,
  nama_pengurus text NOT NULL,
  foto_url text,
  urutan integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jabatan_periode_urutan
  ON public.jabatan (periode_id, urutan);

DROP TRIGGER IF EXISTS trg_jabatan_updated_at ON public.jabatan;
CREATE TRIGGER trg_jabatan_updated_at
  BEFORE UPDATE ON public.jabatan
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 5. Entitas: Artikel (Berita & Artikel)
CREATE TABLE IF NOT EXISTS public.artikel (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  judul text NOT NULL,
  slug text NOT NULL UNIQUE,
  isi text NOT NULL DEFAULT '',
  kategori text NOT NULL DEFAULT 'berita',
  gambar_sampul text,
  penulis_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'draf'
    CHECK (status IN ('draf', 'terbit')),
  tanggal_terbit timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_artikel_status_tanggal
  ON public.artikel (status, tanggal_terbit DESC);
CREATE INDEX IF NOT EXISTS idx_artikel_penulis_id
  ON public.artikel (penulis_id);

DROP TRIGGER IF EXISTS trg_artikel_updated_at ON public.artikel;
CREATE TRIGGER trg_artikel_updated_at
  BEFORE UPDATE ON public.artikel
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6. Entitas: Agenda
CREATE TABLE IF NOT EXISTS public.agenda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  judul text NOT NULL,
  waktu timestamptz NOT NULL,
  tempat text NOT NULL DEFAULT '',
  deskripsi text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agenda_waktu
  ON public.agenda (waktu DESC);

DROP TRIGGER IF EXISTS trg_agenda_updated_at ON public.agenda;
CREATE TRIGGER trg_agenda_updated_at
  BEFORE UPDATE ON public.agenda
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 7. Entitas: Album dan Foto (Galeri)
CREATE TABLE IF NOT EXISTS public.album (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  judul text NOT NULL,
  tanggal date NOT NULL DEFAULT CURRENT_DATE,
  deskripsi text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_album_tanggal
  ON public.album (tanggal DESC);

DROP TRIGGER IF EXISTS trg_album_updated_at ON public.album;
CREATE TRIGGER trg_album_updated_at
  BEFORE UPDATE ON public.album
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.foto (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id uuid NOT NULL REFERENCES public.album(id) ON DELETE CASCADE,
  berkas_foto text NOT NULL,
  keterangan text,
  urutan integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_foto_album_urutan
  ON public.foto (album_id, urutan);

DROP TRIGGER IF EXISTS trg_foto_updated_at ON public.foto;
CREATE TRIGGER trg_foto_updated_at
  BEFORE UPDATE ON public.foto
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 8. Entitas: Dokumen (Unduhan Publik & Internal)
CREATE TABLE IF NOT EXISTS public.dokumen (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  judul text NOT NULL,
  berkas text NOT NULL,
  kategori text NOT NULL DEFAULT 'umum',
  visibilitas text NOT NULL DEFAULT 'publik'
    CHECK (visibilitas IN ('publik', 'internal')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dokumen_visibilitas
  ON public.dokumen (visibilitas, created_at DESC);

DROP TRIGGER IF EXISTS trg_dokumen_updated_at ON public.dokumen;
CREATE TRIGGER trg_dokumen_updated_at
  BEFORE UPDATE ON public.dokumen
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 9. Supabase Storage Buckets
-- Bucket publik: `artikel-sampul`, `galeri`, `pengurus-foto`, `dokumen-publik`
-- Bucket privat (memerlukan signed URL / authenticated + RLS): `dokumen-internal`
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('artikel-sampul', 'artikel-sampul', true),
  ('galeri', 'galeri', true),
  ('pengurus-foto', 'pengurus-foto', true),
  ('dokumen-publik', 'dokumen-publik', true),
  ('dokumen-internal', 'dokumen-internal', false)
ON CONFLICT (id) DO NOTHING;
