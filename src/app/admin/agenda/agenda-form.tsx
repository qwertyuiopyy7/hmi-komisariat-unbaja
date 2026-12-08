'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { saveAgendaAction, type AgendaActionState } from './actions'

type AgendaInitial = {
  id?: string
  judul?: string
  slug?: string
  waktu?: string
  tempat?: string
  deskripsi?: string
  poster_url?: string | null
  status?: string
}

const initialState: AgendaActionState = {}

function toDatetimeLocalValue(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function AgendaForm({ agenda }: { agenda?: AgendaInitial }) {
  const [state, formAction, isPending] = useActionState(saveAgendaAction, initialState)

  return (
    <form action={formAction} className="mt-6 space-y-5">
      {agenda?.id && <input type="hidden" name="id" value={agenda.id} />}

      <div>
        <label htmlFor="judul" className="block text-sm font-medium text-gray-700">
          Judul Agenda
        </label>
        <input
          id="judul"
          name="judul"
          type="text"
          required
          minLength={3}
          maxLength={200}
          defaultValue={agenda?.judul ?? ''}
          placeholder="Contoh: Diskusi Publik Pendidikan Banten"
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-gray-700">
            Slug URL (opsional)
          </label>
          <input
            id="slug"
            name="slug"
            type="text"
            defaultValue={agenda?.slug ?? ''}
            placeholder="otomatis-dari-judul"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
          />
        </div>

        <div>
          <label htmlFor="waktu" className="block text-sm font-medium text-gray-700">
            Tanggal &amp; Waktu
          </label>
          <input
            id="waktu"
            name="waktu"
            type="datetime-local"
            required
            defaultValue={toDatetimeLocalValue(agenda?.waktu)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
          />
        </div>
      </div>

      <div>
        <label htmlFor="tempat" className="block text-sm font-medium text-gray-700">
          Tempat / Lokasi
        </label>
        <input
          id="tempat"
          name="tempat"
          type="text"
          defaultValue={agenda?.tempat ?? ''}
          placeholder="Aula Unbaja / Sekretariat HMI"
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
        />
      </div>

      <div>
        <label htmlFor="poster" className="block text-sm font-medium text-gray-700">
          Poster Kegiatan (JPEG/PNG/WebP, maks. 5 MB)
        </label>
        <input
          id="poster"
          name="poster"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-1 block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-800 hover:file:bg-emerald-100"
        />
        {agenda?.poster_url && (
          <div className="mt-2 flex items-center gap-3 text-xs text-gray-600">
            <a
              href={agenda.poster_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-700 hover:underline"
            >
              Lihat poster saat ini
            </a>
            <label className="inline-flex items-center gap-1.5 text-red-700">
              <input type="checkbox" name="hapus_poster" />
              Hapus poster
            </label>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="deskripsi" className="block text-sm font-medium text-gray-700">
          Deskripsi
        </label>
        <textarea
          id="deskripsi"
          name="deskripsi"
          rows={6}
          defaultValue={agenda?.deskripsi ?? ''}
          placeholder="Jelaskan detail kegiatan, narasumber, dan informasi peserta..."
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
        />
      </div>

      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          name="intent"
          value="draf"
          disabled={isPending}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 disabled:opacity-60"
        >
          {isPending ? 'Menyimpan...' : 'Simpan Draf'}
        </button>
        <button
          type="submit"
          name="intent"
          value="terbit"
          disabled={isPending}
          className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
        >
          {isPending ? 'Memproses...' : 'Terbitkan Agenda'}
        </button>
        <Link
          href="/admin/agenda"
          className="ml-auto text-sm text-gray-600 hover:text-gray-900 hover:underline"
        >
          Batal
        </Link>
      </div>
    </form>
  )
}
