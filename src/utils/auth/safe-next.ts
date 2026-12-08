export function getSafeNextPath(rawNext: string | null | undefined, fallback = '/admin'): string {
  if (!rawNext) return fallback
  if (rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/\\')) {
    return rawNext
  }
  return fallback
}
