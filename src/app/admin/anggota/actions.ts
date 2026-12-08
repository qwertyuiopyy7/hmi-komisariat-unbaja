'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireSuperAdmin } from '@/utils/admin/staff-auth'
import { parseCsvText } from '@/utils/admin/csv'

export type AnggotaActionState = {
  error?: string
}

export type CsvValidRow = {
  nama: string
  angkatan: number | null
  fakultas: string | null
  prodi: string | null
  tahun_lk1: number | null
  status: 'kader' | 'alumni'
  kontak: string | null
  pekerjaan: string | null
  persetujuan_pdp: boolean
  persetujuan_at: string
  persetujuan_cara: 'formulir_online' | 'formulir_kertas' | 'lisan_tercatat'
  persetujuan_struktur: boolean
}

export type CsvPreviewState = {
  error?: string
  success?: string
  totalRows?: number
  validRows?: CsvValidRow[]
  errors?: { line: number; message: string }[]
  duplicates?: { line: number; reason: string }[]
}

const VALID_STATUS = new Set(['kader', 'alumni'])
const VALID_CARA = new Set(['formulir_online', 'formulir_kertas', 'lisan_tercatat'])
const MAX_CSV_BYTES = 2 * 1024 * 1024 // 2 MB
const MAX_CSV_ROWS = 500

function parseOptionalYear(raw: string, label: string): { value: number | null; error?: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { value: null }
  const num = Number.parseInt(trimmed, 10)
  if (!Number.isFinite(num) || String(num) !== trimmed || num < 1947 || num > 2100) {
    return { value: null, error: `${label} harus berupa tahun antara 1947 dan 2100.` }
  }
  return { value: num }
}

export async function saveAnggotaAction(
  _prevState: AnggotaActionState,
  formData: FormData
): Promise<AnggotaActionState> {
  const { supabase } = await requireSuperAdmin()

  const id = String(formData.get('id') ?? '').trim()
  const nama = String(formData.get('nama') ?? '').trim()
  const rawAngkatan = String(formData.get('angkatan') ?? '')
  const fakultas = String(formData.get('fakultas') ?? '').trim() || null
  const prodi = String(formData.get('prodi') ?? '').trim() || null
  const rawTahunLk1 = String(formData.get('tahun_lk1') ?? '')
  const rawStatus = String(formData.get('status') ?? 'kader').trim()
  const kontak = String(formData.get('kontak') ?? '').trim() || null
  const pekerjaan = String(formData.get('pekerjaan') ?? '').trim() || null
  const rawPersetujuanAt = String(formData.get('persetujuan_at') ?? '').trim()
  const rawPersetujuanCara = String(formData.get('persetujuan_cara') ?? '').trim()
  const persetujuanStruktur = formData.get('persetujuan_struktur') === 'on'

  if (nama.length < 2 || nama.length > 150) {
    return { error: 'Nama anggota wajib diisi (2–150 karakter).' }
  }

  if (!VALID_STATUS.has(rawStatus)) {
    return { error: 'Status hanya boleh kader atau alumni.' }
  }

  const angkatanParsed = parseOptionalYear(rawAngkatan, 'Angkatan')
  if (angkatanParsed.error) return { error: angkatanParsed.error }

  const lk1Parsed = parseOptionalYear(rawTahunLk1, 'Tahun LK1')
  if (lk1Parsed.error) return { error: lk1Parsed.error }

  if (!rawPersetujuanAt || Number.isNaN(Date.parse(rawPersetujuanAt))) {
    return { error: 'Tanggal persetujuan anggota wajib diisi dengan format yang valid.' }
  }

  if (!VALID_CARA.has(rawPersetujuanCara)) {
    return {
      error:
        'Cara persetujuan wajib dipilih (formulir_online, formulir_kertas, atau lisan_tercatat).',
    }
  }

  const payload = {
    nama,
    angkatan: angkatanParsed.value,
    fakultas,
    prodi,
    tahun_lk1: lk1Parsed.value,
    status: rawStatus as 'kader' | 'alumni',
    kontak,
    pekerjaan,
    persetujuan_pdp: true,
    persetujuan_at: new Date(rawPersetujuanAt).toISOString(),
    persetujuan_cara: rawPersetujuanCara as
      | 'formulir_online'
      | 'formulir_kertas'
      | 'lisan_tercatat',
    persetujuan_struktur: persetujuanStruktur,
  }

  if (id) {
    const { error } = await supabase.from('anggota').update(payload).eq('id', id)
    if (error) {
      if (error.code === '23505') {
        return { error: 'Data anggota duplikat (kombinasi nama/angkatan/prodi atau kontak sudah ada).' }
      }
      return { error: `Gagal memperbarui data anggota: ${error.message}` }
    }
  } else {
    const { error } = await supabase.from('anggota').insert(payload)
    if (error) {
      if (error.code === '23505') {
        return { error: 'Data anggota duplikat (kombinasi nama/angkatan/prodi atau kontak sudah ada).' }
      }
      return { error: `Gagal menambah data anggota: ${error.message}` }
    }
  }

  revalidatePath('/admin/anggota')
  revalidatePath('/admin/struktur')
  redirect('/admin/anggota')
}

export async function deleteAnggotaAction(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin()
  const id = String(formData.get('id') ?? '').trim()
  const mode = String(formData.get('mode') ?? 'normal').trim()
  if (!id) return

  if (mode === 'pdp') {
    // Bersihkan relasi jabatan dengan aman tanpa menghapus arsip periode
    await supabase
      .from('jabatan')
      .update({
        nama_pengurus: 'Anggota (Dihapus atas Permintaan)',
        foto_url: null,
        tampil_publik: false,
        anggota_id: null,
      })
      .eq('anggota_id', id)
  }

  const { error } = await supabase.from('anggota').delete().eq('id', id)
  if (!error) {
    await supabase.from('log_akses_anggota').insert({
      user_id: user.id,
      aksi: 'hapus',
      jumlah_baris: 1,
      keterangan:
        mode === 'pdp'
          ? 'Hapus atas permintaan anggota (UU PDP) & pembersihan relasi jabatan'
          : 'Hapus data anggota',
    })
  }

  revalidatePath('/struktur')
  revalidatePath('/admin/struktur')
  revalidatePath('/admin/anggota')
}

export async function previewImportCsvAction(
  _prevState: CsvPreviewState,
  formData: FormData
): Promise<CsvPreviewState> {
  const { supabase } = await requireSuperAdmin()
  const file = formData.get('csv_file')

  if (!(file instanceof File) || file.size <= 0) {
    return { error: 'Pilih berkas CSV terlebih dahulu.' }
  }
  if (file.size > MAX_CSV_BYTES) {
    return { error: 'Ukuran berkas CSV maksimal 2 MB.' }
  }
  if (!file.name.toLowerCase().endsWith('.csv') && !file.type.includes('csv')) {
    return { error: 'Berkas harus berformat .csv.' }
  }

  const text = await file.text()
  const matrix = parseCsvText(text)
  if (matrix.length < 2) {
    return { error: 'Berkas CSV kosong atau tidak memiliki baris data.' }
  }

  const dataRows = matrix.slice(1)
  if (dataRows.length > MAX_CSV_ROWS) {
    return { error: `Maksimal ${MAX_CSV_ROWS} baris per impor CSV.` }
  }

  const headers = matrix[0].map((h) => h.toLowerCase().trim())
  const idx = (col: string) => headers.indexOf(col)

  const requiredHeaders = ['nama', 'status', 'persetujuan_at', 'persetujuan_cara']
  for (const h of requiredHeaders) {
    if (idx(h) === -1) {
      return { error: `Kolom wajib "${h}" tidak ditemukan pada header CSV.` }
    }
  }

  // Ambil data existing untuk deteksi duplikat
  const { data: existingList } = await supabase
    .from('anggota')
    .select('nama, angkatan, prodi, kontak')

  const existingKeys = new Set(
    (existingList ?? []).map(
      (a) =>
        `${a.nama.trim().toLowerCase()}|${a.angkatan ?? 0}|${(a.prodi ?? '').trim().toLowerCase()}`
    )
  )
  const existingKontak = new Set(
    (existingList ?? [])
      .map((a) => (a.kontak ?? '').trim().toLowerCase())
      .filter(Boolean)
  )

  const seenInCsv = new Set<string>()
  const seenKontakInCsv = new Set<string>()
  const validRows: CsvValidRow[] = []
  const errors: { line: number; message: string }[] = []
  const duplicates: { line: number; reason: string }[] = []

  dataRows.forEach((cols, i) => {
    const lineNo = i + 2
    const get = (name: string) => {
      const colIdx = idx(name)
      return colIdx >= 0 ? (cols[colIdx] ?? '').trim() : ''
    }

    const nama = get('nama')
    const angkatanRes = parseOptionalYear(get('angkatan'), 'Angkatan')
    const fakultas = get('fakultas') || null
    const prodi = get('prodi') || null
    const lk1Res = parseOptionalYear(get('tahun_lk1'), 'Tahun LK1')
    const status = get('status').toLowerCase()
    const kontak = get('kontak') || null
    const pekerjaan = get('pekerjaan') || null
    const rawPersetujuanAt = get('persetujuan_at')
    const persetujuanCara = get('persetujuan_cara').toLowerCase()
    const rawStruktur = get('persetujuan_struktur').toLowerCase()
    const persetujuanStruktur =
      rawStruktur === 'true' || rawStruktur === '1' || rawStruktur === 'ya'

    if (nama.length < 2 || nama.length > 150) {
      errors.push({ line: lineNo, message: 'Nama wajib diisi (2–150 karakter).' })
      return
    }
    if (angkatanRes.error) {
      errors.push({ line: lineNo, message: angkatanRes.error })
      return
    }
    if (lk1Res.error) {
      errors.push({ line: lineNo, message: lk1Res.error })
      return
    }
    if (!VALID_STATUS.has(status)) {
      errors.push({ line: lineNo, message: 'Status harus "kader" atau "alumni".' })
      return
    }
    if (!rawPersetujuanAt || Number.isNaN(Date.parse(rawPersetujuanAt))) {
      errors.push({ line: lineNo, message: 'Kolom persetujuan_at wajib tanggal valid (ISO/YYYY-MM-DD).' })
      return
    }
    if (!VALID_CARA.has(persetujuanCara)) {
      errors.push({
        line: lineNo,
        message: 'Kolom persetujuan_cara wajib (formulir_online/formulir_kertas/lisan_tercatat).',
      })
      return
    }

    const idKey = `${nama.toLowerCase()}|${angkatanRes.value ?? 0}|${(prodi ?? '').toLowerCase()}`
    const kontakKey = kontak ? kontak.toLowerCase() : ''

    if (existingKeys.has(idKey) || seenInCsv.has(idKey)) {
      duplicates.push({ line: lineNo, reason: `Duplikat nama/angkatan/prodi: ${nama}` })
      return
    }
    if (kontakKey && (existingKontak.has(kontakKey) || seenKontakInCsv.has(kontakKey))) {
      duplicates.push({ line: lineNo, reason: `Duplikat kontak: ${kontak}` })
      return
    }

    seenInCsv.add(idKey)
    if (kontakKey) seenKontakInCsv.add(kontakKey)

    validRows.push({
      nama,
      angkatan: angkatanRes.value,
      fakultas,
      prodi,
      tahun_lk1: lk1Res.value,
      status: status as 'kader' | 'alumni',
      kontak,
      pekerjaan,
      persetujuan_pdp: true,
      persetujuan_at: new Date(rawPersetujuanAt).toISOString(),
      persetujuan_cara: persetujuanCara as
        | 'formulir_online'
        | 'formulir_kertas'
        | 'lisan_tercatat',
      persetujuan_struktur: persetujuanStruktur,
    })
  })

  return {
    totalRows: dataRows.length,
    validRows,
    errors,
    duplicates,
  }
}

export async function confirmImportCsvAction(
  _prevState: CsvPreviewState,
  formData: FormData
): Promise<CsvPreviewState> {
  const { supabase, user } = await requireSuperAdmin()
  const rawJson = String(formData.get('valid_rows_json') ?? '')
  if (!rawJson) {
    return { error: 'Tidak ada data valid untuk disimpan.' }
  }

  let rows: CsvValidRow[]
  try {
    rows = JSON.parse(rawJson)
  } catch {
    return { error: 'Payload data impor tidak valid.' }
  }

  if (!Array.isArray(rows) || rows.length === 0 || rows.length > MAX_CSV_ROWS) {
    return { error: 'Jumlah baris impor tidak valid.' }
  }

  // Re-validasi persetujuan wajib di server sebelum transaksi insert
  for (const r of rows) {
    if (!r.persetujuan_at || !VALID_CARA.has(r.persetujuan_cara) || !VALID_STATUS.has(r.status)) {
      return { error: 'Ditemukan baris tanpa persetujuan atau status valid.' }
    }
  }

  // Single-statement atomic insert di Postgres
  const { error: insertErr } = await supabase.from('anggota').insert(rows)
  if (insertErr) {
    return {
      error: `Impor dibatalkan (transaksi gagal): ${insertErr.message}`,
    }
  }

  await supabase.from('log_akses_anggota').insert({
    user_id: user.id,
    aksi: 'impor',
    jumlah_baris: rows.length,
    keterangan: `Impor CSV ${rows.length} baris anggota`,
  })

  revalidatePath('/admin/anggota')
  return {
    success: `Berhasil mengimpor ${rows.length} data anggota dalam satu transaksi.`,
  }
}
