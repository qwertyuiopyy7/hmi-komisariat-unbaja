import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { logoutAction } from '@/app/auth/actions'

const ALLOWED_ROLES = new Set(['penulis', 'admin_konten', 'super_admin'])

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('nama, peran, status_aktif')
    .eq('id', user.id)
    .single()

  if (!profile || profile.status_aktif !== true || !ALLOWED_ROLES.has(profile.peran)) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-base font-bold text-emerald-800">
              Dasbor HMI Unbaja
            </Link>
            <nav className="hidden items-center gap-3 text-sm sm:flex">
              <Link href="/admin" className="text-gray-600 hover:text-emerald-800">
                Ringkasan
              </Link>
              <Link href="/admin/artikel" className="text-gray-600 hover:text-emerald-800">
                Artikel
              </Link>
              {(profile.peran === 'admin_konten' || profile.peran === 'super_admin') && (
                <>
                  <Link href="/admin/agenda" className="text-gray-600 hover:text-emerald-800">
                    Agenda
                  </Link>
                  <Link href="/admin/galeri" className="text-gray-600 hover:text-emerald-800">
                    Galeri
                  </Link>
                  <Link href="/admin/unduhan" className="text-gray-600 hover:text-emerald-800">
                    Unduhan
                  </Link>
                  <Link href="/admin/struktur" className="text-gray-600 hover:text-emerald-800">
                    Struktur
                  </Link>
                </>
              )}
              {profile.peran === 'super_admin' && (
                <Link href="/admin/anggota" className="font-semibold text-emerald-800 hover:underline">
                  Anggota
                </Link>
              )}
            </nav>
            <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 md:inline-block">
              {profile.peran.replace('_', ' ')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/" className="text-xs text-gray-600 hover:text-gray-900 hover:underline">
              Lihat Situs
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-100"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  )
}
