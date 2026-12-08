# HANDOFF

Terakhir diperbarui: 2026-12-09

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
- Seluruh skrip sementara di `scripts/` sudah dihapus dan `git status` diverifikasi bebas secret.

## Yang Sedang Dikerjakan

- Siap melanjutkan ke uji manual alur lupa kata sandi via email dan pengembangan Tahap 1 PRD (halaman publik).

## File Penting dan Fungsinya

- `PRD.md` — Dokumen spesifikasi kebutuhan produk (tujuan, peran, halaman, fitur F1–F7, entitas data, keamanan, tahapan).
- `.env.local` — Variabel lingkungan Supabase (tidak di-commit).
- `package.json` — Daftar dependensi dan skrip Next.js (`dev`, `build`, `start`).
- `tsconfig.json` — Konfigurasi TypeScript dengan path alias `@/*` ke `./src/*`.
- `next.config.ts` — Konfigurasi Next.js.
- `postcss.config.mjs` — Konfigurasi PostCSS untuk Tailwind CSS v4.
- `.gitignore` — Aturan pengecualian Git (`node_modules`, `.next`, `.env*`, `/scripts/`, dll.).
- `src/app/layout.tsx` — Root layout aplikasi Next.js (`lang="id"`).
- `src/app/page.tsx` — Halaman beranda awal.
- `src/app/globals.css` — Entry point stylesheet Tailwind CSS (`@import "tailwindcss";`).
- `src/utils/supabase/client.ts` — Helper `createBrowserClient` untuk Client Components.
- `src/utils/supabase/server.ts` — Helper `createServerClient` untuk Server Components, Server Actions, dan Route Handlers.
- `src/utils/supabase/proxy.ts` — Helper `updateSession` untuk memvalidasi JWT (`getClaims()`), menyegarkan cookie sesi, dan me-redirect `/admin` ke `/login?next=...` bila belum login.
- `src/proxy.ts` — Proxy Next.js 16 yang menjalankan `updateSession`.
- `src/utils/auth/safe-next.ts` — Sanitasi path redirect `next` agar hanya menerima path relatif internal.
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

1. **Uji manual alur lupa kata sandi via email belum dilakukan**: Perlu diuji langsung di browser dengan email nyata (`/lupa-password` → klik tautan di email → `/auth/confirm` → `/reset-password`).
2. **Pengembangan halaman publik & fitur CRUD (Tahap 1–4 `PRD.md`)**: Beranda lengkap, Profil, Struktur pengurus, Berita/Artikel, Agenda, Galeri, Unduhan, dan pengelolaan admin belum dibuat.
3. **Turbopack build di lingkungan sandbox/Windows**: `npm run build` (Turbopack default) gagal dengan `connect EACCES 127.0.0.1` saat koneksi loopback antar-proses diblokir; gunakan `npx next build --webpack` untuk build lokal di lingkungan ini.

## Langkah Berikutnya

1. Login ke `/login` menggunakan akun `super_admin` (`raihankikkii@gmail.com`) dan segera ganti/rotasi password sementara.
2. Lakukan uji manual alur lupa kata sandi via email (`/lupa-password` → `/auth/confirm` → `/reset-password`).
3. Mulai Tahap 1 `PRD.md`: desain UI serta halaman publik (Beranda, Profil, dan Struktur pengurus).
