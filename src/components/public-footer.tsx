import Link from 'next/link'

export function PublicFooter() {
  return (
    <footer className="border-t border-gray-200 bg-gray-950 text-gray-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-base font-bold text-white">HMI Komisariat Unbaja</p>
          <p className="mt-2 text-sm leading-relaxed text-gray-400">
            Himpunan Mahasiswa Islam Komisariat Universitas Banten Jaya. Wadah pembinaan kader,
            karya tulis, dan pengabdian mahasiswa.
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Navigasi</p>
          <ul className="mt-2 space-y-1.5 text-sm text-gray-400">
            <li>
              <Link href="/" className="hover:text-white">
                Beranda
              </Link>
            </li>
            <li>
              <Link href="/profil" className="hover:text-white">
                Profil Organisasi
              </Link>
            </li>
            <li>
              <Link href="/struktur" className="hover:text-white">
                Struktur Pengurus
              </Link>
            </li>
            <li>
              <Link href="/berita" className="hover:text-white">
                Berita &amp; Artikel
              </Link>
            </li>
            <li>
              <Link href="/agenda" className="hover:text-white">
                Agenda Kegiatan
              </Link>
            </li>
            <li>
              <Link href="/galeri" className="hover:text-white">
                Galeri Foto
              </Link>
            </li>
            <li>
              <Link href="/unduhan" className="hover:text-white">
                Unduhan Dokumen
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white">
                Masuk Pengurus
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Sekretariat &amp; Kontak</p>
          <p className="mt-2 text-sm text-gray-400">
            Universitas Banten Jaya, Kota Serang, Banten.
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Kontak resmi komisariat dapat dilengkapi pengurus melalui profil organisasi.
          </p>
        </div>
      </div>

      <div className="border-t border-gray-800 px-4 py-4 text-center text-xs text-gray-500">
        &copy; {new Date().getFullYear()} HMI Komisariat Unbaja.
      </div>
    </footer>
  )
}
