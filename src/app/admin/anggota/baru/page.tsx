import { requireSuperAdmin } from '@/utils/admin/staff-auth'
import { AnggotaForm } from '../anggota-form'

export default async function AdminAnggotaBaruPage() {
  await requireSuperAdmin()

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-bold text-gray-900">Tambah Data Anggota</h1>
      <p className="mt-1 text-sm text-gray-600">
        Pastikan anggota telah memberikan persetujuan penyimpanan data pribadi (UU PDP).
      </p>
      <AnggotaForm />
    </section>
  )
}
