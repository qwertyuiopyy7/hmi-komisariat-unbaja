'use client'

import { useActionState } from 'react'
import {
  confirmImportCsvAction,
  previewImportCsvAction,
  type CsvPreviewState,
} from '../actions'

const initialState: CsvPreviewState = {}

export function ImportCsvClient() {
  const [previewState, previewAction, isPreviewPending] = useActionState(
    previewImportCsvAction,
    initialState
  )
  const [confirmState, confirmAction, isConfirmPending] = useActionState(
    confirmImportCsvAction,
    initialState
  )

  return (
    <div className="mt-6 space-y-6">
      <form
        action={previewAction}
        className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-5"
      >
        <div>
          <label htmlFor="csv_file" className="block text-sm font-medium text-gray-700">
            Pilih Berkas CSV (maks. 2 MB, maks. 500 baris)
          </label>
          <input
            id="csv_file"
            name="csv_file"
            type="file"
            accept=".csv,text/csv"
            required
            className="mt-1.5 block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-700 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-emerald-800"
          />
          <p className="mt-1.5 text-xs text-gray-500">
            Kolom wajib: <code>nama</code>, <code>status</code> (kader/alumni),{' '}
            <code>persetujuan_at</code>, dan <code>persetujuan_cara</code>. Berkas tidak disimpan
            permanen di server.
          </p>
        </div>

        {previewState.error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {previewState.error}
          </div>
        )}

        <button
          type="submit"
          disabled={isPreviewPending}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {isPreviewPending ? 'Memvalidasi...' : 'Pratinjau & Validasi CSV'}
        </button>
      </form>

      {previewState.validRows && (
        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-gray-900">Hasil Pratinjau Impor</h2>
          <div className="grid gap-3 text-center sm:grid-cols-3">
            <div className="rounded-lg bg-emerald-50 p-3">
              <p className="text-xs text-emerald-800">Baris Valid</p>
              <p className="text-xl font-bold text-emerald-900">
                {previewState.validRows.length}
              </p>
            </div>
            <div className="rounded-lg bg-red-50 p-3">
              <p className="text-xs text-red-800">Baris Error</p>
              <p className="text-xl font-bold text-red-900">
                {previewState.errors?.length ?? 0}
              </p>
            </div>
            <div className="rounded-lg bg-amber-50 p-3">
              <p className="text-xs text-amber-800">Duplikat Dilewati</p>
              <p className="text-xl font-bold text-amber-900">
                {previewState.duplicates?.length ?? 0}
              </p>
            </div>
          </div>

          {previewState.errors && previewState.errors.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <p className="font-bold">Daftar Error per Baris:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {previewState.errors.map((err, i) => (
                  <li key={i}>
                    Baris {err.line}: {err.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {previewState.duplicates && previewState.duplicates.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <p className="font-bold">Daftar Duplikat (dilewati):</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {previewState.duplicates.map((dup, i) => (
                  <li key={i}>
                    Baris {dup.line}: {dup.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {previewState.validRows.length > 0 && (
            <form action={confirmAction} className="pt-2">
              <input
                type="hidden"
                name="valid_rows_json"
                value={JSON.stringify(previewState.validRows)}
              />
              <button
                type="submit"
                disabled={isConfirmPending}
                className="rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-60"
              >
                {isConfirmPending
                  ? 'Menyimpan...'
                  : `Konfirmasi Simpan ${previewState.validRows.length} Data Valid`}
              </button>
            </form>
          )}
        </div>
      )}

      {confirmState.error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {confirmState.error}
        </div>
      )}
      {confirmState.success && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {confirmState.success}
        </div>
      )}
    </div>
  )
}
