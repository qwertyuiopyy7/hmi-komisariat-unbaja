import { notFound } from 'next/navigation'
import { requireSuperAdmin } from '@/utils/admin/staff-auth'
import { AnggotaForm } from '../../anggota-form'

export default async function AdminAnggotaEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { supabase } = await requireSuperAdmin()

  const { data: anggota } = await supabase
    .from('anggota')
    .select(
      'id, nama, angkatan, fakultas, prodi, tahun_lk1, status, kontak, pekerjaan, persetujuan_at, persetujuan_cara, persetujuan_struktur'
    )
    .eq('id', id)
    .single()

  if (!anggota) notFound()

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-bold text-gray-900">Edit Data Anggota</h1>
      <p className="mt-1 text-sm text-gray-600">Perbarui biodata kader atau alumni.</p>
      <AnggotaForm anggota={anggota} />
    </section>
  )
}
