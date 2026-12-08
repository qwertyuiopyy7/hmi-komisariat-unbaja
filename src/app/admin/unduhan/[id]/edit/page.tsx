import { notFound } from 'next/navigation'
import { requireAdminKonten } from '@/utils/admin/staff-auth'
import { DokumenForm } from '../../dokumen-form'

export default async function AdminUnduhanEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { supabase } = await requireAdminKonten()

  const { data: dokumen } = await supabase
    .from('dokumen')
    .select('id, judul, deskripsi, kategori, visibilitas, status, berkas')
    .eq('id', id)
    .single()

  if (!dokumen) notFound()

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-bold text-gray-900">Edit Dokumen</h1>
      <p className="mt-1 text-sm text-gray-600">Perbarui detail atau ganti berkas dokumen.</p>
      <DokumenForm dokumen={dokumen} />
    </section>
  )
}
