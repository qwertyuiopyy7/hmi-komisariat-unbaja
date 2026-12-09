import { describe, expect, it } from 'vitest'
import { getSafeNextPath } from '@/utils/auth/safe-next'

describe('getSafeNextPath', () => {
  it('menerima path relatif internal biasa', () => {
    expect(getSafeNextPath('/admin')).toBe('/admin')
    expect(getSafeNextPath('/admin/artikel')).toBe('/admin/artikel')
    expect(getSafeNextPath('/berita?halaman=2')).toBe('/berita?halaman=2')
  })

  it('memakai fallback bila next kosong, null, atau undefined', () => {
    expect(getSafeNextPath(null)).toBe('/admin')
    expect(getSafeNextPath(undefined)).toBe('/admin')
    expect(getSafeNextPath('')).toBe('/admin')
    expect(getSafeNextPath(null, '/berita')).toBe('/berita')
  })

  it('menolak protokol-relative URL (//evil.com) untuk mencegah open redirect', () => {
    expect(getSafeNextPath('//evil.com')).toBe('/admin')
    expect(getSafeNextPath('//evil.com/admin')).toBe('/admin')
  })

  it('menolak backslash ganda (/\\evil.com) untuk mencegah open redirect', () => {
    expect(getSafeNextPath('/\\evil.com')).toBe('/admin')
    expect(getSafeNextPath('/\\/evil.com')).toBe('/admin')
  })

  it('menolak URL absolut ke domain luar', () => {
    expect(getSafeNextPath('https://evil.com')).toBe('/admin')
    expect(getSafeNextPath('http://evil.com')).toBe('/admin')
    expect(getSafeNextPath('javascript:alert(1)')).toBe('/admin')
    expect(getSafeNextPath('evil.com/admin')).toBe('/admin')
  })

  it('fallback bisa dikustomisasi', () => {
    expect(getSafeNextPath('//evil.com', '/login')).toBe('/login')
  })
})
