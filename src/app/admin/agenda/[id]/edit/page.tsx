import { notFound } from 'next/navigation'
import { requireAdminKonten } from '@/utils/admin/staff-auth'
import { AgendaForm } from '../../agenda-form'

export default async function AdminAgendaEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { supabase } = await requireAdminKonten()

  const { data: agenda } = await supabase
    .from('agenda')
    .select('id, slug, judul, waktu, tempat, deskripsi, poster_url, status')
    .eq('id', id)
    .single()

  if (!agenda) notFound()

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-bold text-gray-900">Edit Agenda</h1>
      <p className="mt-1 text-sm text-gray-600">Perbarui detail agenda kegiatan.</p>
      <AgendaForm agenda={agenda} />
    </section>
  )
}
