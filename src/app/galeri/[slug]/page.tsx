import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PublicHeader } from '@/components/public-header'
import { PublicFooter } from '@/components/public-footer'
import { GalleryLightbox } from '@/components/gallery-lightbox'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

function formatTanggal(dateStr: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateStr))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from('album')
    .select('judul, deskripsi')
    .eq('slug', slug)
    .eq('status', 'terbit')
    .single()

  if (!data) {
    notFound()
  }

  return {
    title: `${data.judul} | Galeri HMI Komisariat Unbaja`,
    description: data.deskripsi?.slice(0, 150) || data.judul,
  }
}

export default async function GaleriDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: album } = await supabase
    .from('album')
    .select('id, slug, judul, tanggal, deskripsi')
    .eq('slug', slug)
    .eq('status', 'terbit')
    .single()

  if (!album) {
    notFound()
  }

  const { data: photos } = await supabase
    .from('foto')
    .select('id, berkas_foto, keterangan, urutan')
    .eq('album_id', album.id)
    .order('urutan', { ascending: true })

  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <PublicHeader />

      <main className="flex-1">
        <section className="border-b border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
            <Link href="/galeri" className="text-sm font-medium text-emerald-700 hover:underline">
              &larr; Kembali ke Galeri
            </Link>
            <p className="mt-4 text-xs font-semibold text-emerald-700">
              {formatTanggal(album.tanggal)}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-gray-900 sm:text-4xl">
              {album.judul}
            </h1>
            {album.deskripsi && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-gray-600 sm:text-base">
                {album.deskripsi}
              </p>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          {photos && photos.length > 0 ? (
            <GalleryLightbox photos={photos} albumTitle={album.judul} />
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
              <p className="text-sm font-medium text-gray-700">
                Belum ada foto di dalam album ini.
              </p>
            </div>
          )}
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
