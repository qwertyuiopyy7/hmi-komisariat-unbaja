import { createClient } from '@/utils/supabase/server'
import { ArtikelForm } from '../artikel-form'

export default async function AdminArtikelBaruPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = user
    ? await supabase.from('profiles').select('peran').eq('id', user.id).single()
    : { data: null }

  const canPublish =
    profile?.peran === 'admin_konten' || profile?.peran === 'super_admin'

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-bold text-gray-900">Tulis Artikel Baru</h1>
      <p className="mt-1 text-sm text-gray-600">
        Lengkapi judul, kategori, dan isi artikel di bawah ini.
      </p>

      <ArtikelForm canPublish={canPublish} />
    </section>
  )
}
