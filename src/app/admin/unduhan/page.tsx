import Link from 'next/link'
import { requireAdminKonten } from '@/utils/admin/staff-auth'
import { DeleteConfirmButton } from '@/components/delete-confirm-button'
import { deleteDokumenAction, toggleDokumenStatusAction } from './actions'

function formatUkuran(bytes: number) {
  if (!bytes || bytes <= 0) return '-'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default async function AdminUnduhanListPage() {
  const { supabase } = await requireAdminKonten()

  const { data: docs } = await supabase
    .from('dokumen')
    .select('id, judul, kategori, visibilitas, status, ukuran_file')
    .order('created_at', { ascending: false })

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dokumen Unduhan</h1>
          <p className="mt-1 text-sm text-gray-600">
            Kelola berkas dokumen publik dan internal komisariat.
          </p>
        </div>

        <Link
          href="/admin/unduhan/baru"
          className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
        >
          + Unggah Dokumen
        </Link>
      </div>

      {docs && docs.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="divide-y divide-gray-100">
            {docs.map((doc) => {
              const nextStatus = doc.status === 'terbit' ? 'draf' : 'terbit'
              return (
                <div
                  key={doc.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          doc.status === 'terbit'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {doc.status === 'terbit' ? 'Terbit' : 'Draf'}
                      </span>
                      <span className="rounded-full bg-gray-100 px-2.5 py-0.5 font-medium capitalize text-gray-700">
                        {doc.visibilitas}
                      </span>
                      <span className="capitalize text-gray-500">{doc.kategori}</span>
                      <span className="text-gray-400">· {formatUkuran(doc.ukuran_file)}</span>
                    </div>
                    <h2 className="mt-1 truncate text-base font-bold text-gray-900">
                      {doc.judul}
                    </h2>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <form action={toggleDokumenStatusAction}>
                      <input type="hidden" name="id" value={doc.id} />
                      <input type="hidden" name="nextStatus" value={nextStatus} />
                      <button
                        type="submit"
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        {doc.status === 'terbit' ? 'Jadikan Draf' : 'Terbitkan'}
                      </button>
                    </form>
                    <Link
                      href={`/admin/unduhan/${doc.id}/edit`}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      Edit
                    </Link>
                    <form action={deleteDokumenAction}>
                      <input type="hidden" name="id" value={doc.id} />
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
          <p className="text-sm font-medium text-gray-700">Belum ada dokumen.</p>
          <Link
            href="/admin/unduhan/baru"
            className="mt-3 inline-block text-sm font-semibold text-emerald-700 hover:underline"
          >
            Unggah dokumen pertama &rarr;
          </Link>
        </div>
      )}
    </section>
  )
}
