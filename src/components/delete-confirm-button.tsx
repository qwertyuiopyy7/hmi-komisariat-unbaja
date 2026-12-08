'use client'

import { useState } from 'react'

export function DeleteConfirmButton({
  label = 'Hapus',
  confirmMessage = 'Yakin ingin menghapus item ini? Tindakan ini tidak dapat dibatalkan.',
  className = 'rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50',
}: {
  label?: string
  confirmMessage?: string
  className?: string
}) {
  const [confirming, setConfirming] = useState(false)

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={className}
      >
        {label}
      </button>
    )
  }

  return (
    <div className="inline-flex items-center gap-1.5" title={confirmMessage}>
      <button
        type="submit"
        className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
      >
        Ya, Hapus
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
      >
        Batal
      </button>
    </div>
  )
}
