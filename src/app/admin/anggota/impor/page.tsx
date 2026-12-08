import Link from 'next/link'
import { requireSuperAdmin } from '@/utils/admin/staff-auth'
import { ImportCsvClient } from './import-csv-client'

export default async function AdminAnggotaImporPage() {
  await requireSuperAdmin()

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Impor CSV Anggota</h1>
          <p className="mt-1 text-sm text-gray-600">
            Unggah data kader/alumni secara massal dengan validasi dan pratinjau sebelum simpan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/admin/anggota/template"
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            Unduh Template CSV
          </a>
          <Link
            href="/admin/anggota"
            className="rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            Kembali
          </Link>
        </div>
      </div>

      <ImportCsvClient />
    </section>
  )
}
