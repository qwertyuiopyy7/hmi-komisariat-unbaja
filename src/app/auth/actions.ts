'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { getSafeNextPath } from '@/utils/auth/safe-next'
import { verifyTurnstileToken } from '@/utils/auth/turnstile'

export type AuthActionState = {
  error?: string
  success?: string
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const next = getSafeNextPath(String(formData.get('next') ?? ''), '/admin')

  if (!email || !password) {
    return { error: 'Email dan kata sandi wajib diisi.' }
  }

  if (!(await verifyTurnstileToken(String(formData.get('turnstile_token') ?? '')))) {
    return {
      error:
        'Verifikasi keamanan Cloudflare belum berhasil. Muat ulang halaman, selesaikan kotak verifikasi, lalu coba lagi.',
    }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: 'Email atau kata sandi salah, atau akun tidak aktif.' }
  }

  redirect(next)
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get('email') ?? '').trim()

  if (!email) {
    return { error: 'Alamat email wajib diisi.' }
  }

  if (!(await verifyTurnstileToken(String(formData.get('turnstile_token') ?? '')))) {
    return {
      error:
        'Verifikasi keamanan Cloudflare belum berhasil. Muat ulang halaman, selesaikan kotak verifikasi, lalu coba lagi.',
    }
  }

  const headerList = await headers()
  const origin =
    headerList.get('origin') ??
    `${headerList.get('x-forwarded-proto') ?? 'http'}://${headerList.get('x-forwarded-host') ?? headerList.get('host') ?? 'localhost:3000'}`

  const supabase = await createClient()
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  })

  // Selalu tampilkan pesan yang sama untuk mencegah enumerasi akun
  return {
    success:
      'Jika email tersebut terdaftar, tautan untuk mengatur ulang kata sandi telah dikirim. Periksa kotak masuk atau folder Spam/Junk Anda jika email belum terlihat.',
  }
}

export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const password = String(formData.get('password') ?? '')
  const confirmPassword = String(formData.get('confirmPassword') ?? '')

  if (password.length < 8) {
    return { error: 'Kata sandi baru minimal 8 karakter.' }
  }

  if (password !== confirmPassword) {
    return { error: 'Konfirmasi kata sandi tidak cocok.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    return {
      error:
        'Gagal memperbarui kata sandi. Tautan mungkin sudah kedaluwarsa, silakan minta tautan baru.',
    }
  }

  redirect('/admin')
}

export async function logoutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}
