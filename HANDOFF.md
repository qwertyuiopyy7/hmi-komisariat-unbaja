# HANDOFF

Terakhir diperbarui: 2026-12-08

## Tujuan Project

- File `PRD.md` belum ditemukan di root folder project ini, sehingga spesifikasi lengkap fitur dan seluruh peran belum terdokumentasi di repositori.
- Berdasarkan struktur dan kebutuhan yang sudah dikonfirmasi, project ini adalah aplikasi web **HMI Komisariat UNBAJA** menggunakan Next.js App Router dan Supabase (Auth & Database), dengan aturan akses bahwa data `kader` dan `alumni` hanya boleh diakses oleh `super_admin`.

## Teknologi yang Dipakai

- **Framework**: Next.js `^16.5.1` (App Router, `src/` directory, `proxy.ts`)
- **UI & Styling**: React `^19.3.1`, Tailwind CSS `^4.3.5` (`@tailwindcss/postcss`)
- **Bahasa**: TypeScript `^7.0.2` (`strict: true`)
- **Backend / Auth**: Supabase (`@supabase/supabase-js` `^2.120.0`, `@supabase/ssr` `^0.12.7`)
- **Package Manager**: npm (`package.json`, `package-lock.json`)

## Yang Sudah Selesai

- Perbaikan `NEXT_PUBLIC_SUPABASE_URL` di `.env.local` ke Project API URL tanpa mengubah variabel lain.
- Inisialisasi Next.js App Router + TypeScript + Tailwind CSS langsung di root folder tanpa subfolder tambahan dan tanpa menimpa `.env.local` maupun `HANDOFF.md`.
- Implementasi utilitas `@supabase/ssr` sesuai dokumentasi resmi terbaru:
  - Browser client (`src/utils/supabase/client.ts`)
  - Server client (`src/utils/supabase/server.ts`)
  - Session refresh proxy helper menggunakan `getClaims()` (`src/utils/supabase/proxy.ts`) dan entry point Next.js 16 (`src/proxy.ts`)
  - Route handler konfirmasi OTP/email (`src/app/auth/confirm/route.ts`)
- Pembuatan draf SQL RLS (`supabase/migrations/0001_rls_policies.sql`) untuk mengaktifkan RLS pada semua tabel di schema `public`, event trigger otomatis untuk tabel baru, helper `public.is_super_admin()`, serta kebijakan akses khusus `super_admin` untuk tabel `kader` dan `alumni` (belum dijalankan).
- Verifikasi kompilasi dengan `npx tsc --noEmit` dan `npx next build --webpack` (keduanya lulus tanpa error).

## Yang Sedang Dikerjakan

- Menunggu peninjauan user terhadap file `supabase/migrations/0001_rls_policies.sql` sebelum dieksekusi ke database Supabase.

## File Penting dan Fungsinya

- `.env.local` — Variabel lingkungan Supabase (`NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
- `package.json` — Daftar dependensi dan skrip Next.js (`dev`, `build`, `start`).
- `tsconfig.json` — Konfigurasi TypeScript dengan path alias `@/*` ke `./src/*`.
- `next.config.ts` — Konfigurasi Next.js.
- `postcss.config.mjs` — Konfigurasi PostCSS untuk Tailwind CSS v4.
- `.gitignore` — Aturan pengecualian Git (`node_modules`, `.next`, `.env*`, dll.).
- `src/app/layout.tsx` — Root layout aplikasi Next.js (`lang="id"`).
- `src/app/page.tsx` — Halaman beranda awal.
- `src/app/globals.css` — Entry point stylesheet Tailwind CSS (`@import "tailwindcss";`).
- `src/utils/supabase/client.ts` — Helper `createBrowserClient` untuk Client Components.
- `src/utils/supabase/server.ts` — Helper `createServerClient` untuk Server Components, Server Actions, dan Route Handlers.
- `src/utils/supabase/proxy.ts` — Helper `updateSession` untuk memvalidasi JWT (`getClaims()`) dan menyegarkan cookie sesi.
- `src/proxy.ts` — Proxy Next.js 16 yang menjalankan `updateSession` pada rute non-statis.
- `src/app/auth/confirm/route.ts` — Route Handler verifikasi `token_hash` & `type` via `verifyOtp()`.
- `supabase/migrations/0001_rls_policies.sql` — Draf migrasi SQL untuk mengaktifkan RLS di semua tabel `public` dan membatasi tabel `kader` serta `alumni` hanya untuk `super_admin`.
- `HANDOFF.md` — Dokumen status dan serah terima kondisi project terkini.

## Error atau Masalah yang Belum Beres

1. **`PRD.md` belum ada di repositori**: Peran selain `super_admin` dan daftar lengkap tabel di database belum dapat diverifikasi dari dokumen PRD.
2. **SQL RLS belum dijalankan**: `supabase/migrations/0001_rls_policies.sql` sengaja belum dieksekusi agar dapat direview terlebih dahulu dan disesuaikan dengan skema aktual di Supabase.
3. **Turbopack build di lingkungan lokal/sandbox**: Menjalankan `npm run build` (Turbopack default) gagal dengan `connect EACCES 127.0.0.1` karena koneksi loopback antar-proses diblokir lingkungan; sementara ini build diverifikasi menggunakan `npx next build --webpack`.
4. **Rute UI Auth belum lengkap**: Halaman `/auth/auth-code-error` (tujuan redirect jika `verifyOtp` gagal) dan halaman login/registrasi belum dibuat.

## Langkah Berikutnya

1. Review `supabase/migrations/0001_rls_policies.sql` (pastikan nama tabel `kader`, `alumni`, serta sumber peran `super_admin` pada `is_super_admin()` sesuai dengan database Anda), lalu jalankan di Supabase SQL Editor.
2. Tambahkan `PRD.md` di root folder jika ingin mendokumentasikan peran dan fitur aplikasi secara lengkap.
3. Buat halaman login/signup serta `/auth/auth-code-error`, lalu tambahkan aturan redirect rute terproteksi di `src/utils/supabase/proxy.ts`.
