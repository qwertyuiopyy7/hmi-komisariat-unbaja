import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PublicHeader } from '@/components/public-header'
import { PublicFooter } from '@/components/public-footer'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

function formatTanggal(dateStr: string | null) {
  if (!dateStr) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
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
    .from('artikel')
    .select('judul, isi')
    .eq('slug', slug)
    .eq('status', 'terbit')
    .single()

  if (!data) {
    return { title: 'Artikel Tidak Ditemukan | HMI Komisariat Unbaja' }
  }

  return {
    title: `${data.judul} | HMI Komisariat Unbaja`,
    description: data.isi?.slice(0, 150) || data.judul,
  }
}

export default async function BeritaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: artikel } = await supabase
    .from('artikel')
    .select('id, judul, slug, isi, kategori, gambar_sampul, tanggal_terbit')
    .eq('slug', slug)
    .eq('status', 'terbit')
    .single()

  if (!artikel) {
    notFound()
  }

  const paragraphs = artikel.isi
    .split(/\n{2,}/)
    .map((p: string) => p.trim())
    .filter(Boolean)

  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <PublicHeader />

      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <Link
            href="/berita"
            className="text-sm font-medium text-emerald-700 hover:underline"
          >
            &larr; Kembali ke Berita &amp; Artikel
          </Link>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-gray-500">
            <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold capitalize text-emerald-800">
              {artikel.kategori}
            </span>
            <time>{formatTanggal(artikel.tanggal_terbit)}</time>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold leading-tight text-gray-900 sm:text-4xl">
            {artikel.judul}
          </h1>

          {artikel.gambar_sampul && (
            <img
              src={artikel.gambar_sampul}
              alt={artikel.judul}
              className="mt-6 max-h-[420px] w-full rounded-2xl object-cover shadow-sm"
            />
          )}

          <div className="mt-8 space-y-4 text-base leading-relaxed text-gray-800">
            {paragraphs.length > 0 ? (
              paragraphs.map((p: string, idx: number) => (
                <p key={idx} className="whitespace-pre-line">
                  {p}
                </p>
              ))
            ) : (
              <p className="text-gray-500 italic">Artikel ini belum memiliki isi konten.</p>
            )}
          </div>
        </article>
      </main>

      <PublicFooter />
    </div>
  )
}
