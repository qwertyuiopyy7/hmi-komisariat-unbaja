'use client'

import { useActionState, useMemo, useState } from 'react'
import {
  createPeriodeAction,
  deletePeriodeAction,
  saveJabatanAction,
  type StrukturActionState,
} from './actions'

export type AnggotaOption = {
  id: string
  nama: string
  angkatan: number | null
  persetujuan_struktur: boolean
}

const initialState: StrukturActionState = {}

export function PeriodeForm() {
  const [state, formAction, isPending] = useActionState(createPeriodeAction, initialState)

  return (
    <form action={formAction} className="mt-4 space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="tahun_periode" className="block text-xs font-medium text-gray-700">
            Tahun Periode
          </label>
          <input
            id="tahun_periode"
            name="tahun_periode"
            type="text"
            required
            placeholder="2025-2026"
            className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="nama_periode" className="block text-xs font-medium text-gray-700">
            Nama Kabinet / Keterangan (opsional)
          </label>
          <input
            id="nama_periode"
            name="nama_periode"
            type="text"
            placeholder="Contoh: Kabinet Progresif"
            className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700">
        <input type="checkbox" name="is_aktif" />
        Jadikan periode aktif saat ini (periode lama tetap tersimpan sebagai arsip)
      </label>

      {state.error && (
        <p role="alert" className="text-xs text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-xs text-emerald-800">
          {state.success}
        </p>
      )}

      <div>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {isPending ? 'Menyimpan...' : '+ Tambah Periode'}
        </button>
      </div>
    </form>
  )
}

export function DeletePeriodeButton({ id }: { id: string }) {
  const [state, formAction, isPending] = useActionState(deletePeriodeAction, initialState)
  const [confirming, setConfirming] = useState(false)

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
        >
          Hapus
        </button>
      ) : (
        <span className="inline-flex items-center gap-1">
          <button
            type="submit"
            disabled={isPending}
            className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
          >
            Ya, Hapus
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700"
          >
            Batal
          </button>
        </span>
      )}
      {state.error && <span className="text-[11px] text-red-700">{state.error}</span>}
    </form>
  )
}

export function JabatanForm({
  periodeId,
  anggotaOptions,
}: {
  periodeId: string
  anggotaOptions: AnggotaOption[] | null
}) {
  const [state, formAction, isPending] = useActionState(saveJabatanAction, initialState)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [namaManual, setNamaManual] = useState('')

  const filteredAnggota = useMemo(() => {
    if (!anggotaOptions) return []
    const q = search.trim().toLowerCase()
    if (!q) return anggotaOptions.slice(0, 25)
    return anggotaOptions.filter((a) => a.nama.toLowerCase().includes(q)).slice(0, 25)
  }, [anggotaOptions, search])

  const selectedAnggota = anggotaOptions?.find((a) => a.id === selectedId) ?? null

  return (
    <form action={formAction} className="mt-4 space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
      <input type="hidden" name="periode_id" value={periodeId} />

      {anggotaOptions && (
        <div className="space-y-2 rounded-lg border border-emerald-200 bg-white p-3">
          <label htmlFor="cari_anggota" className="block text-xs font-semibold text-emerald-900">
            Pilih dari Database Kader (Opsional — Khusus Super Admin)
          </label>
          <input
            id="cari_anggota"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ketik nama kader..."
            className="block w-full rounded border border-gray-300 px-3 py-1.5 text-xs"
          />
          <select
            name="anggota_id"
            value={selectedId}
            onChange={(e) => {
              const id = e.target.value
              setSelectedId(id)
              const found = anggotaOptions.find((a) => a.id === id)
              if (found) setNamaManual(found.nama)
            }}
            className="block w-full rounded border border-gray-300 bg-white px-3 py-1.5 text-xs"
          >
            <option value="">-- Tidak ditautkan / Isi nama manual --</option>
            {filteredAnggota.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nama} {a.angkatan ? `(Angk. ${a.angkatan})` : ''}{' '}
                {a.persetujuan_struktur ? '[Setuju tampil publik]' : '[Belum setuju tampil]'}
              </option>
            ))}
          </select>
          {selectedAnggota && !selectedAnggota.persetujuan_struktur && (
            <p className="text-[11px] text-amber-700">
              Anggota ini belum memberi persetujuan tampil di struktur publik, sehingga otomatis
              disembunyikan dari halaman publik.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="bidang" className="block text-xs font-medium text-gray-700">
            Bidang
          </label>
          <input
            id="bidang"
            name="bidang"
            type="text"
            required
            placeholder="Pengurus Inti / PAO / PTKP"
            className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="jabatan" className="block text-xs font-medium text-gray-700">
            Jabatan
          </label>
          <input
            id="jabatan"
            name="jabatan"
            type="text"
            required
            placeholder="Ketua Umum / Sekretaris Umum"
            className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="nama_pengurus" className="block text-xs font-medium text-gray-700">
            Nama Pengurus (tampil di halaman publik)
          </label>
          <input
            id="nama_pengurus"
            name="nama_pengurus"
            type="text"
            required
            value={namaManual}
            onChange={(e) => setNamaManual(e.target.value)}
            placeholder="Nama lengkap pengurus"
            className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="urutan" className="block text-xs font-medium text-gray-700">
            Urutan
          </label>
          <input
            id="urutan"
            name="urutan"
            type="number"
            defaultValue={1}
            className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="foto" className="block text-xs font-medium text-gray-700">
          Foto Pengurus (opsional, JPEG/PNG/WebP maks. 5 MB)
        </label>
        <input
          id="foto"
          name="foto"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-1 block w-full text-xs text-gray-700"
        />
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700">
        <input type="checkbox" name="tampil_publik" defaultChecked />
        Tampilkan di halaman Struktur publik (anggota terkait harus sudah menyetujui)
      </label>

      {state.error && (
        <p role="alert" className="text-xs text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-xs text-emerald-800">
          {state.success}
        </p>
      )}

      <div>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {isPending ? 'Menyimpan...' : '+ Tambah Pengurus'}
        </button>
      </div>
    </form>
  )
}
