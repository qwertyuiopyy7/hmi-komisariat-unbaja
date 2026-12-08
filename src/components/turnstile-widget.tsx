'use client'

import { useEffect } from 'react'
import { Turnstile } from '@marsidev/react-turnstile'

type TurnstileWidgetProps = {
  onTokenChange: (token: string) => void
}

/**
 * Widget Cloudflare Turnstile untuk form publik.
 * Tidak dirender bila NEXT_PUBLIC_TURNSTILE_SITE_KEY belum diatur.
 * Token bersifat sekali pakai: saat widget dilepas (mis. setiap upaya kirim
 * form), token lama dibersihkan lewat cleanup agar pengguna menyelesaikan
 * tantangan baru.
 */
export function TurnstileWidget({ onTokenChange }: TurnstileWidgetProps) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

  useEffect(() => {
    return () => onTokenChange('')
  }, [onTokenChange])

  if (!siteKey) {
    return null
  }

  return (
    <Turnstile
      siteKey={siteKey}
      onSuccess={onTokenChange}
      onExpire={() => onTokenChange('')}
      onError={() => onTokenChange('')}
      options={{ theme: 'light' }}
    />
  )
}
