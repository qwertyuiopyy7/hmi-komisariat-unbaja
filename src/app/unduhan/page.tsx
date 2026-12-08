import type { Metadata } from 'next'
import { PublicHeader } from '@/components/public-header'
import { PublicFooter } from '@/components/public-footer'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Unduhan Dokumen | HMI Komisariat Unbaja',
  description: 'Dokumen publik, pedoman, dan materi HMI Komisariat Universitas Banten Jaya.',
}

type DokumenRow = {
  id: string
  judul: string
  deskripsi: string
  berkas: string
  kategori: string
  tipe_file: string
  ukuran_file: number
}

function formatUkuran(bytes: number) {
  if (!bytes || bytes <= 0) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function getFileLabel(tipe: string) {
  if (tipe.includes('pdf')) return 'PDF'
  if (tipe.includes('wordprocessingml')) return 'DOCX'
  if (tipe.includes('spreadsheetml')) return 'XLSX'
  return tipe || 'Berkas'
}

export default async function UnduhanPage() {
  const supabase = await createClient()

  const { data: docs } = await supabase
    .from('dokumen')
    .select('id, judul, deskripsi, berkas, kategori, tipe_file, ukuran_file')
    .eq('status', 'terbit')
    .eq('visibilitas', 'publik')
    .order('created_at', { ascending: false })

  const grouped = (docs ?? []).reduce<Record<string, DokumenRow[]>>((acc, item) => {
    const key = item.kategori || 'Umum'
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
              Arsip Publik
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Unduhan Dokumen
            </h1>
            <p className="mt-3 max-w-2xl text-base text-gray-600">
              Kumpulan dokumen publik, pedoman, dan materi perkaderan HMI Komisariat Unbaja.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          {Object.keys(grouped).length > 0 ? (
            <div className="space-y-10">
              {Object.entries(grouped).map(([kategori, items]) => (
                <div key={kategori}>
                  <h2 className="border-l-4 border-emerald-700 pl-3 text-lg font-bold capitalize text-gray-900">
                    {kategori}
                  </h2>
                  <div className="mt-4 divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    {items.map((doc) => {
                      const downloadUrl = doc.berkas.startsWith('http')
                        ? doc.berkas
                        : supabase.storage.from('dokumen-publik').getPublicUrl(doc.berkas).data
                            .publicUrl
                      return (
                        <div
                          key={doc.id}
                          className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                                {getFileLabel(doc.tipe_file)}
                              </span>
                              <span className="text-gray-500">{formatUkuran(doc.ukuran_file)}</span>
                            </div>
                            <h3 className="mt-1.5 text-base font-bold text-gray-900">
                              {doc.judul}
                            </h3>
                            {doc.deskripsi && (
                              <p className="mt-1 text-sm text-gray-600">{doc.deskripsi}</p>
                            )}
                          </div>

                          <a
                            href={downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            download
                            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900"
                          >
                            Unduh
                          </a>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
              <p className="text-sm font-medium text-gray-700">
                Belum ada dokumen publik yang tersedia untuk diunduh.
              </p>
            </div>
          )}
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
