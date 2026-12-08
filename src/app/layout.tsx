import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'HMI Komisariat UNBAJA',
  description: 'Sistem Informasi HMI Komisariat UNBAJA',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}
