import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { logoutAction } from '@/app/auth/actions'

const ROLE_LABELS: Record<string, string> = {
  penulis: 'Penulis (Kader)',
  admin_konten: 'Admin Konten',
  super_admin: 'Super Admin',
}

export default async function AdminDashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = user
    ? await supabase
        .from('profiles')
        .select('nama, email, peran')
        .eq('id', user.id)
        .single()
    : { data: null }

  const displayName = profile?.nama?.trim() || profile?.email || user?.email || 'Pengurus'
  const roleLabel = ROLE_LABELS[profile?.peran ?? ''] ?? profile?.peran ?? '-'

  const canManageKonten =
    profile?.peran === 'admin_konten' || profile?.peran === 'super_admin'

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
        Area Pengurus
      </p>
      <h1 className="mt-1 text-2xl font-bold text-gray-900">
        Selamat datang, {displayName}
      </h1>
      <p className="mt-2 text-sm text-gray-600">
        Peran aktif Anda:{' '}
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-800">
          {roleLabel}
        </span>
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link
          href="/admin/artikel"
          className="rounded-xl border border-gray-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"
        >
          <p className="text-sm font-bold text-gray-900">Kelola Berita &amp; Artikel</p>
          <p className="mt-1 text-xs text-gray-600">
            Lihat daftar artikel, buat draf baru, atau terbitkan karya kader.
          </p>
        </Link>
        <Link
          href="/admin/artikel/baru"
          className="rounded-xl border border-gray-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"
        >
          <p className="text-sm font-bold text-gray-900">+ Tulis Artikel Baru</p>
          <p className="mt-1 text-xs text-gray-600">
            Mulai menulis berita, opini, kajian, atau rilis komisariat.
          </p>
        </Link>
        {canManageKonten && (
          <>
            <Link
              href="/admin/agenda"
              className="rounded-xl border border-gray-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <p className="text-sm font-bold text-gray-900">Kelola Agenda Kegiatan</p>
              <p className="mt-1 text-xs text-gray-600">
                Tambah jadwal kegiatan mendatang, poster, dan arsip agenda.
              </p>
            </Link>
            <Link
              href="/admin/galeri"
              className="rounded-xl border border-gray-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <p className="text-sm font-bold text-gray-900">Kelola Galeri Foto</p>
              <p className="mt-1 text-xs text-gray-600">
                Buat album kegiatan, unggah banyak foto, dan atur foto sampul.
              </p>
            </Link>
            <Link
              href="/admin/unduhan"
              className="rounded-xl border border-gray-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <p className="text-sm font-bold text-gray-900">Kelola Dokumen Unduhan</p>
              <p className="mt-1 text-xs text-gray-600">
                Unggah dokumen PDF/DOCX/XLSX untuk arsip publik maupun internal.
              </p>
            </Link>
            <Link
              href="/admin/struktur"
              className="rounded-xl border border-gray-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <p className="text-sm font-bold text-gray-900">Kelola Struktur &amp; Periode</p>
              <p className="mt-1 text-xs text-gray-600">
                Tambah periode baru, tandai periode aktif, dan atur pengurus per bidang.
              </p>
            </Link>
          </>
        )}
        {profile?.peran === 'super_admin' && (
          <Link
            href="/admin/anggota"
            className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 transition hover:border-emerald-400"
          >
            <p className="text-sm font-bold text-emerald-950">Database Kader &amp; Alumni</p>
            <p className="mt-1 text-xs text-emerald-800">
              Akses khusus Super Admin: kelola anggota, ekspor &amp; impor CSV, dan log audit.
            </p>
          </Link>
        )}
      </div>

      <div className="mt-6 border-t border-gray-100 pt-6">
        <form action={logoutAction}>
          <button
            type="submit"
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
          >
            Keluar dari Akun
          </button>
        </form>
      </div>
    </section>
  )
}
