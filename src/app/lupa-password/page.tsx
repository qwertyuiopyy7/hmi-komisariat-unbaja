import Link from 'next/link'
import { ForgotPasswordForm } from './forgot-password-form'

export default function LupaPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            HMI Komisariat Unbaja
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">Lupa Kata Sandi</h1>
          <p className="mt-2 text-sm text-gray-600">
            Masukkan alamat email Anda untuk menerima tautan pengaturan ulang kata sandi.
          </p>
        </div>

        <ForgotPasswordForm />

        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
          <strong>Catatan:</strong> Email atur ulang kata sandi kemungkinan masuk ke folder{' '}
          <strong>Spam</strong> atau <strong>Junk</strong>. Mohon periksa folder tersebut jika
          email belum muncul di kotak masuk.
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/login"
            className="text-sm font-medium text-emerald-700 hover:underline"
          >
            ← Kembali ke halaman Masuk
          </Link>
        </div>
      </div>
    </main>
  )
}
