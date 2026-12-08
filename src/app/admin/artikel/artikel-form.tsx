'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { saveArtikelAction, type ArtikelActionState } from './actions'

type ArtikelInitial = {
  id?: string
  judul?: string
  slug?: string
  kategori?: string
  gambar_sampul?: string | null
  isi?: string
  status?: string
}

const initialState: ArtikelActionState = {}

export function ArtikelForm({
  artikel,
  canPublish,
}: {
  artikel?: ArtikelInitial
  canPublish: boolean
}) {
  const [state, formAction, isPending] = useActionState(saveArtikelAction, initialState)

  return (
    <form action={formAction} className="mt-6 space-y-5">
      {artikel?.id && <input type="hidden" name="id" value={artikel.id} />}

      <div>
        <label htmlFor="judul" className="block text-sm font-medium text-gray-700">
          Judul Artikel
        </label>
        <input
          id="judul"
          name="judul"
          type="text"
          required
          defaultValue={artikel?.judul ?? ''}
          placeholder="Masukkan judul berita atau artikel"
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
            defaultValue={artikel?.slug ?? ''}
            placeholder="otomatis-dari-judul"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
          />
        </div>

        <div>
          <label htmlFor="kategori" className="block text-sm font-medium text-gray-700">
            Kategori
          </label>
          <select
            id="kategori"
            name="kategori"
            defaultValue={artikel?.kategori ?? 'berita'}
            className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
          >
            <option value="berita">Berita</option>
            <option value="opini">Opini</option>
            <option value="kajian">Kajian</option>
            <option value="rilis">Rilis</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="gambar_sampul" className="block text-sm font-medium text-gray-700">
          URL Gambar Sampul (opsional)
        </label>
        <input
          id="gambar_sampul"
          name="gambar_sampul"
          type="url"
          defaultValue={artikel?.gambar_sampul ?? ''}
          placeholder="https://..."
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
        />
      </div>

      <div>
        <label htmlFor="isi" className="block text-sm font-medium text-gray-700">
          Isi Artikel
        </label>
        <textarea
          id="isi"
          name="isi"
          rows={10}
          defaultValue={artikel?.isi ?? ''}
          placeholder="Tulis isi berita atau artikel di sini..."
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm leading-relaxed text-gray-900 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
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

      {!canPublish && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Sebagai <strong>Penulis</strong>, artikel akan disimpan sebagai <strong>Draf</strong>{' '}
          dan perlu ditinjau oleh Admin Konten untuk diterbitkan.
        </p>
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

        {canPublish && (
          <button
            type="submit"
            name="intent"
            value="terbit"
            disabled={isPending}
            className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
          >
            {isPending ? 'Memproses...' : 'Terbitkan Artikel'}
          </button>
        )}

        <Link
          href="/admin/artikel"
          className="ml-auto text-sm text-gray-600 hover:text-gray-900 hover:underline"
        >
          Batal
        </Link>
      </div>
    </form>
  )
}
