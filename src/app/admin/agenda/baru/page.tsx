import { requireAdminKonten } from '@/utils/admin/staff-auth'
import { AgendaForm } from '../agenda-form'

export default async function AdminAgendaBaruPage() {
  await requireAdminKonten()

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-bold text-gray-900">Tambah Agenda Baru</h1>
      <p className="mt-1 text-sm text-gray-600">
        Isi informasi jadwal, tempat, poster, dan deskripsi kegiatan.
      </p>
      <AgendaForm />
    </section>
  )
}
