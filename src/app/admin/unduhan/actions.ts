'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdminKonten } from '@/utils/admin/staff-auth'
import {
  buildSafeStoragePath,
  DOC_MIME_TYPES,
  MAX_DOC_BYTES,
  removeStorageObjectQuietly,
  validateUploadFile,
} from '@/utils/admin/storage'

export type UnduhanActionState = {
  error?: string
}

function getBucketForVisibility(visibilitas: string) {
  return visibilitas === 'internal' ? 'dokumen-internal' : 'dokumen-publik'
}

export async function saveDokumenAction(
  _prevState: UnduhanActionState,
  formData: FormData
): Promise<UnduhanActionState> {
  const { supabase } = await requireAdminKonten()

  const id = String(formData.get('id') ?? '').trim()
  const judul = String(formData.get('judul') ?? '').trim()
  const deskripsi = String(formData.get('deskripsi') ?? '').trim()
  const kategori = String(formData.get('kategori') ?? 'umum').trim().toLowerCase() || 'umum'
  const rawVisibilitas = String(formData.get('visibilitas') ?? 'publik').trim()
  const visibilitas = rawVisibilitas === 'internal' ? 'internal' : 'publik'
  const rawIntent = String(formData.get('intent') ?? 'draf').trim()
  const status = rawIntent === 'terbit' ? 'terbit' : 'draf'
  const berkasFile = formData.get('berkas')

  if (judul.length < 3 || judul.length > 200) {
    return { error: 'Judul dokumen harus antara 3 hingga 200 karakter.' }
  }

  let existingDoc: {
    berkas: string
    visibilitas: string
    tipe_file: string
    ukuran_file: number
  } | null = null

  if (id) {
    const { data, error } = await supabase
      .from('dokumen')
      .select('berkas, visibilitas, tipe_file, ukuran_file')
      .eq('id', id)
      .single()

    if (error || !data) {
      return { error: 'Dokumen tidak ditemukan.' }
    }
    existingDoc = data
  }

  const hasNewFile = berkasFile instanceof File && berkasFile.size > 0
  if (!id && !hasNewFile) {
    return { error: 'Berkas dokumen (PDF/DOCX/XLSX) wajib diunggah.' }
  }

  const targetBucket = getBucketForVisibility(visibilitas)
  let nextBerkas = existingDoc?.berkas ?? ''
  let nextTipe = existingDoc?.tipe_file ?? ''
  let nextUkuran = existingDoc?.ukuran_file ?? 0

  if (hasNewFile) {
    const fileErr = validateUploadFile(berkasFile, DOC_MIME_TYPES, MAX_DOC_BYTES, 'dokumen')
    if (fileErr) return { error: fileErr }

    const path = buildSafeStoragePath(berkasFile)
    const { error: uploadErr } = await supabase.storage
      .from(targetBucket)
      .upload(path, berkasFile, { contentType: berkasFile.type, upsert: false })

    if (uploadErr) {
      return { error: `Gagal mengunggah dokumen: ${uploadErr.message}` }
    }

    nextBerkas = path
    nextTipe = berkasFile.type
    nextUkuran = berkasFile.size
  } else if (existingDoc && existingDoc.visibilitas !== visibilitas) {
    return {
      error:
        'Untuk memindahkan visibilitas antara Publik dan Internal, unggah ulang berkas dokumennya.',
    }
  }

  if (id && existingDoc) {
    const { error: updateErr } = await supabase
      .from('dokumen')
      .update({
        judul,
        deskripsi,
        kategori,
        visibilitas,
        status,
        berkas: nextBerkas,
        tipe_file: nextTipe,
        ukuran_file: nextUkuran,
      })
      .eq('id', id)

    if (updateErr) {
      if (hasNewFile) {
        await removeStorageObjectQuietly(supabase, targetBucket, nextBerkas)
      }
      return { error: `Gagal memperbarui dokumen: ${updateErr.message}` }
    }

    if (hasNewFile && existingDoc.berkas) {
      await removeStorageObjectQuietly(
        supabase,
        getBucketForVisibility(existingDoc.visibilitas),
        existingDoc.berkas
      )
    }
  } else {
    const { error: insertErr } = await supabase.from('dokumen').insert({
      judul,
      deskripsi,
      kategori,
      visibilitas,
      status,
      berkas: nextBerkas,
      tipe_file: nextTipe,
      ukuran_file: nextUkuran,
    })

    if (insertErr) {
      if (hasNewFile) {
        await removeStorageObjectQuietly(supabase, targetBucket, nextBerkas)
      }
      return { error: `Gagal menyimpan dokumen: ${insertErr.message}` }
    }
  }

  revalidatePath('/unduhan')
  revalidatePath('/admin/unduhan')
  redirect('/admin/unduhan')
}

export async function toggleDokumenStatusAction(formData: FormData) {
  const { supabase } = await requireAdminKonten()
  const id = String(formData.get('id') ?? '').trim()
  const nextStatus = String(formData.get('nextStatus') ?? '').trim()
  if (!id || (nextStatus !== 'draf' && nextStatus !== 'terbit')) return

  await supabase.from('dokumen').update({ status: nextStatus }).eq('id', id)
  revalidatePath('/unduhan')
  revalidatePath('/admin/unduhan')
}

export async function deleteDokumenAction(formData: FormData) {
  const { supabase } = await requireAdminKonten()
  const id = String(formData.get('id') ?? '').trim()
  if (!id) return

  const { data: existing } = await supabase
    .from('dokumen')
    .select('berkas, visibilitas')
    .eq('id', id)
    .single()

  await supabase.from('dokumen').delete().eq('id', id)

  if (existing?.berkas) {
    await removeStorageObjectQuietly(
      supabase,
      getBucketForVisibility(existing.visibilitas),
      existing.berkas
    )
  }

  revalidatePath('/unduhan')
  revalidatePath('/admin/unduhan')
}
