import Link from 'next/link'
import { PublicHeader } from '@/components/public-header'
import { PublicFooter } from '@/components/public-footer'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

function formatTanggal(dateStr: string | null) {
  if (!dateStr) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateStr))
}

function formatWaktuAgenda(dateStr: string) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateStr))
}

export default async function HomePage() {
  const supabase = await createClient()
  const nowIso = new Date().toISOString()

  const [{ data: artikelList }, { data: agendaList }] = await Promise.all([
    supabase
      .from('artikel')
      .select('id, judul, slug, isi, kategori, tanggal_terbit')
      .eq('status', 'terbit')
      .order('tanggal_terbit', { ascending: false })
      .limit(3),
    supabase
      .from('agenda')
      .select('id, slug, judul, waktu, tempat, deskripsi')
      .eq('status', 'terbit')
      .gte('waktu', nowIso)
      .order('waktu', { ascending: true })
      .limit(3),
  ])

  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <PublicHeader />

      <main className="flex-1">
        {/* Sambutan / Hero */}
        <section className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 text-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <span className="inline-block rounded-full border border-emerald-400/30 bg-emerald-800/60 px-3 py-1 text-xs font-medium tracking-wide text-emerald-100">
              Yakin Usaha Sampai
            </span>
            <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">
              Himpunan Mahasiswa Islam Komisariat Universitas Banten Jaya
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
              Assalamu&apos;alaikum warahmatullahi wabarakatuh. Selamat datang di portal resmi HMI
              Komisariat Unbaja—pusat informasi organisasi, publikasi gagasan kader, serta arsip
              kegiatan dan kepengurusan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/profil"
                className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-emerald-900 shadow-sm transition hover:bg-emerald-50"
              >
                Kenali Profil Kami
              </Link>
              <Link
                href="/struktur"
                className="rounded-lg border border-emerald-300/40 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800/60"
              >
                Lihat Struktur Pengurus
              </Link>
            </div>
          </div>
        </section>

        {/* Berita & Artikel Terbaru */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Publikasi Kader
              </p>
              <h2 className="mt-1 text-2xl font-bold text-gray-900">Berita &amp; Artikel Terbaru</h2>
            </div>
            <Link
              href="/berita"
              className="text-sm font-semibold text-emerald-700 hover:underline"
            >
              Lihat semua &rarr;
            </Link>
          </div>

          {artikelList && artikelList.length > 0 ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {artikelList.map((item) => (
                <Link
                  key={item.id}
                  href={`/berita/${item.slug}`}
                  className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium capitalize text-emerald-800">
                        {item.kategori}
                      </span>
                      <time>{formatTanggal(item.tanggal_terbit)}</time>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-gray-900 line-clamp-2">
                      {item.judul}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600 line-clamp-3">
                      {item.isi || 'Artikel kader HMI Komisariat Unbaja.'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
              <p className="text-sm font-medium text-gray-700">
                Belum ada berita atau artikel yang diterbitkan.
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Karya tulis dan berita kegiatan kader akan tampil di sini setelah diterbitkan oleh
                admin konten.
              </p>
            </div>
          )}
        </section>

        {/* Agenda Terdekat */}
        <section className="border-y border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Jadwal Kegiatan
                </p>
                <h2 className="mt-1 text-2xl font-bold text-gray-900">Agenda Terdekat</h2>
              </div>
              <Link
                href="/agenda"
                className="text-sm font-semibold text-emerald-700 hover:underline"
              >
                Lihat semua &rarr;
              </Link>
            </div>

            {agendaList && agendaList.length > 0 ? (
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {agendaList.map((agenda) => (
                  <Link
                    key={agenda.id}
                    href={`/agenda/${agenda.slug}`}
                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-md"
                  >
                    <p className="text-xs font-semibold text-emerald-700">
                      {formatWaktuAgenda(agenda.waktu)}
                    </p>
                    <h3 className="mt-2 text-base font-bold text-gray-900">{agenda.judul}</h3>
                    {agenda.tempat && (
                      <p className="mt-1 text-xs text-gray-500">Lokasi: {agenda.tempat}</p>
                    )}
                    {agenda.deskripsi && (
                      <p className="mt-2 text-sm text-gray-600 line-clamp-3">{agenda.deskripsi}</p>
                    )}
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
                <p className="text-sm font-medium text-gray-700">
                  Belum ada agenda mendatang yang dijadwalkan.
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Informasi diskusi, kajian, dan kegiatan komisariat akan segera diperbarui.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Pilar Gerakan */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-gray-200 p-6">
              <h3 className="text-base font-bold text-gray-900">Perkaderan &amp; Intelektual</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Membina insan akademis yang bernapaskan Islam melalui kajian rutin, diskusi kritis,
                dan jenjang latihan kader.
              </p>
            </div>
            <div className="rounded-2xl border border-gray-200 p-6">
              <h3 className="text-base font-bold text-gray-900">Karya &amp; Literasi</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Mendokumentasikan pemikiran, opini, dan catatan kegiatan kader agar dapat dibaca
                lintas generasi.
              </p>
            </div>
            <div className="rounded-2xl border border-gray-200 p-6">
              <h3 className="text-base font-bold text-gray-900">Pengabdian &amp; Jejaring</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Menjaga kesinambungan organisasi antara pengurus aktif, kader, dan alumni di
                lingkungan Universitas Banten Jaya.
              </p>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
