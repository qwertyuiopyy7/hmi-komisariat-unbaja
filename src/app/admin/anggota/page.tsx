import Link from 'next/link'
import { requireSuperAdmin } from '@/utils/admin/staff-auth'
import { DeleteConfirmButton } from '@/components/delete-confirm-button'
import { deleteAnggotaAction } from './actions'

const PAGE_SIZE = 15

export default async function AdminAnggotaListPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    angkatan?: string
    status?: string
    prodi?: string
    halaman?: string
  }>
}) {
  const params = await searchParams
  const { supabase, user } = await requireSuperAdmin()

  const q = params.q?.trim() || ''
  const angkatan = params.angkatan?.trim() || ''
  const status = params.status?.trim() || ''
  const prodi = params.prodi?.trim() || ''
  const page = Math.max(1, Number.parseInt(params.halaman ?? '1', 10) || 1)
  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  let query = supabase
    .from('anggota')
    .select(
      'id, nama, angkatan, fakultas, prodi, tahun_lk1, status, kontak, pekerjaan, persetujuan_struktur',
      { count: 'exact' }
    )
    .order('angkatan', { ascending: false })
    .order('nama', { ascending: true })
    .range(from, to)

  if (q) {
    query = query.ilike('nama', `%${q}%`)
  }
  if (angkatan && /^\d{4}$/.test(angkatan)) {
    query = query.eq('angkatan', Number.parseInt(angkatan, 10))
  }
  if (status === 'kader' || status === 'alumni') {
    query = query.eq('status', status)
  }
  if (prodi) {
    query = query.ilike('prodi', `%${prodi}%`)
  }

  const [{ data: list, count }, { data: logs }] = await Promise.all([
    query,
    supabase
      .from('log_akses_anggota')
      .select('id, aksi, jumlah_baris, keterangan, created_at')
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const rows = list ?? []
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))

  // Catat log audit akses 'lihat'
  await supabase.from('log_akses_anggota').insert({
    user_id: user.id,
    aksi: 'lihat',
    jumlah_baris: rows.length,
    keterangan: `Lihat daftar anggota (halaman ${page})`,
  })

  const buildPageHref = (p: number) => {
    const sp = new URLSearchParams()
    if (q) sp.set('q', q)
    if (angkatan) sp.set('angkatan', angkatan)
    if (status) sp.set('status', status)
    if (prodi) sp.set('prodi', prodi)
    sp.set('halaman', String(p))
    return `/admin/anggota?${sp.toString()}`
  }

  return (
    <div className="space-y-8">
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Khusus Super Admin (UU PDP)
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">
              Database Kader &amp; Alumni
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/admin/anggota/ekspor"
              className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
            >
              Ekspor CSV
            </a>
            <Link
              href="/admin/anggota/impor"
              className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              Impor CSV
            </Link>
            <Link
              href="/admin/anggota/baru"
              className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800"
            >
              + Tambah Anggota
            </Link>
          </div>
        </div>

        {/* Filter & Pencarian */}
        <form
          action="/admin/anggota"
          method="GET"
          className="grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:grid-cols-5"
        >
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Cari nama..."
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            name="angkatan"
            defaultValue={angkatan}
            placeholder="Angkatan (mis. 2024)"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <select
            name="status"
            defaultValue={status}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Semua Status</option>
            <option value="kader">Kader</option>
            <option value="alumni">Alumni</option>
          </select>
          <input
            type="text"
            name="prodi"
            defaultValue={prodi}
            placeholder="Program studi..."
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Filter
            </button>
            {(q || angkatan || status || prodi) && (
              <Link
                href="/admin/anggota"
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Reset
              </Link>
            )}
          </div>
        </form>

        {/* Tabel Daftar Anggota */}
        {rows.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="divide-y divide-gray-100">
              {rows.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                          a.status === 'kader'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-blue-50 text-blue-800'
                        }`}
                      >
                        {a.status}
                      </span>
                      {a.angkatan && <span className="text-gray-600">Angk. {a.angkatan}</span>}
                      {a.tahun_lk1 && <span className="text-gray-500">LK1 {a.tahun_lk1}</span>}
                      {a.persetujuan_struktur && (
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">
                          Setuju Struktur
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 truncate text-base font-bold text-gray-900">{a.nama}</h2>
                    <p className="text-xs text-gray-500">
                      {[a.fakultas, a.prodi, a.kontak, a.pekerjaan].filter(Boolean).join(' · ') ||
                        '-'}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/anggota/${a.id}/edit`}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      Edit
                    </Link>
                    <form action={deleteAnggotaAction}>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="mode" value="normal" />
                      <DeleteConfirmButton label="Hapus" />
                    </form>
                    <form action={deleteAnggotaAction}>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="mode" value="pdp" />
                      <DeleteConfirmButton
                        label="Hapus (UU PDP)"
                        confirmMessage="Hapus permanen atas permintaan anggota dan anonimkan relasi jabatan?"
                        className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      />
                    </form>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <p className="text-sm font-medium text-gray-700">
              Belum ada data anggota yang sesuai filter.
            </p>
          </div>
        )}

        {totalPages > 1 && (
          <nav className="flex items-center justify-center gap-3">
            {page > 1 && (
              <Link
                href={buildPageHref(page - 1)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
              >
                &larr; Sebelumnya
              </Link>
            )}
            <span className="text-xs text-gray-600">
              Halaman {page} dari {totalPages} (Total {count ?? 0} data)
            </span>
            {page < totalPages && (
              <Link
                href={buildPageHref(page + 1)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
              >
                Berikutnya &rarr;
              </Link>
            )}
          </nav>
        )}
      </section>

      {/* Log Audit Akses */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-gray-900">Log Audit Akses Terbaru</h2>
        {logs && logs.length > 0 ? (
          <ul className="mt-3 divide-y divide-gray-100 text-xs text-gray-600">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <strong className="uppercase text-emerald-800">{l.aksi}</strong> ({l.jumlah_baris}{' '}
                  baris) — {l.keterangan}
                </span>
                <time className="text-gray-400">
                  {new Intl.DateTimeFormat('id-ID', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  }).format(new Date(l.created_at))}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-gray-500">Belum ada aktivitas tercatat.</p>
        )}
      </section>
    </div>
  )
}
