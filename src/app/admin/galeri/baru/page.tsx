import { requireAdminKonten } from '@/utils/admin/staff-auth'
import { AlbumForm } from '../album-form'

export default async function AdminGaleriBaruPage() {
  await requireAdminKonten()

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-bold text-gray-900">Buat Album Galeri Baru</h1>
      <p className="mt-1 text-sm text-gray-600">
        Setelah album disimpan, Anda dapat langsung mengunggah banyak foto ke dalam album tersebut.
      </p>
      <AlbumForm />
    </section>
  )
}
