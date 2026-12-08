import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { PublicHeader } from '@/components/public-header'
import { PublicFooter } from '@/components/public-footer'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from('agenda')
    .select('judul, deskripsi')
    .eq('slug', slug)
    .eq('status', 'terbit')
    .single()

  if (!data) {
    notFound()
  }

  return {
    title: `${data.judul} | Agenda HMI Komisariat Unbaja`,
    description: data.deskripsi?.slice(0, 150) || data.judul,
  }
}

export default async function AgendaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: agenda } = await supabase
    .from('agenda')
    .select('id, slug, judul, waktu, tempat, deskripsi, poster_url')
    .eq('slug', slug)
    .eq('status', 'terbit')
    .single()

  if (!agenda) {
    notFound()
  }

  const isUpcoming = new Date(agenda.waktu).getTime() >= Date.now()

  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <PublicHeader />

      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <Link href="/agenda" className="text-sm font-medium text-emerald-700 hover:underline">
            &larr; Kembali ke Daftar Agenda
          </Link>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isUpcoming ? 'bg-emerald-50 text-emerald-800' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {isUpcoming ? 'Kegiatan Mendatang' : 'Arsip Kegiatan'}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold leading-tight text-gray-900 sm:text-4xl">
            {agenda.judul}
          </h1>

          <dl className="mt-5 grid gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase text-gray-500">Waktu</dt>
              <dd className="mt-1 font-medium text-gray-900">{formatWaktu(agenda.waktu)} WIB</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-gray-500">Lokasi</dt>
              <dd className="mt-1 font-medium text-gray-900">
                {agenda.tempat || 'Akan diinformasikan'}
              </dd>
            </div>
          </dl>

          {agenda.poster_url && (
            <div className="relative mt-6 aspect-[16/10] w-full overflow-hidden rounded-2xl bg-gray-100 shadow-sm">
              <Image
                src={agenda.poster_url}
                alt={`Poster ${agenda.judul}`}
                fill
                sizes="(max-width: 768px) 100vw, 768px"
                className="object-contain"
              />
            </div>
          )}

          <div className="mt-8 whitespace-pre-line text-base leading-relaxed text-gray-800">
            {agenda.deskripsi || 'Belum ada deskripsi rinci untuk agenda ini.'}
          </div>
        </article>
      </main>

      <PublicFooter />
    </div>
  )
}
