import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { ArtikelForm } from '../../artikel-form'

export default async function AdminArtikelEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const [{ data: profile }, { data: artikel }] = await Promise.all([
    supabase.from('profiles').select('peran').eq('id', user.id).single(),
    supabase
      .from('artikel')
      .select('id, judul, slug, kategori, gambar_sampul, isi, status, penulis_id')
      .eq('id', id)
      .single(),
  ])

  if (!artikel) {
    notFound()
  }

  const canPublish =
    profile?.peran === 'admin_konten' || profile?.peran === 'super_admin'

  if (!canPublish && (artikel.penulis_id !== user.id || artikel.status !== 'draf')) {
    redirect('/admin/artikel')
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-bold text-gray-900">Edit Artikel</h1>
      <p className="mt-1 text-sm text-gray-600">
        Perbarui isi atau status artikel Anda.
      </p>

      <ArtikelForm artikel={artikel} canPublish={canPublish} />
    </section>
  )
}
