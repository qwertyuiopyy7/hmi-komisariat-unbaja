'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { saveAlbumAction, type GaleriActionState } from './actions'

type AlbumInitial = {
  id?: string
  judul?: string
  slug?: string
  tanggal?: string
  deskripsi?: string | null
  sampul_url?: string | null
  status?: string
}

const initialState: GaleriActionState = {}

export function AlbumForm({ album }: { album?: AlbumInitial }) {
  const [state, formAction, isPending] = useActionState(saveAlbumAction, initialState)
  const defaultDate = album?.tanggal ?? new Date().toISOString().slice(0, 10)

  return (
    <form action={formAction} className="mt-6 space-y-5">
      {album?.id && <input type="hidden" name="id" value={album.id} />}

      <div>
        <label htmlFor="judul" className="block text-sm font-medium text-gray-700">
          Judul Album
        </label>
        <input
          id="judul"
          name="judul"
          type="text"
          required
          minLength={3}
          maxLength={200}
          defaultValue={album?.judul ?? ''}
          placeholder="Contoh: Latihan Kader 1 Tahun 2026"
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
            defaultValue={album?.slug ?? ''}
            placeholder="otomatis-dari-judul"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
          />
        </div>

        <div>
          <label htmlFor="tanggal" className="block text-sm font-medium text-gray-700">
            Tanggal Kegiatan
          </label>
          <input
            id="tanggal"
            name="tanggal"
            type="date"
            required
            defaultValue={defaultDate}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
          />
        </div>
      </div>

      <div>
        <label htmlFor="sampul" className="block text-sm font-medium text-gray-700">
          Foto Sampul Album (opsional, JPEG/PNG/WebP maks. 5 MB)
        </label>
        <input
          id="sampul"
          name="sampul"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-1 block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-800 hover:file:bg-emerald-100"
        />
        {album?.sampul_url && (
          <p className="mt-1.5 text-xs text-gray-500">
            Sampul saat ini:{' '}
            <a
              href={album.sampul_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-700 hover:underline"
            >
              Lihat gambar
            </a>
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
          defaultValue={album?.deskripsi ?? ''}
          placeholder="Keterangan singkat kegiatan..."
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
          {isPending ? 'Memproses...' : 'Terbitkan Album'}
        </button>
        <Link
          href="/admin/galeri"
          className="ml-auto text-sm text-gray-600 hover:text-gray-900 hover:underline"
        >
          Kembali
        </Link>
      </div>
    </form>
  )
}
