import Link from 'next/link'

export default function AuthCodeErrorPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-red-600">
          Verifikasi Gagal
        </p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">
          Tautan Tidak Valid atau Kedaluwarsa
        </h1>
        <p className="mt-3 text-sm text-gray-600">
          Tautan konfirmasi yang Anda gunakan sudah tidak berlaku atau telah digunakan sebelumnya.
          Silakan coba masuk kembali atau minta tautan atur ulang kata sandi yang baru.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/login"
            className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            Kembali ke Masuk
          </Link>
          <Link
            href="/lupa-password"
            className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            Lupa Kata Sandi
          </Link>
        </div>
      </div>
    </main>
  )
}
