'use server'

import { revalidatePath } from 'next/cache'
import { requireAdminKonten } from '@/utils/admin/staff-auth'
import {
  buildSafeStoragePath,
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  removeStorageObjectQuietly,
  validateUploadFile,
} from '@/utils/admin/storage'

export type StrukturActionState = {
  error?: string
  success?: string
}

const BUCKET = 'pengurus-foto'

export async function createPeriodeAction(
  _prevState: StrukturActionState,
  formData: FormData
): Promise<StrukturActionState> {
  const { supabase } = await requireAdminKonten()

  const tahunPeriode = String(formData.get('tahun_periode') ?? '').trim()
  const namaPeriode = String(formData.get('nama_periode') ?? '').trim() || null
  const isAktif = formData.get('is_aktif') === 'on'

  if (tahunPeriode.length < 4 || tahunPeriode.length > 50) {
    return { error: 'Tahun periode harus antara 4 hingga 50 karakter (mis. 2025-2026).' }
  }

  if (isAktif) {
    await supabase.from('periode').update({ is_aktif: false }).eq('is_aktif', true)
  }

  const { error } = await supabase.from('periode').insert({
    tahun_periode: tahunPeriode,
    nama_periode: namaPeriode,
    is_aktif: isAktif,
  })

  if (error) {
    if (error.code === '23505') {
      return { error: 'Tahun periode tersebut sudah ada.' }
    }
    return { error: `Gagal menambah periode: ${error.message}` }
  }

  revalidatePath('/struktur')
  revalidatePath('/admin/struktur')
  return { success: `Periode ${tahunPeriode} berhasil ditambahkan.` }
}

export async function setActivePeriodeAction(formData: FormData) {
  const { supabase } = await requireAdminKonten()
  const id = String(formData.get('id') ?? '').trim()
  if (!id) return

  await supabase.from('periode').update({ is_aktif: false }).eq('is_aktif', true)
  await supabase.from('periode').update({ is_aktif: true }).eq('id', id)

  revalidatePath('/struktur')
  revalidatePath('/admin/struktur')
}

export async function deletePeriodeAction(
  _prevState: StrukturActionState,
  formData: FormData
): Promise<StrukturActionState> {
  const { supabase } = await requireAdminKonten()
  const id = String(formData.get('id') ?? '').trim()
  if (!id) return { error: 'ID periode tidak valid.' }

  const { count } = await supabase
    .from('jabatan')
    .select('id', { count: 'exact', head: true })
    .eq('periode_id', id)

  if ((count ?? 0) > 0) {
    return {
      error:
        'Periode ini masih memiliki data jabatan dan tidak boleh dihapus demi menjaga arsip kepengurusan.',
    }
  }

  const { error } = await supabase.from('periode').delete().eq('id', id)
  if (error) {
    return { error: `Gagal menghapus periode: ${error.message}` }
  }

  revalidatePath('/struktur')
  revalidatePath('/admin/struktur')
  return { success: 'Periode kosong berhasil dihapus.' }
}

export async function saveJabatanAction(
  _prevState: StrukturActionState,
  formData: FormData
): Promise<StrukturActionState> {
  const { supabase, profile } = await requireAdminKonten()

  const periodeId = String(formData.get('periode_id') ?? '').trim()
  const bidang = String(formData.get('bidang') ?? '').trim()
  const jabatan = String(formData.get('jabatan') ?? '').trim()
  let namaPengurus = String(formData.get('nama_pengurus') ?? '').trim()
  const urutan = Number.parseInt(String(formData.get('urutan') ?? '0'), 10) || 0
  const rawAnggotaId = String(formData.get('anggota_id') ?? '').trim()
  let tampilPublik = formData.get('tampil_publik') === 'on'
  const fotoFile = formData.get('foto')

  if (!periodeId) return { error: 'Periode wajib dipilih.' }
  if (bidang.length < 2 || bidang.length > 100) {
    return { error: 'Nama bidang harus antara 2 hingga 100 karakter.' }
  }
  if (jabatan.length < 2 || jabatan.length > 100) {
    return { error: 'Nama jabatan harus antara 2 hingga 100 karakter.' }
  }

  let anggotaId: string | null = null
  if (rawAnggotaId && profile.peran === 'super_admin') {
    const { data: anggota, error: angErr } = await supabase
      .from('anggota')
      .select('id, nama, persetujuan_struktur')
      .eq('id', rawAnggotaId)
      .single()

    if (angErr || !anggota) {
      return { error: 'Anggota yang dipilih tidak ditemukan.' }
    }
    anggotaId = anggota.id
    if (!namaPengurus) {
      namaPengurus = anggota.nama
    }
    if (!anggota.persetujuan_struktur) {
      tampilPublik = false
    }
  }

  if (namaPengurus.length < 2 || namaPengurus.length > 150) {
    return { error: 'Nama pengurus harus antara 2 hingga 150 karakter.' }
  }

  let fotoUrl: string | null = null
  if (fotoFile instanceof File && fotoFile.size > 0) {
    const fileErr = validateUploadFile(fotoFile, IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, 'foto pengurus')
    if (fileErr) return { error: fileErr }

    const path = buildSafeStoragePath(fotoFile)
    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, fotoFile, { contentType: fotoFile.type, upsert: false })

    if (uploadErr) {
      return { error: `Gagal mengunggah foto: ${uploadErr.message}` }
    }
    fotoUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
  }

  const { error: insertErr } = await supabase.from('jabatan').insert({
    periode_id: periodeId,
    bidang,
    jabatan,
    nama_pengurus: namaPengurus,
    foto_url: fotoUrl,
    urutan,
    anggota_id: anggotaId,
    tampil_publik: tampilPublik,
  })

  if (insertErr) {
    if (fotoUrl) await removeStorageObjectQuietly(supabase, BUCKET, fotoUrl)
    return { error: `Gagal menambah jabatan: ${insertErr.message}` }
  }

  revalidatePath('/struktur')
  revalidatePath('/admin/struktur')
  return {
    success:
      anggotaId && !tampilPublik
        ? 'Jabatan disimpan (disembunyikan dari publik karena anggota belum menyetujui tampil di struktur).'
        : 'Jabatan pengurus berhasil ditambahkan.',
  }
}

export async function deleteJabatanAction(formData: FormData) {
  const { supabase } = await requireAdminKonten()
  const id = String(formData.get('id') ?? '').trim()
  if (!id) return

  const { data: existing } = await supabase
    .from('jabatan')
    .select('foto_url')
    .eq('id', id)
    .single()

  await supabase.from('jabatan').delete().eq('id', id)

  if (existing?.foto_url) {
    await removeStorageObjectQuietly(supabase, BUCKET, existing.foto_url)
  }

  revalidatePath('/struktur')
  revalidatePath('/admin/struktur')
}
