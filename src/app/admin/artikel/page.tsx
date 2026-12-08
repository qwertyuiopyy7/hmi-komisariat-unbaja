import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { deleteArtikelAction } from './actions'

export default async function AdminArtikelListPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = user
    ? await supabase.from('profiles').select('peran').eq('id', user.id).single()
    : { data: null }

  const canManageAll =
    profile?.peran === 'admin_konten' || profile?.peran === 'super_admin'

  let query = supabase
    .from('artikel')
    .select('id, judul, slug, kategori, status, penulis_id, updated_at')
    .order('updated_at', { ascending: false })

  if (!canManageAll && user) {
    query = query.eq('penulis_id', user.id)
  }

  const { data: artikelList } = await query

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Berita &amp; Artikel</h1>
          <p className="mt-1 text-sm text-gray-600">
            {canManageAll
              ? 'Kelola dan terbitkan seluruh berita serta artikel kader.'
              : 'Buat dan kelola draf artikel Anda sendiri.'}
          </p>
        </div>

        <Link
          href="/admin/artikel/baru"
          className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
        >
          + Tulis Artikel
        </Link>
      </div>

      {artikelList && artikelList.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="divide-y divide-gray-100">
            {artikelList.map((item) => {
              const canEdit =
                canManageAll || (item.penulis_id === user?.id && item.status === 'draf')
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
                      <span className="text-xs capitalize text-gray-500">{item.kategori}</span>
                    </div>
                    <h2 className="mt-1 truncate text-base font-bold text-gray-900">
                      {item.judul}
                    </h2>
                    <p className="text-xs text-gray-500">/{item.slug}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {item.status === 'terbit' && (
                      <Link
                        href={`/berita/${item.slug}`}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Lihat
                      </Link>
                    )}
                    {canEdit && (
                      <>
                        <Link
                          href={`/admin/artikel/${item.id}/edit`}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          Edit
                        </Link>
                        <form action={deleteArtikelAction}>
                          <input type="hidden" name="id" value={item.id} />
                          <button
                            type="submit"
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            Hapus
                          </button>
                        </form>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-gray-700">Belum ada artikel.</p>
          <Link
            href="/admin/artikel/baru"
            className="mt-3 inline-block text-sm font-semibold text-emerald-700 hover:underline"
          >
            Tulis artikel pertama &rarr;
          </Link>
        </div>
      )}
    </section>
  )
}
