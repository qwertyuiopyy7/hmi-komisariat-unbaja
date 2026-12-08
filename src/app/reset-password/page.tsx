import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { ResetPasswordForm } from './reset-password-form'

export default async function ResetPasswordPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const hasSession = Boolean(data?.claims)

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            HMI Komisariat Unbaja
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">Atur Ulang Kata Sandi</h1>
          <p className="mt-2 text-sm text-gray-600">
            Masukkan kata sandi baru Anda (minimal 8 karakter).
          </p>
        </div>

        {hasSession ? (
          <ResetPasswordForm />
        ) : (
          <div className="mt-6 space-y-4 text-center">
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Sesi atur ulang kata sandi tidak ditemukan atau sudah kedaluwarsa. Silakan minta
              tautan baru.
            </div>
            <Link
              href="/lupa-password"
              className="inline-block w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              Minta Tautan Baru
            </Link>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link href="/login" className="text-sm text-gray-500 hover:text-gray-800 hover:underline">
            ← Kembali ke halaman Masuk
          </Link>
        </div>
      </div>
    </main>
  )
}
