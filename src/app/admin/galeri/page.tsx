import Link from 'next/link'
import { requireAdminKonten } from '@/utils/admin/staff-auth'
import { DeleteConfirmButton } from '@/components/delete-confirm-button'
import { deleteAlbumAction, toggleAlbumStatusAction } from './actions'

export default async function AdminGaleriListPage() {
  const { supabase } = await requireAdminKonten()

  const { data: albums } = await supabase
    .from('album')
    .select('id, slug, judul, tanggal, status')
    .order('tanggal', { ascending: false })

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Galeri Foto</h1>
          <p className="mt-1 text-sm text-gray-600">
            Kelola album dokumentasi, unggah banyak foto, dan atur sampul album.
          </p>
        </div>

        <Link
          href="/admin/galeri/baru"
          className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
        >
          + Buat Album
        </Link>
      </div>

      {albums && albums.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="divide-y divide-gray-100">
            {albums.map((album) => {
              const nextStatus = album.status === 'terbit' ? 'draf' : 'terbit'
              return (
                <div
                  key={album.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          album.status === 'terbit'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {album.status === 'terbit' ? 'Terbit' : 'Draf'}
                      </span>
                      <span className="text-xs text-gray-500">{album.tanggal}</span>
                    </div>
                    <h2 className="mt-1 truncate text-base font-bold text-gray-900">
                      {album.judul}
                    </h2>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <form action={toggleAlbumStatusAction}>
                      <input type="hidden" name="id" value={album.id} />
                      <input type="hidden" name="nextStatus" value={nextStatus} />
                      <button
                        type="submit"
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        {album.status === 'terbit' ? 'Jadikan Draf' : 'Terbitkan'}
                      </button>
                    </form>
                    {album.status === 'terbit' && (
                      <Link
                        href={`/galeri/${album.slug}`}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Lihat
                      </Link>
                    )}
                    <Link
                      href={`/admin/galeri/${album.id}/edit`}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      Kelola Foto &amp; Edit
                    </Link>
                    <form action={deleteAlbumAction}>
                      <input type="hidden" name="id" value={album.id} />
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
          <p className="text-sm font-medium text-gray-700">Belum ada album foto.</p>
          <Link
            href="/admin/galeri/baru"
            className="mt-3 inline-block text-sm font-semibold text-emerald-700 hover:underline"
          >
            Buat album pertama &rarr;
          </Link>
        </div>
      )}
    </section>
  )
}
