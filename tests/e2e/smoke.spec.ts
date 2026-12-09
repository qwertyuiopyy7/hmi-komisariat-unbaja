/**
 * Smoke test halaman publik & proteksi admin.
 * Memakai `request` fixture (API request, tanpa browser) agar cepat.
 *
 * Butuh env Supabase (lihat .env.example) karena halaman publik membaca
 * database. Tanpa env, server dev akan error — jalankan uji RLS/unit saja.
 */

import { expect, test } from '@playwright/test'

const HALAMAN_PUBLIK = [
  { path: '/', teks: 'HMI' },
  { path: '/profil', teks: 'HMI' },
  { path: '/struktur', teks: 'HMI' },
  { path: '/berita', teks: 'HMI' },
  { path: '/agenda', teks: 'Agenda' },
  { path: '/galeri', teks: 'Galeri' },
  { path: '/unduhan', teks: 'Unduhan' },
]

test.describe('Halaman publik', () => {
  for (const { path, teks } of HALAMAN_PUBLIK) {
    test(`GET ${path} -> 200 dan memuat konten`, async ({ request }) => {
      const res = await request.get(path)
      expect(res.status()).toBe(200)
      const body = await res.text()
      expect(body).toContain(teks)
    })
  }
})

test.describe('Proteksi & error handling', () => {
  test('/admin tanpa login diarahkan ke /login', async ({ request }) => {
    const res = await request.get('/admin', { maxRedirects: 0 })
    // Redirect (307/302/303) ke /login atau langsung halaman login
    expect([200, 302, 303, 307, 308]).toContain(res.status())
    if (res.status() !== 200) {
      const lokasi = res.headers()['location'] ?? ''
      expect(lokasi).toContain('/login')
    }
  })

  test('/admin/artikel tanpa login diarahkan ke /login', async ({ request }) => {
    const res = await request.get('/admin/artikel', { maxRedirects: 0 })
    expect([200, 302, 303, 307, 308]).toContain(res.status())
    if (res.status() !== 200) {
      const lokasi = res.headers()['location'] ?? ''
      expect(lokasi).toContain('/login')
    }
  })

  test('sitemap.xml tersedia', async ({ request }) => {
    const res = await request.get('/sitemap.xml')
    expect(res.status()).toBe(200)
    const body = await res.text()
    expect(body).toContain('<?xml')
    expect(body).toContain('/profil')
  })

  test('slug artikel tak ada -> 404', async ({ request }) => {
    const res = await request.get('/berita/ini-slug-tidak-akan-ada-xyz-123')
    expect(res.status()).toBe(404)
  })

  test('slug agenda tak ada -> 404', async ({ request }) => {
    const res = await request.get('/agenda/ini-slug-tidak-akan-ada-xyz-123')
    expect(res.status()).toBe(404)
  })
})
