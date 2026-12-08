import { requireAdminKonten } from '@/utils/admin/staff-auth'
import { DokumenForm } from '../dokumen-form'

export default async function AdminUnduhanBaruPage() {
  await requireAdminKonten()

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-bold text-gray-900">Unggah Dokumen Baru</h1>
      <p className="mt-1 text-sm text-gray-600">
        Unggah berkas PDF, DOCX, atau XLSX (maksimal 10 MB).
      </p>
      <DokumenForm />
    </section>
  )
}
