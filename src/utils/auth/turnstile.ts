const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

type TurnstileVerifyResponse = {
  success: boolean
  'error-codes'?: string[]
}

/**
 * Verifikasi token Cloudflare Turnstile ke endpoint siteverify.
 * Bila TURNSTILE_SECRET_KEY belum diatur, verifikasi dilewati agar
 * fitur tidak memblokir pengguna sebelum kunci asli dipasang.
 */
export async function verifyTurnstileToken(token: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY

  if (!secret) {
    console.warn('[turnstile] TURNSTILE_SECRET_KEY tidak diatur — verifikasi dilewati.')
    return true
  }

  if (!token) {
    return false
  }

  const response = await fetch(TURNSTILE_VERIFY_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret, response: token }),
    cache: 'no-store',
  })

  if (!response.ok) {
    return false
  }

  const data = (await response.json()) as TurnstileVerifyResponse
  return data.success === true
}
