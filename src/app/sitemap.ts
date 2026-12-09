import type { MetadataRoute } from 'next'
import { createClient } from '@/utils/supabase/server'

const BASE_URL = 'https://hmi-komisariat-unbaja-hakikii.vercel.app'

// Sitemap selalu dihasilkan saat request (bukan saat build) supaya berita,
// agenda, dan galeri baru langsung terindeks tanpa redeploy, dan agar build
// CI tidak bergantung pada koneksi Supabase live.
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    '',
    '/profil',
    '/struktur',
    '/berita',
    '/agenda',
    '/galeri',
    '/unduhan',
  ].map((route) => ({
    url: `${BASE_URL}${route}`,
    changeFrequency: 'weekly',
    priority: route === '' ? 1 : 0.8,
  }))

  let artikel: Array<{ slug: string; updated_at: string }> = []
  let agenda: Array<{ slug: string; updated_at: string }> = []
  let album: Array<{ slug: string; updated_at: string }> = []

  try {
    const supabase = await createClient()
    const [resArtikel, resAgenda, resAlbum] = await Promise.all([
      supabase.from('artikel').select('slug, updated_at').eq('status', 'terbit'),
      supabase.from('agenda').select('slug, updated_at').eq('status', 'terbit'),
      supabase.from('album').select('slug, updated_at').eq('status', 'terbit'),
    ])
    // Tahan banting: bila salah satu query gagal (mis. Supabase sedang down),
    // sitemap tetap dirilis dengan rute statis.
    if (resArtikel.error) throw resArtikel.error
    if (resAgenda.error) throw resAgenda.error
    if (resAlbum.error) throw resAlbum.error
    artikel = resArtikel.data ?? []
    agenda = resAgenda.data ?? []
    album = resAlbum.data ?? []
  } catch (err) {
    console.error('[sitemap] Gagal membaca konten terbit, pakai rute statis saja:', err)
  }

  const dynamicRoutes: MetadataRoute.Sitemap = [
    ...(artikel ?? []).map((a) => ({
      url: `${BASE_URL}/berita/${a.slug}`,
      lastModified: a.updated_at,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...(agenda ?? []).map((a) => ({
      url: `${BASE_URL}/agenda/${a.slug}`,
      lastModified: a.updated_at,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...(album ?? []).map((a) => ({
      url: `${BASE_URL}/galeri/${a.slug}`,
      lastModified: a.updated_at,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ]

  return [...staticRoutes, ...dynamicRoutes]
}
