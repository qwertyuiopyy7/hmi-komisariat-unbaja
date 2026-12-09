import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Panduan Admin | HMI Komisariat Unbaja',
  description: 'Panduan pengelolaan website untuk pengurus.',
  robots: { index: false, follow: false },
}

const BAGIAN = [
  {
    judul: '1. Masuk dan Peran',
    isi: [
      'Masuk melalui halaman /login menggunakan email dan kata sandi pengurus. Lupa kata sandi? Gunakan tautan "Lupa kata sandi" dan cek folder Spam/Junk pada email.',
      'Ada tiga peran: Penulis (mengelola draf artikel miliknya sendiri), Admin Konten (menerbitkan artikel serta mengelola agenda, galeri, dan unduhan), dan Super Admin (semua akses, termasuk database kader/alumni dan akun pengguna).',
    ],
  },
  {
    judul: '2. Berita dan Artikel',
    isi: [
      'Buka dasbor admin, pilih menu Artikel, lalu "Tulis Baru". Isi judul, kategori, gambar sampul, dan isi artikel.',
      'Simpan sebagai draf untuk menyunting lagi nanti. Hanya Admin Konten dan Super Admin yang dapat menekan tombol Terbitkan.',
    ],
  },
  {
    judul: '3. Agenda, Galeri, dan Unduhan',
    isi: [
      'Agenda: tambah judul, waktu, tempat, deskripsi, dan poster. Agenda yang lewat tanggalnya otomatis berpindah ke arsip pada halaman publik.',
      'Galeri: buat album per kegiatan, unggah banyak foto sekaligus, atur sampul dan urutan.',
      'Unduhan: unggah dokumen PDF/DOCX/XLSX lalu tentukan visibilitasnya (publik atau internal).',
    ],
  },
  {
    judul: '4. Struktur Pengurus dan Periode',
    isi: [
      'Pada menu Struktur, tambahkan periode kepengurusan baru setiap pergantian tanpa menghapus arsip periode lama.',
      'Tandai satu periode sebagai periode aktif, isi bidang dan jabatan, lalu pilih nama pengurus dari database kader (khusus Super Admin).',
    ],
  },
  {
    judul: '5. Database Kader dan Alumni (Super Admin)',
    isi: [
      'Menu Anggota hanya dapat diakses Super Admin dan tidak pernah tampil di halaman publik.',
      'Pastikan persetujuan anggota tercatat sebelum data dimasukkan (UU PDP). Gunakan impor/ekspor CSV untuk pemindahan data antar kepengurusan.',
      'Jika ada anggota yang meminta datanya dihapus, hapus barisnya — relasi jabatan akan dianonimkan otomatis.',
    ],
  },
  {
    judul: '6. Serah Terima Antar Kepengurusan',
    isi: [
      'Sebelum masa jabatan berakhir: ekspor database kader/alumni, pastikan semua periode dan arsip konten lengkap, lalu serahkan akun pengurus kepada periode berikutnya.',
      'Pengurus baru sebaiknya segera mengganti kata sandi akun yang diterima.',
    ],
  },
]

export default function PanduanAdminPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-extrabold text-gray-900">Panduan Admin</h1>
      <p className="mt-3 text-gray-600">
        Panduan singkat mengelola website HMI Komisariat Unbaja bagi pengurus.
      </p>
      <div className="mt-10 space-y-8">
        {BAGIAN.map((bagian) => (
          <section
            key={bagian.judul}
            className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold text-emerald-800">{bagian.judul}</h2>
            {bagian.isi.map((paragraf) => (
              <p key={paragraf.slice(0, 24)} className="mt-3 text-sm leading-relaxed text-gray-600">
                {paragraf}
              </p>
            ))}
          </section>
        ))}
      </div>
    </main>
  )
}