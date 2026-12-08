import type { Metadata } from 'next'
import Link from 'next/link'
import { PublicHeader } from '@/components/public-header'
import { PublicFooter } from '@/components/public-footer'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Berita & Artikel | HMI Komisariat Unbaja',
  description: 'Publikasi berita, opini, kajian, dan karya tulis kader HMI Komisariat Unbaja.',
}

const KATEGORI_LIST = ['semua', 'berita', 'opini', 'kajian', 'rilis']

function formatTanggal(dateStr: string | null) {
  if (!dateStr) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateStr))
}

export default async function BeritaPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string; q?: string }>
}) {
  const params = await searchParams
  const activeKategori = params.kategori?.trim().toLowerCase() || 'semua'
  const rawQuery = params.q?.trim() || ''
  const safeQuery = rawQuery.replace(/[,%()]/g, ' ').trim()

  const supabase = await createClient()
  let query = supabase
    .from('artikel')
    .select('id, judul, slug, isi, kategori, gambar_sampul, tanggal_terbit')
    .eq('status', 'terbit')
    .order('tanggal_terbit', { ascending: false })

  if (activeKategori !== 'semua') {
    query = query.eq('kategori', activeKategori)
  }

  if (safeQuery) {
    query = query.or(`judul.ilike.%${safeQuery}%,isi.ilike.%${safeQuery}%`)
  }

  const { data: artikelList } = await query

  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <PublicHeader />

      <main className="flex-1">
        <section className="border-b border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Publikasi Kader
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Berita &amp; Artikel
            </h1>
            <p className="mt-3 max-w-2xl text-base text-gray-600">
              Berita kegiatan, opini, dan kajian pemikiran kader HMI Komisariat Unbaja.
            </p>

            {/* Pencarian & Filter Kategori */}
            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                {KATEGORI_LIST.map((kat) => {
                  const selected = activeKategori === kat
                  const href =
                    kat === 'semua'
                      ? rawQuery
                        ? `/berita?q=${encodeURIComponent(rawQuery)}`
                        : '/berita'
                      : `/berita?kategori=${kat}${rawQuery ? `&q=${encodeURIComponent(rawQuery)}` : ''}`
                  return (
                    <Link
                      key={kat}
                      href={href}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition sm:text-sm ${
                        selected
                          ? 'bg-emerald-800 text-white shadow-sm'
                          : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {kat}
                    </Link>
                  )
                })}
              </div>

              <form action="/berita" method="GET" className="flex w-full gap-2 sm:w-auto">
                {activeKategori !== 'semua' && (
                  <input type="hidden" name="kategori" value={activeKategori} />
                )}
                <input
                  type="search"
                  name="q"
                  defaultValue={rawQuery}
                  placeholder="Cari judul atau isi..."
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700 sm:w-64"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900"
                >
                  Cari
                </button>
              </form>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          {artikelList && artikelList.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {artikelList.map((item) => (
                <Link
                  key={item.id}
                  href={`/berita/${item.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:border-emerald-200 hover:shadow-md"
                >
                  {item.gambar_sampul && (
                    <img
                      src={item.gambar_sampul}
                      alt={item.judul}
                      className="h-44 w-full object-cover"
                    />
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium capitalize text-emerald-800">
                        {item.kategori}
                      </span>
                      <time>{formatTanggal(item.tanggal_terbit)}</time>
                    </div>
                    <h2 className="mt-3 text-lg font-bold text-gray-900 group-hover:text-emerald-800 line-clamp-2">
                      {item.judul}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600 line-clamp-3">
                      {item.isi || 'Baca selengkapnya.'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
              <p className="text-sm font-medium text-gray-700">
                {rawQuery || activeKategori !== 'semua'
                  ? 'Tidak ada artikel yang cocok dengan pencarian atau kategori tersebut.'
                  : 'Belum ada berita atau artikel yang diterbitkan.'}
              </p>
              {(rawQuery || activeKategori !== 'semua') && (
                <Link
                  href="/berita"
                  className="mt-3 inline-block text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Reset filter
                </Link>
              )}
            </div>
          )}
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
