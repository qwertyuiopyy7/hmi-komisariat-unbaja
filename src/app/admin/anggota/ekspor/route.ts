import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { buildCsvWithBom } from '@/utils/admin/csv'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Tidak terautentikasi.' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('peran, status_aktif')
    .eq('id', user.id)
    .single()

  if (!profile || profile.status_aktif !== true || profile.peran !== 'super_admin') {
    return NextResponse.json({ error: 'Akses ditolak. Khusus Super Admin.' }, { status: 403 })
  }

  const { data: rows, error } = await supabase
    .from('anggota')
    .select(
      'nama, angkatan, fakultas, prodi, tahun_lk1, status, kontak, pekerjaan, persetujuan_at, persetujuan_cara, persetujuan_struktur'
    )
    .order('angkatan', { ascending: false })
    .order('nama', { ascending: true })

  if (error) {
    return NextResponse.json({ error: 'Gagal mengekspor data anggota.' }, { status: 500 })
  }

  const list = rows ?? []

  await supabase.from('log_akses_anggota').insert({
    user_id: user.id,
    aksi: 'ekspor',
    jumlah_baris: list.length,
    keterangan: 'Ekspor CSV database anggota',
  })

  const headers = [
    'nama',
    'angkatan',
    'fakultas',
    'prodi',
    'tahun_lk1',
    'status',
    'kontak',
    'pekerjaan',
    'persetujuan_at',
    'persetujuan_cara',
    'persetujuan_struktur',
  ]

  const csvRows = list.map((r) => [
    r.nama,
    r.angkatan ?? '',
    r.fakultas ?? '',
    r.prodi ?? '',
    r.tahun_lk1 ?? '',
    r.status,
    r.kontak ?? '',
    r.pekerjaan ?? '',
    r.persetujuan_at,
    r.persetujuan_cara,
    r.persetujuan_struktur ? 'ya' : 'tidak',
  ])

  const csv = buildCsvWithBom(headers, csvRows)
  const dateTag = new Date().toISOString().slice(0, 10)

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="data-anggota-${dateTag}.csv"`,
      'Cache-Control': 'no-store',
    },
  })
}
