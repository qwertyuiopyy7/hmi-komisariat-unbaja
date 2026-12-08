import Link from 'next/link'
import { LoginForm } from './login-form'
import { getSafeNextPath } from '@/utils/auth/safe-next'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const params = await searchParams
  const nextPath = getSafeNextPath(params.next, '/admin')

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            HMI Komisariat Unbaja
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">Masuk Pengurus</h1>
          <p className="mt-2 text-sm text-gray-600">
            Hanya akun pengurus terdaftar yang dapat mengakses dasbor pengelolaan.
          </p>
        </div>

        <LoginForm nextPath={nextPath} />

        <div className="mt-6 text-center">
          <Link href="/" className="text-sm text-gray-500 hover:text-gray-800 hover:underline">
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  )
}
