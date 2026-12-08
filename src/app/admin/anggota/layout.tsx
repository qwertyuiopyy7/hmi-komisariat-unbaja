import type { Metadata } from 'next'
import { requireSuperAdmin } from '@/utils/admin/staff-auth'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Database Anggota | HMI Komisariat Unbaja',
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminAnggotaLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  await requireSuperAdmin()
  return <>{children}</>
}
