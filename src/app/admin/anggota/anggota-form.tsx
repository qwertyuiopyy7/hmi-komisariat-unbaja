'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { saveAnggotaAction, type AnggotaActionState } from './actions'

type AnggotaInitial = {
  id?: string
  nama?: string
  angkatan?: number | null
  fakultas?: string | null
  prodi?: string | null
  tahun_lk1?: number | null
  status?: string
  kontak?: string | null
  pekerjaan?: string | null
  persetujuan_at?: string
  persetujuan_cara?: string
  persetujuan_struktur?: boolean
}

const initialState: AnggotaActionState = {}

function toDateInput(iso?: string) {
  if (!iso) return new Date().toISOString().slice(0, 10)
  return iso.slice(0, 10)
}

export function AnggotaForm({ anggota }: { anggota?: AnggotaInitial }) {
  const [state, formAction, isPending] = useActionState(saveAnggotaAction, initialState)

  return (
    <form action={formAction} className="mt-6 space-y-5">
      {anggota?.id && <input type="hidden" name="id" value={anggota.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="nama" className="block text-sm font-medium text-gray-700">
            Nama Lengkap
          </label>
          <input
            id="nama"
            name="nama"
            type="text"
            required
            minLength={2}
            maxLength={150}
            defaultValue={anggota?.nama ?? ''}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="status" className="block text-sm font-medium text-gray-700">
            Status Keanggotaan
          </label>
          <select
            id="status"
            name="status"
            defaultValue={anggota?.status ?? 'kader'}
            className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
          >
            <option value="kader">Kader</option>
            <option value="alumni">Alumni</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="angkatan" className="block text-sm font-medium text-gray-700">
            Angkatan (Tahun)
          </label>
          <input
            id="angkatan"
            name="angkatan"
            type="number"
            min={1947}
            max={2100}
            defaultValue={anggota?.angkatan ?? ''}
            placeholder="2024"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="tahun_lk1" className="block text-sm font-medium text-gray-700">
            Tahun LK1
          </label>
          <input
            id="tahun_lk1"
            name="tahun_lk1"
            type="number"
            min={1947}
            max={2100}
            defaultValue={anggota?.tahun_lk1 ?? ''}
            placeholder="2024"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="kontak" className="block text-sm font-medium text-gray-700">
            Kontak (HP / Email)
          </label>
          <input
            id="kontak"
            name="kontak"
            type="text"
            defaultValue={anggota?.kontak ?? ''}
            placeholder="08xxxxxxxxxx"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="fakultas" className="block text-sm font-medium text-gray-700">
            Fakultas
          </label>
          <input
            id="fakultas"
            name="fakultas"
            type="text"
            defaultValue={anggota?.fakultas ?? ''}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="prodi" className="block text-sm font-medium text-gray-700">
            Program Studi
          </label>
          <input
            id="prodi"
            name="prodi"
            type="text"
            defaultValue={anggota?.prodi ?? ''}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="pekerjaan" className="block text-sm font-medium text-gray-700">
            Pekerjaan / Aktivitas
          </label>
          <input
            id="pekerjaan"
            name="pekerjaan"
            type="text"
            defaultValue={anggota?.pekerjaan ?? ''}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-900">
          Persetujuan Data Pribadi (UU PDP — Wajib Diisi)
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="persetujuan_at" className="block text-xs font-medium text-gray-700">
              Tanggal Persetujuan
            </label>
            <input
              id="persetujuan_at"
              name="persetujuan_at"
              type="date"
              required
              defaultValue={toDateInput(anggota?.persetujuan_at)}
              className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="persetujuan_cara" className="block text-xs font-medium text-gray-700">
              Cara Persetujuan
            </label>
            <select
              id="persetujuan_cara"
              name="persetujuan_cara"
              required
              defaultValue={anggota?.persetujuan_cara ?? 'formulir_online'}
              className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              <option value="formulir_online">Formulir Online</option>
              <option value="formulir_kertas">Formulir Kertas</option>
              <option value="lisan_tercatat">Lisan Tercatat</option>
            </select>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700">
          <input
            type="checkbox"
            name="persetujuan_struktur"
            defaultChecked={anggota?.persetujuan_struktur ?? false}
          />
          Anggota menyetujui namanya ditampilkan sebagai pengurus di halaman Struktur publik
        </label>
      </div>

      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      )}

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
        >
          {isPending ? 'Menyimpan...' : 'Simpan Data Anggota'}
        </button>
        <Link
          href="/admin/anggota"
          className="ml-auto text-sm text-gray-600 hover:text-gray-900 hover:underline"
        >
          Batal
        </Link>
      </div>
    </form>
  )
}
