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
    return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 })
  }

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

  const exampleRow = [
    'Contoh Nama Kader',
    '2024',
    'Ilmu Komputer',
    'Teknik Informatika',
    '2024',
    'kader',
    '081234567890',
    'Mahasiswa',
    '2026-12-01',
    'formulir_online',
    'tidak',
  ]

  const csv = buildCsvWithBom(headers, [exampleRow])

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="template-impor-anggota.csv"',
      'Cache-Control': 'no-store',
    },
  })
}
