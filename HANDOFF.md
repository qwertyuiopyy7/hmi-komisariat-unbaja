# HANDOFF

Terakhir diperbarui: 2026-12-08

## Tujuan Project

Berdasarkan `PRD.md` (Versi 1.0 draf), project ini adalah **Website Resmi HMI Komisariat Universitas Banten Jaya (Unbaja)** sebagai:
- Pusat profil organisasi (sejarah, visi, misi, struktur pengurus per periode) yang mudah ditemukan mahasiswa dan publik.
- Wadah publikasi berita dan artikel kader serta arsip kegiatan (agenda, galeri, unduhan).
- Database kader dan alumni yang aman dan berkelanjutan (khusus akses `super_admin`) serta memudahkan serah terima antar kepengurusan.

## Teknologi yang Dipakai

- **Framework**: Next.js `^16.5.1` (App Router, `src/` directory, `proxy.ts`)
- **UI & Styling**: React `^19.3.1`, Tailwind CSS `^4.3.5` (`@tailwindcss/postcss`)
- **Bahasa**: TypeScript `^7.0.2` (`strict: true`)
- **Backend / Auth**: Supabase (`@supabase/supabase-js` `^2.120.0`, `@supabase/ssr` `^0.12.7`)
- **Anti-bot**: Cloudflare Turnstile (`@marsidev/react-turnstile` `^1.6.4`) pada form login & lupa password
- **Package Manager**: npm (`package.json`, `package-lock.json`)
- **Target Hosting**: Vercel (sesuai `PRD.md`)

## Yang Sudah Selesai

- Perbaikan `NEXT_PUBLIC_SUPABASE_URL` di `.env.local` dan penyimpanan `SUPABASE_SERVICE_ROLE_KEY` (tidak di-commit, `.env*` tercantum di `.gitignore`).
- Inisialisasi Git (`.git/`) dan Next.js App Router + TypeScript + Tailwind CSS langsung di root folder.
- Dokumentasi spesifikasi awal di `PRD.md` (Versi 1.0 draf).
- Implementasi utilitas `@supabase/ssr` dan autentikasi (F1 di `PRD.md`):
  - Browser client (`src/utils/supabase/client.ts`), Server client (`src/utils/supabase/server.ts`), dan helper `getSafeNextPath` (`src/utils/auth/safe-next.ts`).
  - Session refresh proxy helper menggunakan `getClaims()` dan proteksi awal `/admin` → `/login?next=...` (`src/utils/supabase/proxy.ts` + `src/proxy.ts`).
  - Server Actions autentikasi (`src/app/auth/actions.ts`): `loginAction`, `forgotPasswordAction` (anti-enumerasi akun + peringatan cek folder Spam/Junk), `resetPasswordAction` (min. 8 karakter), dan `logoutAction`.
  - Halaman autentikasi Bahasa Indonesia: `/login`, `/lupa-password`, `/reset-password`, `/auth/auth-code-error`, serta route handler `/auth/confirm`.
- Custom SMTP (Brevo) sudah dikonfigurasi di Supabase Dashboard (memakai sender Gmail, sehingga pengguna diingatkan untuk mengecek folder Spam/Junk).
- Proteksi rute admin (`src/app/admin/layout.tsx` & `src/app/admin/page.tsx`).
- Migrasi database (`0001_schema.sql`, `0002_rls_policies.sql`, dan `0003_grants.sql`) **sudah ter-push** ke project produksi `toksefacbcepsgzxejgw`.
- Konfigurasi Auth di `supabase/config.jsonc` (`enable_signup: false`, `site_url` ke domain Vercel, `additional_redirect_urls` mencakup `/auth/confirm` produksi & `localhost:3000`, serta template email `supabase/templates/recovery.html`) **sudah ter-push** ke produksi tanpa menimpa konfigurasi SMTP Brevo di Dashboard.
- Sinkronisasi Git & GitHub: perubahan sudah di-commit dan di-push ke `origin/main` (`https://github.com/qwertyuiopyy7/hmi-komisariat-unbaja`).
- Akun `super_admin` pertama (`raihankikkii@gmail.com` / `Hakikii`) **sudah dibuat** dan aktif di `public.profiles`.
- Verifikasi & uji otomatis lulus:
  - Login `super_admin` (`signInWithPassword`) dan cek `profiles` (`peran = 'super_admin'`, `status_aktif = true`).
  - Uji RLS: blokir eskalasi peran/status `penulis`, blokir tulis konten untuk user `status_aktif = false`, akses `anon` hanya artikel `terbit`, tabel `anggota` hanya bisa dibaca `super_admin`, serta pembersihan seluruh user & data uji.
  - Uji `npm run dev` + `curl`: `/admin` tanpa login redirect `307` ke `/login?next=%2Fadmin`; `/login` mengembalikan `200`.
  - `npx tsc --noEmit` dan `npx next build --webpack` lulus tanpa error.
- Alur lupa kata sandi via email (`/lupa-password` → email Brevo SMTP → `/auth/confirm` → `/reset-password`) sudah diuji dan berjalan lancar.
- Proteksi Cloudflare Turnstile pada form auth publik (`/login` & `/lupa-password`):
  - Komponen widget client (`src/components/turnstile-widget.tsx`) memakai `@marsidev/react-turnstile`; tidak dirender bila `NEXT_PUBLIC_TURNSTILE_SITE_KEY` belum diatur.
  - Verifikasi sisi server ke endpoint `siteverify` (`src/utils/auth/turnstile.ts`) dipasang di `loginAction` & `forgotPasswordAction`; dilewati otomatis bila `TURNSTILE_SECRET_KEY` belum diatur.
  - Token Turnstile sekali pakai: widget dimuat ulang setiap upaya kirim form; `/reset-password` tidak diberi Turnstile karena sudah dijaga token email (verifikasi OTP).
  - `.env.local` lokal memakai kunci uji Cloudflare (selalu lulus) sampai kunci asli dipasang di Vercel.
- Tahap 1 `PRD.md` (desain UI & halaman publik):
  - Komponen navigasi publik (`src/components/public-header.tsx`, `src/components/public-footer.tsx`).
  - Beranda (`src/app/page.tsx`): sambutan, berita & artikel terbit terbaru, agenda terdekat, dan pilar komisariat.
  - Profil (`src/app/profil/page.tsx`): sejarah, visi, misi, tujuan HMI, dan kontak resmi.
  - Struktur Pengurus (`src/app/struktur/page.tsx`): susunan pengurus & bidang per periode langsung dari `public.periode` dan `public.jabatan` (tanpa mengakses `anggota`).
- Tahap 2 `PRD.md` (Berita & Artikel):
  - Halaman publik daftar berita/artikel (`src/app/berita/page.tsx`) dengan filter kategori & pencarian serta halaman detail (`src/app/berita/[slug]/page.tsx`).
  - Manajemen artikel di dasbor admin (`src/app/admin/artikel/page.tsx`, `baru/page.tsx`, `[id]/edit/page.tsx`, `artikel-form.tsx`, `actions.ts`) dengan pembatasan peran (`penulis` hanya kelola draf miliknya sendiri; `admin_konten` & `super_admin` dapat menerbitkan dan mengelola semua artikel).
- Tahap 3 `PRD.md` (Agenda, Galeri, Unduhan):
  - Migrasi `supabase/migrations/0004_tahap3_agenda_galeri_unduhan.sql` (kolom `slug`, `status`, `poster_url`, `sampul_url`, `deskripsi`, `tipe_file`, `ukuran_file`, bucket `agenda-poster`, batas ukuran & tipe MIME Storage, serta pengetatan RLS `status = 'terbit'` untuk publik) **sudah ter-push** ke produksi (`migration list --remote` Local = Remote).
  - Halaman publik `/agenda`, `/agenda/[slug]`, `/galeri`, `/galeri/[slug]` (dengan lightbox ringan, `next/image`, `loading="lazy"`), `/unduhan`, `loading.tsx`, `error.tsx`, dan `sitemap.ts`.
  - CRUD admin `/admin/agenda`, `/admin/galeri` (multi-upload foto, urutan, sampul), `/admin/unduhan` (upload PDF/DOCX/XLSX ke `dokumen-publik`/`dokumen-internal`, hapus berkas lama otomatis) dengan validasi & cek peran server (`admin_konten`/`super_admin`).
  - Uji RLS Tahap 3 (DB + Storage) lulus: `anon` hanya melihat item `terbit` & dokumen `publik` (diblokir dari `dokumen-internal`), `penulis` & user nonaktif diblokir menulis agenda/galeri/dokumen, seluruh user/data/file uji terhapus bersih.
  - Uji `npm run dev` + `curl`: `/agenda`, `/galeri`, `/unduhan` (`200`), slug tak ada (`404`), `/admin/*` tanpa login (`307` ke `/login`).
  - `npx tsc --noEmit` dan `npx next build --webpack` lulus tanpa error.
- Tahap 4 `PRD.md` (Struktur/Periode & Database Kader/Alumni):
  - Migrasi `supabase/migrations/0005_tahap4_struktur_anggota.sql` (constraint rentang tahun `anggota`, indeks pencarian & pencegahan duplikat, `persetujuan_struktur`, relasi `jabatan.anggota_id` `ON DELETE SET NULL`, `ON DELETE RESTRICT` pada `jabatan.periode_id`, view publik `struktur_publik`, dan tabel audit `log_akses_anggota`) **sudah ter-push** ke produksi (`migration list --remote` Local = Remote `0001`–`0005`).
  - Halaman publik `/struktur` menggunakan view `struktur_publik` (hanya `tampil_publik = true`, tanpa kontak pribadi) dan `404` untuk periode yang tidak ada.
  - Manajemen Struktur/Periode (`/admin/struktur`): tambah periode baru tanpa menghapus arsip lama, tandai 1 periode aktif, kelola bidang/jabatan, pilih anggota dari database kader (khusus `super_admin`), tolak hapus periode yang masih memiliki jabatan.
  - Database Kader & Alumni (`/admin/anggota`, `noindex`, khusus `super_admin`): pencarian nama, filter angkatan/status/prodi, paginasi server, wajib `persetujuan_at` & `persetujuan_cara`, hapus atas permintaan anggota (UU PDP) yang menganonimkan relasi `jabatan`, ekspor CSV (UTF-8 BOM + anti-formula injection), impor CSV (validasi + pratinjau + konfirmasi transaksi + template), dan pencatatan `log_akses_anggota` (`lihat`, `ekspor`, `impor`, `hapus`).
  - Uji RLS Tahap 4 (data palsu & user uji sementara) lulus: hanya `super_admin` aktif yang bisa mengakses `anggota` & `log_akses_anggota`, view `struktur_publik` bebas kontak/ID anggota, ekspor CSV meng-escape sel berbahaya, seluruh user & data uji terhapus bersih.
  - Uji `npm run dev` + `curl`: `/struktur` (`200`), `/admin/anggota` & `/admin/struktur` tanpa login (`307` ke `/login?next=...`).
  - `npx tsc --noEmit` dan `npx next build --webpack` lulus tanpa error.

## Yang Sedang Dikerjakan

- Siap melanjutkan ke Tahap 5 `PRD.md` (uji coba menyeluruh, pengisian konten statis & awal, serta panduan admin). **Catatan penting: data kader asli baru boleh dimasukkan setelah uji RLS lulus dan penanggung jawab data ditetapkan.**

## File Penting dan Fungsinya

- `PRD.md` — Dokumen spesifikasi kebutuhan produk (tujuan, peran, halaman, fitur F1–F7, entitas data, keamanan, tahapan).
- `.env.local` — Variabel lingkungan Supabase & Cloudflare Turnstile (tidak di-commit).
- `package.json` — Daftar dependensi dan skrip Next.js (`dev`, `build`, `start`).
- `tsconfig.json` — Konfigurasi TypeScript dengan path alias `@/*` ke `./src/*`.
- `next.config.ts` — Konfigurasi Next.js.
- `postcss.config.mjs` — Konfigurasi PostCSS untuk Tailwind CSS v4.
- `.gitignore` — Aturan pengecualian Git (`node_modules`, `.next`, `.env*`, `/scripts/`, dll.).
- `src/app/layout.tsx` — Root layout aplikasi Next.js (`lang="id"`).
- `src/components/public-header.tsx` & `src/components/public-footer.tsx` — Header (responsif mobile) dan footer halaman publik.
- `src/app/page.tsx` — Halaman Beranda (sambutan, artikel terbit terbaru, agenda terdekat).
- `src/app/profil/page.tsx` — Halaman Profil organisasi (sejarah, visi, misi, tujuan, kontak).
- `src/app/struktur/page.tsx` — Halaman Struktur Pengurus per periode (`periode` & `jabatan`).
- `src/app/berita/page.tsx` & `src/app/berita/[slug]/page.tsx` — Halaman daftar (filter kategori & pencarian) serta detail berita/artikel terbit.
- `src/app/admin/artikel/*` — CRUD artikel di dasbor admin sesuai peran (`penulis` hanya draf sendiri; `admin_konten` & `super_admin` dapat menerbitkan).
- `src/app/agenda/*`, `src/app/galeri/*`, `src/app/unduhan/page.tsx`, `src/components/gallery-lightbox.tsx`, `src/app/sitemap.ts`, `src/app/loading.tsx`, `src/app/error.tsx` — Halaman publik Agenda, Galeri, Unduhan, SEO sitemap, serta boundary loading/error.
- `src/app/admin/agenda/*`, `src/app/admin/galeri/*`, `src/app/admin/unduhan/*`, `src/utils/admin/*`, `src/components/delete-confirm-button.tsx` — CRUD admin Agenda, Galeri (multi-upload), dan Unduhan dengan upload Storage tervalidasi.
- `supabase/migrations/0004_tahap3_agenda_galeri_unduhan.sql` — Migrasi skema, batas bucket Storage, dan pengetatan RLS Tahap 3 (sudah ter-push).
- `supabase/migrations/0005_tahap4_struktur_anggota.sql` — Penyempurnaan skema `anggota`/`periode`/`jabatan`, view `struktur_publik`, dan tabel audit `log_akses_anggota` (sudah ter-push).
- `src/app/admin/struktur/*` — Manajemen periode dan susunan jabatan pengurus.
- `src/app/admin/anggota/*` & `src/utils/admin/csv.ts` — Database kader & alumni khusus `super_admin` (`noindex`), UU PDP, ekspor/impor CSV, dan log audit.
- `src/app/globals.css` — Entry point stylesheet Tailwind CSS (`@import "tailwindcss";`).
- `src/utils/supabase/client.ts` — Helper `createBrowserClient` untuk Client Components.
- `src/utils/supabase/server.ts` — Helper `createServerClient` untuk Server Components, Server Actions, dan Route Handlers.
- `src/utils/supabase/proxy.ts` — Helper `updateSession` untuk memvalidasi JWT (`getClaims()`), menyegarkan cookie sesi, dan me-redirect `/admin` ke `/login?next=...` bila belum login.
- `src/proxy.ts` — Proxy Next.js 16 yang menjalankan `updateSession`.
- `src/utils/auth/safe-next.ts` — Sanitasi path redirect `next` agar hanya menerima path relatif internal.
- `src/utils/auth/turnstile.ts` — Verifikasi token Turnstile sisi server ke endpoint `siteverify` (dilewati otomatis bila `TURNSTILE_SECRET_KEY` belum diatur).
- `src/components/turnstile-widget.tsx` — Widget Turnstile (client) untuk form `/login` & `/lupa-password`; tersembunyi bila `NEXT_PUBLIC_TURNSTILE_SITE_KEY` belum diatur.
- `src/app/auth/actions.ts` — Server Actions `loginAction`, `forgotPasswordAction`, `resetPasswordAction`, dan `logoutAction`.
- `src/app/auth/confirm/route.ts` — Route Handler verifikasi `token_hash` & `type` via `verifyOtp()`.
- `src/app/auth/auth-code-error/page.tsx` — Halaman error saat tautan verifikasi tidak valid/kedaluwarsa.
- `src/app/login/page.tsx` & `src/app/login/login-form.tsx` — Halaman dan form masuk pengurus (tanpa halaman daftar).
- `src/app/lupa-password/page.tsx` & `src/app/lupa-password/forgot-password-form.tsx` — Halaman permintaan tautan atur ulang kata sandi.
- `src/app/reset-password/page.tsx` & `src/app/reset-password/reset-password-form.tsx` — Halaman atur ulang kata sandi baru (minimal 8 karakter).
- `src/app/admin/layout.tsx` — Layout Server Component yang memvalidasi status aktif & peran di `public.profiles`.
- `src/app/admin/page.tsx` — Placeholder dasbor admin (sapaan nama, peran, dan tombol keluar).
- `supabase/config.jsonc` — Konfigurasi project Supabase (`enable_signup: false`, `site_url`, `additional_redirect_urls`, dan referensi template recovery).
- `supabase/templates/recovery.html` — Template email atur ulang kata sandi Bahasa Indonesia dengan tautan `token_hash` ke `/auth/confirm`.
- `supabase/migrations/0001_schema.sql` — Skema tabel seluruh entitas `PRD.md`, trigger keamanan peran, dan bucket Storage (sudah ter-push).
- `supabase/migrations/0002_rls_policies.sql` — Aktivasi RLS dan kebijakan akses 4 peran (sudah ter-push).
- `supabase/migrations/0003_grants.sql` — Hak akses `GRANT` Postgres untuk role `anon`, `authenticated`, dan `service_role` pada schema `public` (sudah ter-push).
- `HANDOFF.md` — Dokumen status dan serah terima kondisi project terkini.

## Error atau Masalah yang Belum Beres

1. **Konten statis & data awal komisariat perlu dilengkapi (Bagian 13 `PRD.md`)**: Sejarah khusus Komisariat Unbaja, logo/warna, kontak resmi/media sosial, susunan pengurus periode aktif, dan penetapan penanggung jawab data kader/alumni.
2. **Tahap 5 `PRD.md` belum dilakukan**: Uji coba menyeluruh di produksi/Vercel, pengisian konten awal, dan panduan admin. **Data kader asli baru boleh dimasukkan setelah uji RLS lulus dan penanggung jawab data ditetapkan.**
3. **Turbopack build di lingkungan sandbox/Windows**: `npm run build` (Turbopack default) gagal dengan `connect EACCES 127.0.0.1` saat koneksi loopback antar-proses diblokir; gunakan `npx next build --webpack` untuk build lokal di lingkungan ini.

## Langkah Berikutnya

1. Tetapkan penanggung jawab data kader dan alumni sebelum memasukkan data kader asli (uji RLS sudah lulus).
2. Lengkapi materi konten profil komisariat (sejarah khusus, kontak, media sosial) dan data struktur pengurus periode aktif.
3. Pasang kunci Turnstile asli di Vercel (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET_KEY`) lalu redeploy; sementara verifikasi dilewati otomatis karena kunci belum ada di Vercel. Matikan juga **Vercel Deployment Protection** agar situs produksi dapat diakses publik.
4. Lanjutkan Tahap 5 `PRD.md` (uji coba menyeluruh, rilis final, dan panduan admin) bila diminta.
