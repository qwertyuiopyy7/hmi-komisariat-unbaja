/**
 * Uji RLS yang dapat diulang (repeatable) untuk Website HMI Komisariat Unbaja.
 *
 * Meniru seluruh skenario uji RLS Tahap 1-4 di HANDOFF.md, tetapi otomatis:
 * membuat user & data uji sementara, menjalankan serangkaian asersi
 * kebijakan RLS, lalu MENGHAPUS BERSIH seluruh user & data uji (afterAll).
 *
 * Cara menjalankan:
 *   npm run test:rls
 *
 * Env yang dibutuhkan (.env.local):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY  (anon key)
 *   SUPABASE_SERVICE_ROLE_KEY             (JANGAN pernah di-commit / dipakai di client app)
 *
 * Tanpa ketiga env, seluruh suite ini otomatis DILEWATI (bukan gagal),
 * sehingga `npm test` tetap hijau untuk kontributor tanpa akses produksi.
 *
 * Catatan keamanan: suite ini hanya boleh dijalankan terhadap project
 * Supabase milik komisariat (produksi atau staging) oleh pengurus yang
 * memegang service_role key. Semua data uji memakai prefiks khusus
 * `__rlstest_` agar tidak pernah menyentuh data asli.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const RUN = Boolean(SUPABASE_URL && ANON_KEY && SERVICE_KEY)

const PENAMPUNG = '__rlstest_'
const PASSWORD_UJI = 'RlsTest#2026!aman'

type Uji = {
  id: string
  client: SupabaseClient
  peran: 'penulis' | 'admin_konten' | 'super_admin'
  aktif: boolean
}

const ujiBuat: Uji[] = []
const artikelIds: string[] = []
const anggotaIds: string[] = []
const dokumenIds: string[] = []
const storagePaths: string[] = []
const slugRlsArtikel: string[] = []
const namaRlsAnggota: string[] = []

let admin: SupabaseClient
let anon: SupabaseClient

async function buatUserUji(
  peran: Uji['peran'],
  aktif: boolean,
): Promise<Uji> {
  const stamp = `${PENAMPUNG}${peran}-${aktif ? 'aktif' : 'nonaktif'}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`
  const email = `${stamp}@uji.hmi.test`

  const { data: created, error: errCreate } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD_UJI,
    email_confirm: true,
    user_metadata: { nama: `User Uji ${peran}` },
  })
  if (errCreate || !created?.user) {
    throw new Error(`Gagal membuat user uji ${peran}: ${errCreate?.message}`)
  }
  const id = created.user.id

  // Trigger `handle_new_user` membuat profile peran 'penulis' aktif.
  // Sesuaikan peran & status lewat service_role (dibolehkan trigger proteksi).
  const { error: errProfile } = await admin
    .from('profiles')
    .update({ peran, status_aktif: aktif })
    .eq('id', id)
  if (errProfile) {
    throw new Error(`Gagal menyetel profile uji ${peran}: ${errProfile.message}`)
  }

  const client = createClient(SUPABASE_URL!, ANON_KEY!)
  const { error: errLogin } = await client.auth.signInWithPassword({
    email,
    password: PASSWORD_UJI,
  })
  if (errLogin) {
    throw new Error(`Gagal login user uji ${peran}: ${errLogin.message}`)
  }

  const uji: Uji = { id, client, peran, aktif }
  ujiBuat.push(uji)
  return uji
}

describe.skipIf(!RUN)('Uji RLS HMI Komisariat Unbaja (integrasi)', () => {
  let penulis: Uji
  let penulisNonaktif: Uji
  let adminKonten: Uji
  let superAdmin: Uji

  beforeAll(async () => {
    admin = createClient(SUPABASE_URL!, SERVICE_KEY!)
    anon = createClient(SUPABASE_URL!, ANON_KEY!)

    penulis = await buatUserUji('penulis', true)
    penulisNonaktif = await buatUserUji('penulis', false)
    adminKonten = await buatUserUji('admin_konten', true)
    superAdmin = await buatUserUji('super_admin', true)
  }, 120_000)

  afterAll(async () => {
    // 1. Bersihkan tabel konten yang mereferensikan profiles (RESTRICT)
    for (const [table, column, values] of [
      ['artikel', 'id', artikelIds],
      ['anggota', 'id', anggotaIds],
      ['dokumen', 'id', dokumenIds],
    ] as const) {
      if (values.length > 0) {
        await admin.from(table).delete().in(column, values)
      }
    }
    // Sapu bersih berbasis prefiks (anti sisa bila suatu asersi gagal di tengah jalan)
    if (slugRlsArtikel.length > 0) {
      await admin.from('artikel').delete().in('slug', slugRlsArtikel)
    }
    if (namaRlsAnggota.length > 0) {
      await admin.from('anggota').delete().in('nama', namaRlsAnggota)
    }

    // 2. Bersihkan log audit yang mereferensikan profiles (RESTRICT)
    if (ujiBuat.length > 0) {
      await admin
        .from('log_akses_anggota')
        .delete()
        .in('user_id', ujiBuat.map((u) => u.id))
    }

    // 3. Bersihkan berkas Storage uji
    if (storagePaths.length > 0) {
      await admin.storage.from('dokumen-internal').remove([...storagePaths])
    }

    // 4. Hapus user auth (profiles terhapus otomatis via ON DELETE CASCADE)
    for (const u of ujiBuat) {
      await admin.auth.admin.deleteUser(u.id)
    }
  })

  it('penulis dapat membuat draf miliknya sendiri', async () => {
    const slug = `${PENAMPUNG}draf-penulis-${Date.now()}`
    slugRlsArtikel.push(slug)
    const { data, error } = await penulis.client
      .from('artikel')
      .insert({
        judul: 'Draf Uji RLS',
        slug,
        isi: 'Konten uji RLS yang akan dihapus otomatis.',
        kategori: 'berita',
        penulis_id: penulis.id,
        status: 'draf',
      })
      .select('id')
      .single()
    expect(error).toBeNull()
    expect(data?.id).toBeTruthy()
    if (data?.id) artikelIds.push(data.id)
  })

  it('penulis TIDAK dapat menerbitkan artikelnya sendiri (blokir eskalasi status)', async () => {
    const slug = `${PENAMPUNG}blokir-terbit-${Date.now()}`
    slugRlsArtikel.push(slug)
    const { data: draf } = await penulis.client
      .from('artikel')
      .insert({
        judul: 'Draf Blokir Terbit',
        slug,
        penulis_id: penulis.id,
        status: 'draf',
      })
      .select('id')
      .single()
    expect(draf?.id).toBeTruthy()
    if (draf?.id) artikelIds.push(draf.id)

    const res = await penulis.client
      .from('artikel')
      .update({ status: 'terbit', tanggal_terbit: new Date().toISOString() })
      .eq('id', draf!.id)
      .select('id')

    const diblokir = res.error !== null || (res.data as Array<{ id: string }> | null)?.length === 0
    expect(diblokir).toBe(true)

    // Pastikan status di DB tetap 'draf'
    const { data: cek } = await admin.from('artikel').select('status').eq('id', draf!.id).single()
    expect(cek?.status).toBe('draf')
  })

  it('penulis TIDAK dapat menyentuh draf milik penulis lain', async () => {
    const slug = `${PENAMPUNG}draf-lain-${Date.now()}`
    slugRlsArtikel.push(slug)
    const { data: milikAdmin } = await admin
      .from('artikel')
      .insert({
        judul: 'Draf Milik Admin Konten',
        slug,
        penulis_id: adminKonten.id,
        status: 'draf',
      })
      .select('id')
      .single()
    expect(milikAdmin?.id).toBeTruthy()
    if (milikAdmin?.id) artikelIds.push(milikAdmin.id)

    // Tidak terbaca
    const { data: baca } = await penulis.client
      .from('artikel')
      .select('id')
      .eq('slug', slug)
    expect(baca).toEqual([])

    // Tidak bisa diubah
    const res = await penulis.client
      .from('artikel')
      .update({ judul: 'Diretas' })
      .eq('slug', slug)
      .select('id')
    const diblokir = res.error !== null || (res.data as Array<{ id: string }> | null)?.length === 0
    expect(diblokir).toBe(true)

    // Tidak bisa dihapus
    await penulis.client.from('artikel').delete().eq('slug', slug)
    const { data: masihAda } = await admin.from('artikel').select('id').eq('slug', slug)
    expect(masihAda).toHaveLength(1)
  })

  it('penulis nonaktif diblokir menulis konten apa pun', async () => {
    const slug = `${PENAMPUNG}nonaktif-${Date.now()}`
    slugRlsArtikel.push(slug)
    const res = await penulisNonaktif.client
      .from('artikel')
      .insert({
        judul: 'Konten Nonaktif',
        slug,
        penulis_id: penulisNonaktif.id,
        status: 'draf',
      })
      .select('id')
    expect(res.error).not.toBeNull()
    expect(res.data).toBeNull()
  })

  it('penulis TIDAK dapat mengubah peran atau status aktifnya sendiri', async () => {
    const resPeran = await penulis.client
      .from('profiles')
      .update({ peran: 'super_admin' })
      .eq('id', penulis.id)
      .select('id')
    const blokirPeran =
      resPeran.error !== null || (resPeran.data as Array<{ id: string }> | null)?.length === 0
    expect(blokirPeran).toBe(true)

    const resStatus = await penulisNonaktif.client
      .from('profiles')
      .update({ status_aktif: true })
      .eq('id', penulisNonaktif.id)
      .select('id')
    const blokirStatus =
      resStatus.error !== null || (resStatus.data as Array<{ id: string }> | null)?.length === 0
    expect(blokirStatus).toBe(true)

    // Cek di DB langsung: peran/status tidak berubah
    const { data: p } = await admin
      .from('profiles')
      .select('peran, status_aktif')
      .eq('id', penulis.id)
      .single()
    expect(p?.peran).toBe('penulis')
    const { data: pn } = await admin
      .from('profiles')
      .select('status_aktif')
      .eq('id', penulisNonaktif.id)
      .single()
    expect(pn?.status_aktif).toBe(false)
  })

  it('anon hanya melihat artikel berstatus terbit', async () => {
    const slugTerbit = `${PENAMPUNG}terbit-anon-${Date.now()}`
    const slugDraf = `${PENAMPUNG}draf-anon-${Date.now()}`
    slugRlsArtikel.push(slugTerbit, slugDraf)
    const { data: terbit } = await admin
      .from('artikel')
      .insert({
        judul: 'Artikel Terbit Uji',
        slug: slugTerbit,
        penulis_id: superAdmin.id,
        status: 'terbit',
        tanggal_terbit: new Date().toISOString(),
      })
      .select('id')
      .single()
    expect(terbit?.id).toBeTruthy()
    if (terbit?.id) artikelIds.push(terbit.id)

    const { data: draf } = await admin
      .from('artikel')
      .insert({
        judul: 'Artikel Draf Uji',
        slug: slugDraf,
        penulis_id: superAdmin.id,
        status: 'draf',
      })
      .select('id')
      .single()
    expect(draf?.id).toBeTruthy()
    if (draf?.id) artikelIds.push(draf.id)

    const { data: terlihat } = await anon.from('artikel').select('slug')
    const slugs = (terlihat ?? []).map((r) => r.slug)
    expect(slugs).toContain(slugTerbit)
    expect(slugs).not.toContain(slugDraf)

    // anon tidak bisa menulis (beri penulis_id valid agar kegagalan karena RLS,
    // bukan karena FK constraint)
    const res = await anon
      .from('artikel')
      .insert({
        judul: 'Anon Tulis',
        slug: `${PENAMPUNG}anon-insert-${Date.now()}`,
        penulis_id: penulis.id,
      })
      .select('id')
    expect(res.error).not.toBeNull()
  })

  it('anon & penulis TIDAK bisa membaca tabel anggota; hanya super_admin', async () => {
    const nama = `${PENAMPUNG}Kader Uji ${Date.now()}`
    namaRlsAnggota.push(nama)
    const { data: kader } = await admin
      .from('anggota')
      .insert({
        nama,
        angkatan: 2024,
        status: 'kader',
        kontak: `${PENAMPUNG}${Date.now()}@contoh.test`,
        persetujuan_pdp: true,
        persetujuan_at: new Date().toISOString(),
        persetujuan_cara: 'formulir_online',
      })
      .select('id')
      .single()
    expect(kader?.id).toBeTruthy()
    if (kader?.id) anggotaIds.push(kader.id)

    const { data: lihatAnon } = await anon.from('anggota').select('id')
    expect(lihatAnon).toEqual([])

    const { data: lihatPenulis } = await penulis.client.from('anggota').select('id')
    expect(lihatPenulis).toEqual([])

    const resTulis = await penulis.client
      .from('anggota')
      .insert({ nama: `${PENAMPUNG}illegal`, persetujuan_at: new Date().toISOString(), persetujuan_cara: 'formulir_online' })
      .select('id')
    expect(resTulis.error).not.toBeNull()

    const { data: lihatSuper } = await superAdmin.client
      .from('anggota')
      .select('id, nama')
      .eq('nama', nama)
    expect(lihatSuper).toHaveLength(1)
  })

  it('log_akses_anggota: hanya super_admin yang bisa baca & tulis miliknya', async () => {
    const resPenulisBaca = await penulis.client.from('log_akses_anggota').select('id')
    expect(resPenulisBaca.data).toEqual([])
    expect(resPenulisBaca.error).toBeNull()

    const resPenulisTulis = await penulis.client
      .from('log_akses_anggota')
      .insert({ user_id: penulis.id, aksi: 'lihat', jumlah_baris: 0, keterangan: 'uji' })
      .select('id')
    expect(resPenulisTulis.error).not.toBeNull()

    const resSuper = await superAdmin.client
      .from('log_akses_anggota')
      .insert({ user_id: superAdmin.id, aksi: 'lihat', jumlah_baris: 1, keterangan: `${PENAMPUNG}uji` })
      .select('id')
      .single()
    expect(resSuper.error).toBeNull()
    expect(resSuper.data?.id).toBeTruthy()
    if (resSuper.data?.id) {
      const { data: log } = await superAdmin.client
        .from('log_akses_anggota')
        .select('id')
        .eq('id', resSuper.data.id)
      expect(log).toHaveLength(1)
      await admin.from('log_akses_anggota').delete().eq('id', resSuper.data.id)
    }
  })

  it('anon hanya melihat dokumen terbit & publik (blokir internal & draf)', async () => {
    const visibilitas: Array<'publik' | 'internal'> = ['publik', 'internal']
    for (const vis of visibilitas) {
      const { data } = await admin
        .from('dokumen')
        .insert({
          judul: `${PENAMPUNG}Dokumen ${vis} ${Date.now()}`,
          berkas: `${PENAMPUNG}dok-${vis}-${Date.now()}.pdf`,
          kategori: 'umum',
          visibilitas: vis,
          status: 'terbit',
        })
        .select('id')
        .single()
      expect(data?.id).toBeTruthy()
      if (data?.id) dokumenIds.push(data.id)
    }

    const { data: draf } = await admin
      .from('dokumen')
      .insert({
        judul: `${PENAMPUNG}Dokumen Draf ${Date.now()}`,
        berkas: `${PENAMPUNG}dok-draf-${Date.now()}.pdf`,
        status: 'draf',
        visibilitas: 'publik',
      })
      .select('id')
      .single()
    expect(draf?.id).toBeTruthy()
    if (draf?.id) dokumenIds.push(draf.id)

    const { data: lihatAnon } = await anon.from('dokumen').select('judul, visibilitas, status')
    expect((lihatAnon ?? []).length).toBeGreaterThan(0)
    for (const row of lihatAnon ?? []) {
      expect(row.status).toBe('terbit')
      expect(row.visibilitas).toBe('publik')
    }

    // penulis (staf aktif) boleh membaca dokumen internal
    const { data: lihatPenulis } = await penulis.client
      .from('dokumen')
      .select('judul, visibilitas')
      .eq('visibilitas', 'internal')
    expect((lihatPenulis ?? []).length).toBeGreaterThan(0)
  })

  it('anon TIDAK dapat mengunduh berkas di bucket dokumen-internal (Storage)', async () => {
    const path = `${PENAMPUNG}uji-${Date.now()}.pdf`
    storagePaths.push(path)
    const isi = Buffer.from('%PDF-1.4\n% Uji RLS Storage\n', 'utf8')

    const { error: errUpload } = await admin.storage
      .from('dokumen-internal')
      .upload(path, isi, { contentType: 'application/pdf', upsert: false })
    expect(errUpload).toBeNull()

    // anon tidak boleh melihat daftar berkas di bucket internal
    const { data: daftarAnon } = await anon.storage.from('dokumen-internal').list('', {
      search: path,
    })
    expect(daftarAnon ?? []).toHaveLength(0)

    // anon tidak boleh mengunggah ke bucket internal
    const { error: errAnonUpload } = await anon.storage
      .from('dokumen-internal')
      .upload(`${PENAMPUNG}anon-${Date.now()}.pdf`, isi, { contentType: 'application/pdf' })
    expect(errAnonUpload).not.toBeNull()

    // penulis (staf aktif) boleh membaca bucket internal
    const { data: daftarPenulis } = await penulis.client.storage
      .from('dokumen-internal')
      .list('', { search: path })
    expect((daftarPenulis ?? []).some((f) => f.name === path)).toBe(true)
  })
})
