# Panduan Otomasi — Website HMI Komisariat Unbaja

Terakhir diperbarui: 9 Desember 2026
Pendamping: `HANDOFF.md`, `PRD.md`

Dokumen ini menjelaskan infrastruktur otomasi yang baru ditambahkan ke project:
CI/CD, pengujian otomatis, migrasi database otomatis, dan backup terjadwal.
Setelah diatur sekali, setiap perubahan kode terverifikasi dan ter-deploy
tanpa langkah manual, dan serah terima antar kepengurusan jauh lebih aman.

---

## 1. Ringkasan apa yang ditambahkan

| Komponen | File | Fungsi |
| --- | --- | --- |
| CI pipeline | `.github/workflows/ci.yml` | Typecheck + unit test + build produksi pada setiap PR & push ke main; uji RLS dan smoke E2E berjalan otomatis bila secrets sudah diisi |
| Migrasi otomatis | `.github/workflows/migrasi.yml` | `supabase db push` setiap ada perubahan di `supabase/migrations/` pada main |
| Backup terjadwal | `.github/workflows/backup.yml` | `pg_dump` schema public setiap hari 03:00 WIB, disimpan sebagai artifact privat 30 hari |
| Dependabot | `.github/dependabot.yml` | Update paket npm & GitHub Actions mingguan (Senin) |
| Unit test | `tests/unit/` | Uji `getSafeNextPath` (anti open-redirect) dan helper CSV (anti formula injection, BOM, parser) |
| Uji RLS otomatis | `tests/rls/rls.test.ts` | Seluruh skenario uji RLS dari HANDOFF, bisa diulang kapan pun; user & data uji dibuat lalu dihapus bersih otomatis |
| Smoke E2E | `tests/e2e/smoke.spec.ts` | Halaman publik 200, proteksi `/admin`, sitemap, 404 slug tak ada |
| Contoh env | `.env.example` | Daftar semua variabel lingkungan beserta penjelasannya |

Skrip npm baru:

```bash
npm run typecheck    # tsc --noEmit
npm test             # unit test + uji RLS (RLS dilewati tanpa env Supabase)
npm run test:unit    # hanya unit test
npm run test:rls     # hanya uji RLS (butuh Supabase asli + service_role key)
npm run test:e2e     # smoke test (butuh env Supabase agar halaman dirender)
npm run build:webpack  # next build --webpack (untuk lingkungan sandbox/Windows)
```

## 2. Secrets yang perlu diatur (sekali saja)

GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:

| Nama secret | Nilai | Dipakai oleh |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase (sudah ada di `.env.local`) | CI uji RLS & E2E, build |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Anon key project | CI uji RLS & E2E, build |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (Dashboard Supabase → Settings → API) | CI uji RLS |
| `SUPABASE_ACCESS_TOKEN` | Personal access token (Dashboard Supabase → Account → Access Tokens) | Workflow migrasi |
| `SUPABASE_PROJECT_ID` | Project ref, mis. `toksefacbcepsgzxejgw` | Workflow migrasi |
| `SUPABASE_DB_PASSWORD` | Kata sandi database project | Workflow migrasi |
| `SUPABASE_DB_URL` | `postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres` | Workflow backup |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Site key Turnstile | CI E2E (opsional) |

> Penting: secret diisi di GitHub, **bukan** di dalam kode. Service role key
> hanya dibaca oleh GitHub Actions saat menjalankan uji RLS — tidak pernah
> dikirim ke client maupun disimpan di repo.

Selama secrets belum diisi, CI tetap hijau: job RLS/E2E otomatis dilewati
dengan pesan penjelas, dan job `kualitas` (typecheck + unit + build) tetap
berjalan penuh. Tidak ada alasan lagi untuk merge tanpa verifikasi.

## 3. Cara kerja tiap workflow

### 3.1 CI (`ci.yml`) — berjalan di setiap PR dan push ke `main`

1. **kualitas**: `npm ci` → `tsc --noEmit` → unit test → `next build --webpack`
   (webpack sesuai catatan HANDOFF soal Turbopack di lingkungan sandbox/Windows).
2. **uji-rls**: menjalankan `npm run test:rls` terhadap Supabase produksi.
   Suite membuat 4 user uji sementara (penulis aktif, penulis nonaktif,
   admin konten, super admin), memverifikasi semua kebijakan RLS penting
   (blokir eskalasi peran/status, blokir penulis menerbitkan, anon hanya
   melihat item `terbit`, `anggota` & `log_akses_anggota` hanya super admin,
   dokumen `internal` tersembunyi dari anon, bucket `dokumen-internal` terkunci),
   lalu **menghapus seluruh user & data uji** di `afterAll` — bahkan bila
   ada asersi yang gagal. Semua data uji memakai prefiks `__rlstest_` dan
   tidak pernah menyentuh data asli.
3. **uji-e2e**: menyalakan `npm run dev` lalu memeriksa halaman publik,
   redirect `/admin` → `/login`, `/sitemap.xml`, dan 404 slug tak ada.
   Memakai request API (tanpa browser) sehingga cepat dan ringan.

### 3.2 Migrasi (`migrasi.yml`) — berjalan saat `supabase/migrations/**` berubah di main

`supabase link` → `migration list` (sebelum) → `db push` → `migration list`
(sesudah). Idempoten; urutan dan status selalu terlihat di log Actions.
Untuk menjalankan manual: tab **Actions → Migrasi Database → Run workflow**.

### 3.3 Backup (`backup.yml`) — berjalan otomatis setiap hari 03:00 WIB

`pg_dump --schema=public` (semua tabel: profiles, anggota, artikel, periode,
jabatan, agenda, album, foto, dokumen, log_akses_anggota) → di-gzip →
diunggah sebagai **artifact privat** dengan retensi 30 hari.

- Unduh artifact rutin (tab Actions → run → Artifacts) ke penyimpanan aman
  komisariat, lalu biarkan kedaluwarsa dari GitHub.
- Artifact repo privat hanya bisa diunduh member repo, tetapi isinya data
  pribadi kader (UU PDP) — jangan pernah menjadikan repo publik.
- Bisa dipicu manual kapan pun lewat **Actions → Backup Database → Run workflow**.

### 3.4 Dependabot (`dependabot.yml`)

Setiap Senin 10:00 WIB membuka PR update npm (minor/patch digabung satu PR)
dan update GitHub Actions. Review & merge sesuai kebutuhan; security patch
patut diprioritaskan.

## 4. Perubahan kecil pada kode aplikasi

Satu-satunya perubahan kode aplikasi: `src/app/sitemap.ts`.

- Sitemap kini dihasilkan **saat request** (`force-dynamic`), bukan saat
  build — konten terbit baru langsung masuk sitemap tanpa redeploy.
- Query Supabase dibungkus try/catch: bila database sedang down, sitemap
  tetap dirilis dengan rute statis (tidak lagi membuat build gagal).
  Perubahan ini juga yang membuat build CI lulus tanpa env Supabase live.

## 5. Checklist penerapan

1. [ ] Merge/push perubahan ini ke `main`.
2. [ ] Isi 8 secrets di GitHub (Bagian 2).
3. [ ] Buka tab **Actions**, pastikan run CI hijau dan job `uji-rls` benar-benar
       berjalan (bukan dilewati).
4. [ ] Jalankan **Migrasi Database** manual sekali untuk memastikan link & push berjalan.
5. [ ] Jalankan **Backup Database** manual sekali, unduh artifact, simpan.
6. [ ] Aktifkan Branch protection (Settings → Branches → Add rule untuk `main`):
       require CI `kualitas` lulus sebelum merge — mencegah pengurus baru
       merusak produksi tanpa sengaja.
7. [ ] (Opsional) Monitoring uptime gratis (UptimeRobot) untuk `/` dan `/login`.

## 6. Catatan

- Uji RLS di CI berjalan terhadap **Supabase produksi** dengan user/data uji
  sementara yang dibersihkan otomatis — pola yang sama dengan uji RLS manual
  Tahap 1-4 di HANDOFF, tetapi kini bisa diulang setiap commit.
  Bila nantinya ada staging Supabase, arahkan secrets CI ke staging.
- Cron "arsip agenda otomatis" (F4 PRD) **tidak diperlukan**: halaman
  `/agenda` sudah memisahkan "Kegiatan Mendatang" dan "Arsip Lampau" berdasar
  `waktu` saat render (lihat `src/app/agenda/page.tsx`), sehingga pemindahan
  ke arsip sudah terjadi otomatis tanpa cron.
- `npm run build` (Turbopack) tetap bisa gagal di lingkungan sandbox/Windows
  (`connect EACCES 127.0.0.1`); CI GitHub Actions berjalan di Linux normal
  dan memakai `--webpack` untuk konsistensi.
