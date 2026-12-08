'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'

export type GalleryPhoto = {
  id: string
  berkas_foto: string
  keterangan: string | null
}

export function GalleryLightbox({
  photos,
  albumTitle,
}: {
  photos: GalleryPhoto[]
  albumTitle: string
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  useEffect(() => {
    if (activeIndex === null) return

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setActiveIndex(null)
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((idx) => (idx === null ? null : (idx + 1) % photos.length))
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((idx) =>
          idx === null ? null : (idx - 1 + photos.length) % photos.length
        )
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeIndex, photos.length])

  const activePhoto = activeIndex !== null ? photos[activeIndex] : null

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo, index) => {
          const altText = photo.keterangan?.trim() || `${albumTitle} - Foto ${index + 1}`
          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Perbesar ${altText}`}
              className="group overflow-hidden rounded-2xl border border-gray-200 bg-white text-left shadow-sm transition hover:border-emerald-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <div className="relative aspect-[4/3] w-full bg-gray-100">
                <Image
                  src={photo.berkas_foto}
                  alt={altText}
                  fill
                  loading="lazy"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              {photo.keterangan && (
                <p className="px-4 py-2.5 text-xs text-gray-700 line-clamp-2">
                  {photo.keterangan}
                </p>
              )}
            </button>
          )
        })}
      </div>

      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Penampil foto galeri"
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Tutup lightbox"
              className="mb-3 self-end rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
            >
              Tutup (Esc)
            </button>

            <div className="relative h-[65vh] w-full overflow-hidden rounded-xl bg-black">
              <Image
                src={activePhoto.berkas_foto}
                alt={activePhoto.keterangan?.trim() || albumTitle}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            <div className="mt-3 flex w-full items-center justify-between gap-4 text-white">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((activeIndex - 1 + photos.length) % photos.length)
                }
                aria-label="Foto sebelumnya"
                className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"
              >
                &larr; Sebelumnya
              </button>
              <p className="text-center text-sm text-gray-200">
                {activePhoto.keterangan || `${activeIndex + 1} / ${photos.length}`}
              </p>
              <button
                type="button"
                onClick={() => setActiveIndex((activeIndex + 1) % photos.length)}
                aria-label="Foto berikutnya"
                className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"
              >
                Berikutnya &rarr;
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
