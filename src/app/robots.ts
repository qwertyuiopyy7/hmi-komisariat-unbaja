import type { MetadataRoute } from 'next'

const BASE_URL = 'https://hmi-komisariat-unbaja-hakikii.vercel.app'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/login', '/lupa-password', '/reset-password', '/auth'],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}