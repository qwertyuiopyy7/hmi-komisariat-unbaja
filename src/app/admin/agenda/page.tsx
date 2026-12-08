import Link from 'next/link'
import { requireAdminKonten } from '@/utils/admin/staff-auth'
import { DeleteConfirmButton } from '@/components/delete-confirm-button'
import { deleteAgendaAction, toggleAgendaStatusAction } from './actions'

function formatWaktu(iso: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export default async function AdminAgendaListPage() {
  const { supabase } = await requireAdminKonten()

  const { data: agendaList } = await supabase
    .from('agenda')
    .select('id, slug, judul, waktu, tempat, status')
    .order('waktu', { ascending: false })

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Agenda Kegiatan</h1>
          <p className="mt-1 text-sm text-gray-600">
            Kelola jadwal kegiatan mendatang dan arsip agenda komisariat.
          </p>
        </div>

        <Link
          href="/admin/agenda/baru"
          className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
        >
          + Tambah Agenda
        </Link>
      </div>

      {agendaList && agendaList.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="divide-y divide-gray-100">
            {agendaList.map((item) => {
              const nextStatus = item.status === 'terbit' ? 'draf' : 'terbit'
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.status === 'terbit'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {item.status === 'terbit' ? 'Terbit' : 'Draf'}
                      </span>
                      <span className="text-xs text-gray-500">{formatWaktu(item.waktu)}</span>
                    </div>
                    <h2 className="mt-1 truncate text-base font-bold text-gray-900">
                      {item.judul}
                    </h2>
                    {item.tempat && (
                      <p className="text-xs text-gray-500">Lokasi: {item.tempat}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <form action={toggleAgendaStatusAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="nextStatus" value={nextStatus} />
                      <button
                        type="submit"
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        {item.status === 'terbit' ? 'Jadikan Draf' : 'Terbitkan'}
                      </button>
                    </form>
                    {item.status === 'terbit' && (
                      <Link
                        href={`/agenda/${item.slug}`}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Lihat
                      </Link>
                    )}
                    <Link
                      href={`/admin/agenda/${item.id}/edit`}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      Edit
                    </Link>
                    <form action={deleteAgendaAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <DeleteConfirmButton />
                    </form>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-gray-700">Belum ada agenda kegiatan.</p>
          <Link
            href="/admin/agenda/baru"
            className="mt-3 inline-block text-sm font-semibold text-emerald-700 hover:underline"
          >
            Tambah agenda pertama &rarr;
          </Link>
        </div>
      )}
    </section>
  )
}
