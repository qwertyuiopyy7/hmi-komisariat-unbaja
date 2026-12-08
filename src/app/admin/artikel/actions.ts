'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export type ArtikelActionState = {
  error?: string
}

const ALLOWED_ROLES = new Set(['penulis', 'admin_konten', 'super_admin'])
const VALID_KATEGORI = new Set(['berita', 'opini', 'kajian', 'rilis'])

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return base || `artikel-${Date.now()}`
}

async function getCurrentStaff() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, peran, status_aktif')
    .eq('id', user.id)
    .single()

  if (!profile || profile.status_aktif !== true || !ALLOWED_ROLES.has(profile.peran)) {
    redirect('/login')
  }

  return { supabase, user, profile }
}

export async function saveArtikelAction(
  _prevState: ArtikelActionState,
  formData: FormData
): Promise<ArtikelActionState> {
  const { supabase, user, profile } = await getCurrentStaff()

  const id = String(formData.get('id') ?? '').trim()
  const judul = String(formData.get('judul') ?? '').trim()
  const rawSlug = String(formData.get('slug') ?? '').trim()
  const rawKategori = String(formData.get('kategori') ?? 'berita').trim().toLowerCase()
  const isi = String(formData.get('isi') ?? '').trim()
  const gambarSampul = String(formData.get('gambar_sampul') ?? '').trim() || null
  const rawIntent = String(formData.get('intent') ?? 'draf').trim()

  if (!judul) {
    return { error: 'Judul artikel wajib diisi.' }
  }

  const kategori = VALID_KATEGORI.has(rawKategori) ? rawKategori : 'berita'
  const slug = slugify(rawSlug || judul)
  const canPublish = profile.peran === 'admin_konten' || profile.peran === 'super_admin'
  const targetStatus = canPublish && rawIntent === 'terbit' ? 'terbit' : 'draf'

  if (id) {
    // Update artikel yang ada
    const { data: existing, error: fetchErr } = await supabase
      .from('artikel')
      .select('id, penulis_id, status, tanggal_terbit')
      .eq('id', id)
      .single()

    if (fetchErr || !existing) {
      return { error: 'Artikel tidak ditemukan.' }
    }

    if (!canPublish && (existing.penulis_id !== user.id || existing.status !== 'draf')) {
      return { error: 'Anda hanya dapat mengedit draf milik Anda sendiri.' }
    }

    const updatePayload = {
      judul,
      slug,
      kategori,
      isi,
      gambar_sampul: gambarSampul,
      status: targetStatus,
      tanggal_terbit:
        targetStatus === 'terbit'
          ? existing.tanggal_terbit ?? new Date().toISOString()
          : null,
    }

    const { error: updateErr } = await supabase
      .from('artikel')
      .update(updatePayload)
      .eq('id', id)

    if (updateErr) {
      if (updateErr.code === '23505') {
        return { error: 'Slug sudah digunakan oleh artikel lain. Gunakan slug berbeda.' }
      }
      return { error: `Gagal memperbarui artikel: ${updateErr.message}` }
    }
  } else {
    // Buat artikel baru
    const insertPayload = {
      judul,
      slug,
      kategori,
      isi,
      gambar_sampul: gambarSampul,
      penulis_id: user.id,
      status: targetStatus,
      tanggal_terbit: targetStatus === 'terbit' ? new Date().toISOString() : null,
    }

    const { error: insertErr } = await supabase.from('artikel').insert(insertPayload)

    if (insertErr) {
      if (insertErr.code === '23505') {
        return { error: 'Slug sudah digunakan oleh artikel lain. Gunakan slug berbeda.' }
      }
      return { error: `Gagal menyimpan artikel: ${insertErr.message}` }
    }
  }

  revalidatePath('/')
  revalidatePath('/berita')
  revalidatePath(`/berita/${slug}`)
  revalidatePath('/admin/artikel')
  redirect('/admin/artikel')
}

export async function deleteArtikelAction(formData: FormData) {
  const { supabase, user, profile } = await getCurrentStaff()
  const id = String(formData.get('id') ?? '').trim()
  if (!id) return

  const canManageAll = profile.peran === 'admin_konten' || profile.peran === 'super_admin'

  let query = supabase.from('artikel').delete().eq('id', id)
  if (!canManageAll) {
    query = query.eq('penulis_id', user.id).eq('status', 'draf')
  }

  await query
  revalidatePath('/')
  revalidatePath('/berita')
  revalidatePath('/admin/artikel')
}
