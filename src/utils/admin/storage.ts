import crypto from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

export const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB

export const DOC_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
])
export const MAX_DOC_BYTES = 10 * 1024 * 1024 // 10 MB

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
}

export function validateUploadFile(
  file: File,
  allowedMimes: Set<string>,
  maxBytes: number,
  label: string
): string | null {
  if (!allowedMimes.has(file.type)) {
    return `Tipe berkas ${label} tidak didukung.`
  }
  if (file.size <= 0 || file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024))
    return `Ukuran berkas ${label} harus lebih dari 0 dan maksimal ${mb} MB.`
  }
  return null
}

export function buildSafeStoragePath(file: File, prefix = ''): string {
  const ext = EXT_BY_MIME[file.type] ?? 'bin'
  const randomName = `${crypto.randomUUID()}.${ext}`
  return prefix ? `${prefix}/${randomName}` : randomName
}

export function extractStoragePathFromPublicUrl(
  publicUrl: string | null | undefined,
  bucket: string
): string | null {
  if (!publicUrl) return null
  const marker = `/storage/v1/object/public/${bucket}/`
  const idx = publicUrl.indexOf(marker)
  if (idx === -1) return null
  return decodeURIComponent(publicUrl.slice(idx + marker.length))
}

export async function removeStorageObjectQuietly(
  supabase: SupabaseClient,
  bucket: string,
  pathOrPublicUrl: string | null | undefined
) {
  if (!pathOrPublicUrl) return
  const path = pathOrPublicUrl.startsWith('http')
    ? extractStoragePathFromPublicUrl(pathOrPublicUrl, bucket)
    : pathOrPublicUrl
  if (!path) return
  await supabase.storage.from(bucket).remove([path])
}
