import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { PublicHeader } from '@/components/public-header'
import { PublicFooter } from '@/components/public-footer'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Struktur Pengurus | HMI Komisariat Unbaja',
  description: 'Susunan pengurus dan bidang HMI Komisariat Unbaja per periode kepengurusan.',
}

type JabatanRow = {
  id: string
  bidang: string
  jabatan: string
  nama_pengurus: string
  foto_url: string | null
  urutan: number
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export default async function StrukturPage({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string }>
}) {
  const params = await searchParams
  const supabase = await createClient()

  const { data: periodeList } = await supabase
    .from('periode')
    .select('id, tahun_periode, nama_periode, is_aktif')
    .order('is_aktif', { ascending: false })
    .order('tahun_periode', { ascending: false })

  let activePeriode = null
  if (params.periode) {
    activePeriode = periodeList?.find((p) => p.id === params.periode) ?? null
    if (!activePeriode) {
      notFound()
    }
  } else {
    activePeriode =
      periodeList?.find((p) => p.is_aktif) ?? periodeList?.[0] ?? null
  }

  let jabatanList: JabatanRow[] = []
  if (activePeriode) {
    const { data } = await supabase
      .from('struktur_publik')
      .select('id, bidang, jabatan, nama_pengurus, foto_url, urutan')
      .eq('periode_id', activePeriode.id)
      .order('urutan', { ascending: true })
    jabatanList = data ?? []
  }

  const groupedByBidang = jabatanList.reduce<Record<string, JabatanRow[]>>((acc, item) => {
    const key = item.bidang || 'Pengurus Inti'
    if (!acc[key]) acc[key] = []
    acc[key].push(item)
    return acc
  }, {})

  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <PublicHeader />

      <main className="flex-1">
        <section className="border-b border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Kepengurusan
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Struktur Pengurus
            </h1>
            <p className="mt-3 max-w-2xl text-base text-gray-600">
              Susunan pengurus dan bidang kerja HMI Komisariat Unbaja lintas periode kepengurusan.
            </p>

            {periodeList && periodeList.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {periodeList.map((p) => {
                  const selected = activePeriode?.id === p.id
                  return (
                    <Link
                      key={p.id}
                      href={`/struktur?periode=${p.id}`}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
                        selected
                          ? 'bg-emerald-800 text-white shadow-sm'
                          : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {p.tahun_periode}
                      {p.is_aktif ? ' (Aktif)' : ''}
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          {activePeriode ? (
            <>
              <div className="mb-8">
                <h2 className="text-xl font-bold text-gray-900">
                  Periode {activePeriode.tahun_periode}
                </h2>
                {activePeriode.nama_periode && (
                  <p className="mt-1 text-sm text-gray-600">{activePeriode.nama_periode}</p>
                )}
              </div>

              {Object.keys(groupedByBidang).length > 0 ? (
                <div className="space-y-10">
                  {Object.entries(groupedByBidang).map(([bidang, items]) => (
                    <div key={bidang}>
                      <h3 className="border-l-4 border-emerald-700 pl-3 text-lg font-bold text-gray-900">
                        {bidang}
                      </h3>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((person) => (
                          <div
                            key={person.id}
                            className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
                          >
                            {person.foto_url ? (
                              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-emerald-100">
                                <Image
                                  src={person.foto_url}
                                  alt={person.nama_pengurus}
                                  fill
                                  sizes="56px"
                                  className="object-cover"
                                />
                              </div>
                            ) : (
                              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
                                {getInitials(person.nama_pengurus) || 'HMI'}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-gray-900">
                                {person.nama_pengurus}
                              </p>
                              <p className="mt-0.5 text-xs font-medium text-emerald-700">
                                {person.jabatan}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
                  <p className="text-sm font-medium text-gray-700">
                    Data pengurus publik untuk periode {activePeriode.tahun_periode} belum
                    tersedia.
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
              <p className="text-sm font-medium text-gray-700">
                Data periode dan struktur pengurus belum tersedia.
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Admin konten dapat menambahkan periode dan susunan jabatan melalui dasbor pengurus.
              </p>
            </div>
          )}
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
