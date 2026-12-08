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

export type GaleriActionState = {
  error?: string
  success?: string
}

const BUCKET = 'galeri'

export async function saveAlbumAction(
  _prevState: GaleriActionState,
  formData: FormData
): Promise<GaleriActionState> {
  const { supabase } = await requireAdminKonten()

  const id = String(formData.get('id') ?? '').trim()
  const judul = String(formData.get('judul') ?? '').trim()
  const rawSlug = String(formData.get('slug') ?? '').trim()
  const tanggal = String(formData.get('tanggal') ?? '').trim()
  const deskripsi = String(formData.get('deskripsi') ?? '').trim() || null
  const rawIntent = String(formData.get('intent') ?? 'draf').trim()
  const sampulFile = formData.get('sampul')

  if (judul.length < 3 || judul.length > 200) {
    return { error: 'Judul album harus antara 3 hingga 200 karakter.' }
  }

  if (!tanggal || Number.isNaN(Date.parse(tanggal))) {
    return { error: 'Format tanggal album tidak valid.' }
  }

  const status = rawIntent === 'terbit' ? 'terbit' : 'draf'
  const slug = slugifyText(rawSlug || judul, 'album')

  let existingSampul: string | null = null
  let oldSlug: string | null = null

  if (id) {
    const { data: existing, error: fetchErr } = await supabase
      .from('album')
      .select('id, slug, sampul_url')
      .eq('id', id)
      .single()

    if (fetchErr || !existing) {
      return { error: 'Album tidak ditemukan.' }
    }
    existingSampul = existing.sampul_url
    oldSlug = existing.slug
  }

  let nextSampul = existingSampul

  if (sampulFile instanceof File && sampulFile.size > 0) {
    const err = validateUploadFile(sampulFile, IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, 'sampul')
    if (err) return { error: err }

    const path = buildSafeStoragePath(sampulFile, 'sampul')
    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, sampulFile, { contentType: sampulFile.type, upsert: false })

    if (uploadErr) {
      return { error: `Gagal mengunggah sampul: ${uploadErr.message}` }
    }

    nextSampul = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
  }

  let targetId = id

  if (id) {
    const { error: updateErr } = await supabase
      .from('album')
      .update({ judul, slug, tanggal, deskripsi, sampul_url: nextSampul, status })
      .eq('id', id)

    if (updateErr) {
      if (nextSampul && nextSampul !== existingSampul) {
        await removeStorageObjectQuietly(supabase, BUCKET, nextSampul)
      }
      if (updateErr.code === '23505') {
        return { error: 'Slug album sudah digunakan.' }
      }
      return { error: `Gagal memperbarui album: ${updateErr.message}` }
    }

    if (existingSampul && existingSampul !== nextSampul) {
      await removeStorageObjectQuietly(supabase, BUCKET, existingSampul)
    }
  } else {
    const { data: inserted, error: insertErr } = await supabase
      .from('album')
      .insert({ judul, slug, tanggal, deskripsi, sampul_url: nextSampul, status })
      .select('id')
      .single()

    if (insertErr || !inserted) {
      if (nextSampul) {
        await removeStorageObjectQuietly(supabase, BUCKET, nextSampul)
      }
      if (insertErr?.code === '23505') {
        return { error: 'Slug album sudah digunakan.' }
      }
      return { error: `Gagal membuat album: ${insertErr?.message ?? 'unknown'}` }
    }
    targetId = inserted.id
  }

  revalidatePath('/galeri')
  revalidatePath(`/galeri/${slug}`)
  if (oldSlug && oldSlug !== slug) revalidatePath(`/galeri/${oldSlug}`)
  revalidatePath('/sitemap.xml')
  revalidatePath('/admin/galeri')
  redirect(`/admin/galeri/${targetId}/edit`)
}

export async function toggleAlbumStatusAction(formData: FormData) {
  const { supabase } = await requireAdminKonten()
  const id = String(formData.get('id') ?? '').trim()
  const nextStatus = String(formData.get('nextStatus') ?? '').trim()
  if (!id || (nextStatus !== 'draf' && nextStatus !== 'terbit')) return

  const { data: updated } = await supabase
    .from('album')
    .update({ status: nextStatus })
    .eq('id', id)
    .select('slug')
    .single()

  revalidatePath('/galeri')
  if (updated?.slug) revalidatePath(`/galeri/${updated.slug}`)
  revalidatePath('/sitemap.xml')
  revalidatePath('/admin/galeri')
}

export async function deleteAlbumAction(formData: FormData) {
  const { supabase } = await requireAdminKonten()
  const id = String(formData.get('id') ?? '').trim()
  if (!id) return

  const [{ data: album }, { data: photos }] = await Promise.all([
    supabase.from('album').select('slug, sampul_url').eq('id', id).single(),
    supabase.from('foto').select('berkas_foto').eq('album_id', id),
  ])

  await supabase.from('album').delete().eq('id', id)

  if (album?.sampul_url) {
    await removeStorageObjectQuietly(supabase, BUCKET, album.sampul_url)
  }
  for (const p of photos ?? []) {
    await removeStorageObjectQuietly(supabase, BUCKET, p.berkas_foto)
  }

  revalidatePath('/galeri')
  if (album?.slug) revalidatePath(`/galeri/${album.slug}`)
  revalidatePath('/sitemap.xml')
  revalidatePath('/admin/galeri')
}

export async function uploadAlbumPhotosAction(
  _prevState: GaleriActionState,
  formData: FormData
): Promise<GaleriActionState> {
  const { supabase } = await requireAdminKonten()
  const albumId = String(formData.get('album_id') ?? '').trim()
  const defaultKeterangan = String(formData.get('keterangan') ?? '').trim() || null
  const files = formData
    .getAll('fotos')
    .filter((f): f is File => f instanceof File && f.size > 0)

  if (!albumId) return { error: 'ID album tidak valid.' }
  if (files.length === 0) return { error: 'Pilih minimal satu foto untuk diunggah.' }

  for (const file of files) {
    const err = validateUploadFile(file, IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, file.name)
    if (err) return { error: err }
  }

  const [{ data: album }, { data: lastFoto }] = await Promise.all([
    supabase.from('album').select('id, slug, sampul_url').eq('id', albumId).single(),
    supabase
      .from('foto')
      .select('urutan')
      .eq('album_id', albumId)
      .order('urutan', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  if (!album) return { error: 'Album tidak ditemukan.' }

  let nextOrder = (lastFoto?.urutan ?? 0) + 1
  const uploadedUrls: string[] = []
  const rowsToInsert: {
    album_id: string
    berkas_foto: string
    keterangan: string | null
    urutan: number
  }[] = []

  for (const file of files) {
    const path = buildSafeStoragePath(file, albumId)
    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false })

    if (uploadErr) {
      for (const u of uploadedUrls) {
        await removeStorageObjectQuietly(supabase, BUCKET, u)
      }
      return { error: `Gagal mengunggah ${file.name}: ${uploadErr.message}` }
    }

    const publicUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
    uploadedUrls.push(publicUrl)
    rowsToInsert.push({
      album_id: albumId,
      berkas_foto: publicUrl,
      keterangan: defaultKeterangan,
      urutan: nextOrder++,
    })
  }

  const { error: insertErr } = await supabase.from('foto').insert(rowsToInsert)
  if (insertErr) {
    for (const u of uploadedUrls) {
      await removeStorageObjectQuietly(supabase, BUCKET, u)
    }
    return { error: `Gagal menyimpan data foto: ${insertErr.message}` }
  }

  if (!album.sampul_url && uploadedUrls[0]) {
    await supabase.from('album').update({ sampul_url: uploadedUrls[0] }).eq('id', albumId)
  }

  revalidatePath('/galeri')
  revalidatePath(`/galeri/${album.slug}`)
  revalidatePath(`/admin/galeri/${albumId}/edit`)
  return { success: `${rowsToInsert.length} foto berhasil diunggah.` }
}

export async function updateFotoMetaAction(formData: FormData) {
  const { supabase } = await requireAdminKonten()
  const fotoId = String(formData.get('foto_id') ?? '').trim()
  const albumId = String(formData.get('album_id') ?? '').trim()
  const keterangan = String(formData.get('keterangan') ?? '').trim() || null
  const urutan = Number.parseInt(String(formData.get('urutan') ?? '0'), 10) || 0
  const setAsSampul = formData.get('set_sampul') === '1'

  if (!fotoId || !albumId) return

  const { data: foto } = await supabase
    .from('foto')
    .select('berkas_foto')
    .eq('id', fotoId)
    .single()

  await supabase.from('foto').update({ keterangan, urutan }).eq('id', fotoId)

  if (setAsSampul && foto?.berkas_foto) {
    await supabase.from('album').update({ sampul_url: foto.berkas_foto }).eq('id', albumId)
  }

  const { data: album } = await supabase
    .from('album')
    .select('slug')
    .eq('id', albumId)
    .single()

  revalidatePath('/galeri')
  if (album?.slug) revalidatePath(`/galeri/${album.slug}`)
  revalidatePath(`/admin/galeri/${albumId}/edit`)
}

export async function deleteFotoAction(formData: FormData) {
  const { supabase } = await requireAdminKonten()
  const fotoId = String(formData.get('foto_id') ?? '').trim()
  const albumId = String(formData.get('album_id') ?? '').trim()
  if (!fotoId || !albumId) return

  const [{ data: foto }, { data: album }] = await Promise.all([
    supabase.from('foto').select('berkas_foto').eq('id', fotoId).single(),
    supabase.from('album').select('slug, sampul_url').eq('id', albumId).single(),
  ])

  await supabase.from('foto').delete().eq('id', fotoId)

  if (foto?.berkas_foto) {
    if (album?.sampul_url === foto.berkas_foto) {
      await supabase.from('album').update({ sampul_url: null }).eq('id', albumId)
    }
    await removeStorageObjectQuietly(supabase, BUCKET, foto.berkas_foto)
  }

  revalidatePath('/galeri')
  if (album?.slug) revalidatePath(`/galeri/${album.slug}`)
  revalidatePath(`/admin/galeri/${albumId}/edit`)
}
