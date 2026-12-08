import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { PublicHeader } from '@/components/public-header'
import { PublicFooter } from '@/components/public-footer'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Agenda Kegiatan | HMI Komisariat Unbaja',
  description: 'Jadwal agenda mendatang dan arsip kegiatan HMI Komisariat Universitas Banten Jaya.',
}

const ARCHIVE_PAGE_SIZE = 6

function formatWaktu(dateStr: string) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateStr))
}

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ halaman?: string }>
}) {
  const params = await searchParams
  const currentPage = Math.max(1, Number.parseInt(params.halaman ?? '1', 10) || 1)
  const from = (currentPage - 1) * ARCHIVE_PAGE_SIZE
  const to = from + ARCHIVE_PAGE_SIZE - 1

  const supabase = await createClient()
  const nowIso = new Date().toISOString()

  const [{ data: mendatang }, { data: lampau, count: totalLampau }] = await Promise.all([
    supabase
      .from('agenda')
      .select('id, slug, judul, waktu, tempat, deskripsi, poster_url')
      .eq('status', 'terbit')
      .gte('waktu', nowIso)
      .order('waktu', { ascending: true }),
    supabase
      .from('agenda')
      .select('id, slug, judul, waktu, tempat, deskripsi, poster_url', { count: 'exact' })
      .eq('status', 'terbit')
      .lt('waktu', nowIso)
      .order('waktu', { ascending: false })
      .range(from, to),
  ])

  const totalPages = Math.max(1, Math.ceil((totalLampau ?? 0) / ARCHIVE_PAGE_SIZE))

  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <PublicHeader />

      <main className="flex-1">
        <section className="border-b border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Jadwal &amp; Arsip
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Agenda Kegiatan
            </h1>
            <p className="mt-3 max-w-2xl text-base text-gray-600">
              Informasi kegiatan mendatang serta dokumentasi arsip agenda HMI Komisariat Unbaja.
            </p>
          </div>
        </section>

        {/* Kegiatan Mendatang */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="border-l-4 border-emerald-700 pl-3 text-xl font-bold text-gray-900">
            Kegiatan Mendatang
          </h2>

          {mendatang && mendatang.length > 0 ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {mendatang.map((item) => (
                <Link
                  key={item.id}
                  href={`/agenda/${item.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  {item.poster_url && (
                    <div className="relative h-44 w-full bg-gray-100">
                      <Image
                        src={item.poster_url}
                        alt={item.judul}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <span className="inline-block w-fit rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      Akan Datang
                    </span>
                    <p className="mt-2 text-xs font-medium text-emerald-700">
                      {formatWaktu(item.waktu)}
                    </p>
                    <h3 className="mt-1.5 text-lg font-bold text-gray-900 group-hover:text-emerald-800">
                      {item.judul}
                    </h3>
                    {item.tempat && (
                      <p className="mt-1 text-xs text-gray-500">Lokasi: {item.tempat}</p>
                    )}
                    {item.deskripsi && (
                      <p className="mt-2 text-sm text-gray-600 line-clamp-3">{item.deskripsi}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
              <p className="text-sm font-medium text-gray-700">
                Belum ada kegiatan mendatang yang dijadwalkan.
              </p>
            </div>
          )}
        </section>

        {/* Arsip Kegiatan Lampau */}
        <section className="border-t border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <h2 className="border-l-4 border-gray-500 pl-3 text-xl font-bold text-gray-900">
              Arsip Kegiatan Lampau
            </h2>

            {lampau && lampau.length > 0 ? (
              <>
                <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {lampau.map((item) => (
                    <Link
                      key={item.id}
                      href={`/agenda/${item.slug}`}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:border-gray-300 hover:shadow-md"
                    >
                      {item.poster_url && (
                        <div className="relative h-40 w-full bg-gray-100">
                          <Image
                            src={item.poster_url}
                            alt={item.judul}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover"
                          />
                        </div>
                      )}
                      <div className="flex flex-1 flex-col p-5">
                        <p className="text-xs font-medium text-gray-500">
                          {formatWaktu(item.waktu)}
                        </p>
                        <h3 className="mt-1.5 text-base font-bold text-gray-900 group-hover:text-emerald-800">
                          {item.judul}
                        </h3>
                        {item.tempat && (
                          <p className="mt-1 text-xs text-gray-500">Lokasi: {item.tempat}</p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav
                    aria-label="Paginasi arsip agenda"
                    className="mt-8 flex items-center justify-center gap-2"
                  >
                    {currentPage > 1 && (
                      <Link
                        href={`/agenda?halaman=${currentPage - 1}`}
                        className="rounded-lg border border-gray-300 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
                      >
                        &larr; Sebelumnya
                      </Link>
                    )}
                    <span className="px-3 text-sm text-gray-600">
                      Halaman {currentPage} dari {totalPages}
                    </span>
                    {currentPage < totalPages && (
                      <Link
                        href={`/agenda?halaman=${currentPage + 1}`}
                        className="rounded-lg border border-gray-300 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
                      >
                        Berikutnya &rarr;
                      </Link>
                    )}
                  </nav>
                )}
              </>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
                <p className="text-sm font-medium text-gray-700">
                  Belum ada arsip kegiatan yang selesai.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
