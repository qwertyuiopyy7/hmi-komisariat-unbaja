import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { PublicHeader } from '@/components/public-header'
import { PublicFooter } from '@/components/public-footer'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Galeri Kegiatan | HMI Komisariat Unbaja',
  description: 'Dokumentasi album foto kegiatan HMI Komisariat Universitas Banten Jaya.',
}

function formatTanggal(dateStr: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateStr))
}

export default async function GaleriPage() {
  const supabase = await createClient()

  const { data: albumList } = await supabase
    .from('album')
    .select('id, slug, judul, tanggal, deskripsi, sampul_url')
    .eq('status', 'terbit')
    .order('tanggal', { ascending: false })

  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <PublicHeader />

      <main className="flex-1">
        <section className="border-b border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Dokumentasi
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Galeri Foto Kegiatan
            </h1>
            <p className="mt-3 max-w-2xl text-base text-gray-600">
              Album dokumentasi berbagai kegiatan perkaderan, kajian, dan pengabdian HMI Komisariat
              Unbaja.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          {albumList && albumList.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {albumList.map((album) => (
                <Link
                  key={album.id}
                  href={`/galeri/${album.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:border-emerald-200 hover:shadow-md"
                >
                  <div className="relative h-48 w-full bg-gray-100">
                    {album.sampul_url ? (
                      <Image
                        src={album.sampul_url}
                        alt={album.judul}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs font-medium text-gray-400">
                        Belum ada foto sampul
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <time className="text-xs font-medium text-emerald-700">
                      {formatTanggal(album.tanggal)}
                    </time>
                    <h2 className="mt-1.5 text-lg font-bold text-gray-900 group-hover:text-emerald-800">
                      {album.judul}
                    </h2>
                    {album.deskripsi && (
                      <p className="mt-2 text-sm text-gray-600 line-clamp-2">{album.deskripsi}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
              <p className="text-sm font-medium text-gray-700">
                Belum ada album foto yang diterbitkan.
              </p>
            </div>
          )}
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
