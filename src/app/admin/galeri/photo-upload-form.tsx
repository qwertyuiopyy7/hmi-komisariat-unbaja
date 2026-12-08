'use client'

import { useActionState } from 'react'
import { uploadAlbumPhotosAction, type GaleriActionState } from './actions'

const initialState: GaleriActionState = {}

export function MultiPhotoUploadForm({ albumId }: { albumId: string }) {
  const [state, formAction, isPending] = useActionState(uploadAlbumPhotosAction, initialState)

  return (
    <form action={formAction} className="mt-4 space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
      <input type="hidden" name="album_id" value={albumId} />

      <div>
        <label htmlFor="fotos" className="block text-sm font-medium text-gray-700">
          Unggah Banyak Foto Sekaligus (JPEG/PNG/WebP, maks. 5 MB/foto)
        </label>
        <input
          id="fotos"
          name="fotos"
          type="file"
          multiple
          required
          accept="image/jpeg,image/png,image/webp"
          className="mt-1 block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-700 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-emerald-800"
        />
      </div>

      <div>
        <label htmlFor="keterangan" className="block text-xs font-medium text-gray-700">
          Keterangan Default (opsional, bisa diubah per foto)
        </label>
        <input
          id="keterangan"
          name="keterangan"
          type="text"
          placeholder="Contoh: Sesi pembukaan kegiatan"
          className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
        />
      </div>

      {state.error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {state.error}
        </div>
      )}
      {state.success && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {state.success}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {isPending ? 'Mengunggah...' : 'Unggah Foto'}
      </button>
    </form>
  )
}
