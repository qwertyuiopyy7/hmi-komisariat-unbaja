import type { MetadataRoute } from 'next'
import { createClient } from '@/utils/supabase/server'

const BASE_URL = 'https://hmi-komisariat-unbaja-hakikii.vercel.app'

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

  const supabase = await createClient()
  const [{ data: artikel }, { data: agenda }, { data: album }] = await Promise.all([
    supabase.from('artikel').select('slug, updated_at').eq('status', 'terbit'),
    supabase.from('agenda').select('slug, updated_at').eq('status', 'terbit'),
    supabase.from('album').select('slug, updated_at').eq('status', 'terbit'),
  ])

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
