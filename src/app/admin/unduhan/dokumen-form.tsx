'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { saveDokumenAction, type UnduhanActionState } from './actions'

type DokumenInitial = {
  id?: string
  judul?: string
  deskripsi?: string
  kategori?: string
  visibilitas?: string
  status?: string
  berkas?: string
}

const initialState: UnduhanActionState = {}

export function DokumenForm({ dokumen }: { dokumen?: DokumenInitial }) {
  const [state, formAction, isPending] = useActionState(saveDokumenAction, initialState)

  return (
    <form action={formAction} className="mt-6 space-y-5">
      {dokumen?.id && <input type="hidden" name="id" value={dokumen.id} />}

      <div>
        <label htmlFor="judul" className="block text-sm font-medium text-gray-700">
          Judul Dokumen
        </label>
        <input
          id="judul"
          name="judul"
          type="text"
          required
          minLength={3}
          maxLength={200}
          defaultValue={dokumen?.judul ?? ''}
          placeholder="Contoh: Pedoman Perkaderan HMI Komisariat Unbaja"
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="kategori" className="block text-sm font-medium text-gray-700">
            Kategori
          </label>
          <select
            id="kategori"
            name="kategori"
            defaultValue={dokumen?.kategori ?? 'pedoman'}
            className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
          >
            <option value="pedoman">Pedoman</option>
            <option value="materi">Materi</option>
            <option value="formulir">Formulir</option>
            <option value="laporan">Laporan</option>
            <option value="umum">Umum</option>
          </select>
        </div>

        <div>
          <label htmlFor="visibilitas" className="block text-sm font-medium text-gray-700">
            Visibilitas
          </label>
          <select
            id="visibilitas"
            name="visibilitas"
            defaultValue={dokumen?.visibilitas ?? 'publik'}
            className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
          >
            <option value="publik">Publik (tampil di halaman Unduhan)</option>
            <option value="internal">Internal (khusus pengurus login)</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="berkas" className="block text-sm font-medium text-gray-700">
          Berkas Dokumen (PDF, DOCX, XLSX — maks. 10 MB)
        </label>
        <input
          id="berkas"
          name="berkas"
          type="file"
          required={!dokumen?.id}
          accept=".pdf,.docx,.xlsx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="mt-1 block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-800 hover:file:bg-emerald-100"
        />
        {dokumen?.berkas && (
          <p className="mt-1.5 text-xs text-gray-500">
            Berkas tersimpan: <code className="text-gray-700">{dokumen.berkas}</code> (kosongkan jika
            tidak ingin mengganti)
          </p>
        )}
      </div>

      <div>
        <label htmlFor="deskripsi" className="block text-sm font-medium text-gray-700">
          Deskripsi (opsional)
        </label>
        <textarea
          id="deskripsi"
          name="deskripsi"
          rows={3}
          defaultValue={dokumen?.deskripsi ?? ''}
          placeholder="Ringkasan isi dokumen..."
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
          {isPending ? 'Memproses...' : 'Terbitkan Dokumen'}
        </button>
        <Link
          href="/admin/unduhan"
          className="ml-auto text-sm text-gray-600 hover:text-gray-900 hover:underline"
        >
          Batal
        </Link>
      </div>
    </form>
  )
}
