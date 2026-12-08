import Link from 'next/link'
import { requireAdminKonten } from '@/utils/admin/staff-auth'
import { DeleteConfirmButton } from '@/components/delete-confirm-button'
import { deleteJabatanAction, setActivePeriodeAction } from './actions'
import {
  DeletePeriodeButton,
  JabatanForm,
  PeriodeForm,
  type AnggotaOption,
} from './struktur-forms'

export default async function AdminStrukturPage({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string }>
}) {
  const params = await searchParams
  const { supabase, profile } = await requireAdminKonten()

  const { data: periodeList } = await supabase
    .from('periode')
    .select('id, tahun_periode, nama_periode, is_aktif')
    .order('is_aktif', { ascending: false })
    .order('tahun_periode', { ascending: false })

  const selectedPeriode =
    periodeList?.find((p) => p.id === params.periode) ??
    periodeList?.find((p) => p.is_aktif) ??
    periodeList?.[0] ??
    null

  const [{ data: jabatanList }, anggotaRes] = await Promise.all([
    selectedPeriode
      ? supabase
          .from('jabatan')
          .select('id, bidang, jabatan, nama_pengurus, urutan, tampil_publik')
          .eq('periode_id', selectedPeriode.id)
          .order('urutan', { ascending: true })
      : Promise.resolve({ data: [] }),
    profile.peran === 'super_admin'
      ? supabase
          .from('anggota')
          .select('id, nama, angkatan, persetujuan_struktur')
          .order('nama', { ascending: true })
      : Promise.resolve({ data: null }),
  ])

  const anggotaOptions = (anggotaRes.data as AnggotaOption[] | null) ?? null

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Struktur &amp; Periode Pengurus</h1>
            <p className="mt-1 text-sm text-gray-600">
              Tambah periode baru tanpa menghapus arsip lama, tandai periode aktif, dan atur
              pengurus per bidang.
            </p>
          </div>
          <Link
            href="/struktur"
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            Lihat Halaman Publik
          </Link>
        </div>

        <PeriodeForm />

        {periodeList && periodeList.length > 0 && (
          <div className="mt-6 divide-y divide-gray-100 rounded-xl border border-gray-200">
            {periodeList.map((p) => {
              const isSelected = selectedPeriode?.id === p.id
              return (
                <div
                  key={p.id}
                  className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
                    isSelected ? 'bg-emerald-50/40' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/struktur?periode=${p.id}`}
                        className="text-sm font-bold text-gray-900 hover:text-emerald-800 hover:underline"
                      >
                        Periode {p.tahun_periode}
                      </Link>
                      {p.is_aktif && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Aktif
                        </span>
                      )}
                    </div>
                    {p.nama_periode && (
                      <p className="text-xs text-gray-500">{p.nama_periode}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/struktur?periode=${p.id}`}
                      className="rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Kelola Jabatan
                    </Link>
                    {!p.is_aktif && (
                      <form action={setActivePeriodeAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <button
                          type="submit"
                          className="rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          Jadikan Aktif
                        </button>
                      </form>
                    )}
                    <DeletePeriodeButton id={p.id} />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {selectedPeriode && (
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">
            Pengurus Periode {selectedPeriode.tahun_periode}
          </h2>
          <JabatanForm periodeId={selectedPeriode.id} anggotaOptions={anggotaOptions} />

          {jabatanList && jabatanList.length > 0 ? (
            <div className="mt-6 divide-y divide-gray-100 rounded-xl border border-gray-200">
              {jabatanList.map((j) => (
                <div
                  key={j.id}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded bg-gray-100 px-2 py-0.5 font-semibold text-gray-700">
                        {j.bidang}
                      </span>
                      <span className="text-gray-500">Urutan: {j.urutan}</span>
                      <span
                        className={`rounded px-2 py-0.5 font-medium ${
                          j.tampil_publik
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {j.tampil_publik ? 'Tampil Publik' : 'Tersembunyi'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-gray-900">
                      {j.nama_pengurus}{' '}
                      <span className="font-normal text-gray-600">— {j.jabatan}</span>
                    </p>
                  </div>

                  <form action={deleteJabatanAction}>
                    <input type="hidden" name="id" value={j.id} />
                    <DeleteConfirmButton />
                  </form>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-sm text-gray-500">
              Belum ada data pengurus untuk periode ini.
            </p>
          )}
        </section>
      )}
    </div>
  )
}
