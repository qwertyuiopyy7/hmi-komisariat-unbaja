'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdminKonten, slugifyText } from '@/utils/admin/staff-auth'
import {
  buildSafeStoragePath,
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  removeStorageObjectQuietly,
  validateUploadFile,
} from '@/utils/admin/storage'

export type AgendaActionState = {
  error?: string
}

const BUCKET = 'agenda-poster'

export async function saveAgendaAction(
  _prevState: AgendaActionState,
  formData: FormData
): Promise<AgendaActionState> {
  const { supabase } = await requireAdminKonten()

  const id = String(formData.get('id') ?? '').trim()
  const judul = String(formData.get('judul') ?? '').trim()
  const rawSlug = String(formData.get('slug') ?? '').trim()
  const rawWaktu = String(formData.get('waktu') ?? '').trim()
  const tempat = String(formData.get('tempat') ?? '').trim()
  const deskripsi = String(formData.get('deskripsi') ?? '').trim()
  const rawIntent = String(formData.get('intent') ?? 'draf').trim()
  const hapusPoster = formData.get('hapus_poster') === 'on'
  const posterFile = formData.get('poster')

  if (judul.length < 3 || judul.length > 200) {
    return { error: 'Judul agenda harus antara 3 hingga 200 karakter.' }
  }

  const parsedWaktu = new Date(rawWaktu)
  if (!rawWaktu || Number.isNaN(parsedWaktu.getTime())) {
    return { error: 'Format tanggal dan waktu agenda tidak valid.' }
  }

  const status = rawIntent === 'terbit' ? 'terbit' : 'draf'
  const slug = slugifyText(rawSlug || judul, 'agenda')

  let existingPosterUrl: string | null = null
  let oldSlug: string | null = null

  if (id) {
    const { data: existing, error: fetchErr } = await supabase
      .from('agenda')
      .select('id, slug, poster_url')
      .eq('id', id)
      .single()

    if (fetchErr || !existing) {
      return { error: 'Agenda tidak ditemukan.' }
    }
    existingPosterUrl = existing.poster_url
    oldSlug = existing.slug
  }

  let nextPosterUrl: string | null = hapusPoster ? null : existingPosterUrl

  if (posterFile instanceof File && posterFile.size > 0) {
    const fileErr = validateUploadFile(posterFile, IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, 'poster')
    if (fileErr) return { error: fileErr }

    const storagePath = buildSafeStoragePath(posterFile)
    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, posterFile, { contentType: posterFile.type, upsert: false })

    if (uploadErr) {
      return { error: `Gagal mengunggah poster: ${uploadErr.message}` }
    }

    nextPosterUrl = supabase.storage.from(BUCKET).getPublicUrl(storagePath).data.publicUrl
  }

  if (id) {
    const { error: updateErr } = await supabase
      .from('agenda')
      .update({
        judul,
        slug,
        waktu: parsedWaktu.toISOString(),
        tempat,
        deskripsi,
        poster_url: nextPosterUrl,
        status,
      })
      .eq('id', id)

    if (updateErr) {
      if (nextPosterUrl && nextPosterUrl !== existingPosterUrl) {
        await removeStorageObjectQuietly(supabase, BUCKET, nextPosterUrl)
      }
      if (updateErr.code === '23505') {
        return { error: 'Slug agenda sudah digunakan. Gunakan slug lain.' }
      }
      return { error: `Gagal memperbarui agenda: ${updateErr.message}` }
    }

    if (existingPosterUrl && existingPosterUrl !== nextPosterUrl) {
      await removeStorageObjectQuietly(supabase, BUCKET, existingPosterUrl)
    }
  } else {
    const { error: insertErr } = await supabase.from('agenda').insert({
      judul,
      slug,
      waktu: parsedWaktu.toISOString(),
      tempat,
      deskripsi,
      poster_url: nextPosterUrl,
      status,
    })

    if (insertErr) {
      if (nextPosterUrl) {
        await removeStorageObjectQuietly(supabase, BUCKET, nextPosterUrl)
      }
      if (insertErr.code === '23505') {
        return { error: 'Slug agenda sudah digunakan. Gunakan slug lain.' }
      }
      return { error: `Gagal menyimpan agenda: ${insertErr.message}` }
    }
  }

  revalidatePath('/')
  revalidatePath('/agenda')
  revalidatePath(`/agenda/${slug}`)
  if (oldSlug && oldSlug !== slug) revalidatePath(`/agenda/${oldSlug}`)
  revalidatePath('/sitemap.xml')
  revalidatePath('/admin/agenda')
  redirect('/admin/agenda')
}

export async function toggleAgendaStatusAction(formData: FormData) {
  const { supabase } = await requireAdminKonten()
  const id = String(formData.get('id') ?? '').trim()
  const nextStatus = String(formData.get('nextStatus') ?? '').trim()
  if (!id || (nextStatus !== 'draf' && nextStatus !== 'terbit')) return

  const { data: updated } = await supabase
    .from('agenda')
    .update({ status: nextStatus })
    .eq('id', id)
    .select('slug')
    .single()

  revalidatePath('/')
  revalidatePath('/agenda')
  if (updated?.slug) revalidatePath(`/agenda/${updated.slug}`)
  revalidatePath('/sitemap.xml')
  revalidatePath('/admin/agenda')
}

export async function deleteAgendaAction(formData: FormData) {
  const { supabase } = await requireAdminKonten()
  const id = String(formData.get('id') ?? '').trim()
  if (!id) return

  const { data: existing } = await supabase
    .from('agenda')
    .select('slug, poster_url')
    .eq('id', id)
    .single()

  await supabase.from('agenda').delete().eq('id', id)

  if (existing?.poster_url) {
    await removeStorageObjectQuietly(supabase, BUCKET, existing.poster_url)
  }

  revalidatePath('/')
  revalidatePath('/agenda')
  if (existing?.slug) revalidatePath(`/agenda/${existing.slug}`)
  revalidatePath('/sitemap.xml')
  revalidatePath('/admin/agenda')
}
