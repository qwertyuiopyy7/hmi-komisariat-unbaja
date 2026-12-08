import type { Metadata } from 'next'
import { PublicHeader } from '@/components/public-header'
import { PublicFooter } from '@/components/public-footer'

export const metadata: Metadata = {
  title: 'Profil | HMI Komisariat Unbaja',
  description: 'Sejarah, visi, misi, tujuan, dan kontak resmi HMI Komisariat Universitas Banten Jaya.',
}

export default function ProfilPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <PublicHeader />

      <main className="flex-1">
        <section className="border-b border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Tentang Organisasi
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Profil HMI Komisariat Unbaja
            </h1>
            <p className="mt-3 text-base text-gray-600">
              Mengenal sejarah, arah gerak, tujuan perkaderan, serta saluran komunikasi resmi
              Himpunan Mahasiswa Islam Komisariat Universitas Banten Jaya.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-4xl space-y-10 px-4 py-12 sm:px-6">
          {/* Sejarah */}
          <section className="rounded-2xl border border-gray-200 p-6 sm:p-8">
            <h2 className="text-xl font-bold text-gray-900">Sejarah Singkat</h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-700 sm:text-base">
              Himpunan Mahasiswa Islam (HMI) didirikan di Yogyakarta pada 5 Februari 1947 (14
              Rabiul Awal 1366 H) atas prakarsa Lafran Pane beserta para mahasiswa Sekolah Tinggi
              Islam. Di tingkat Universitas Banten Jaya (Unbaja), HMI Komisariat Unbaja hadir
              sebagai wadah perkaderan mahasiswa Islam yang menjunjung tinggi nilai keislaman dan
              keindonesiaan.
            </p>
            <p className="mt-3 text-xs text-gray-500">
              * Catatan sejarah khusus berdirinya Komisariat Unbaja dapat dilengkapi oleh pengurus
              aktif.
            </p>
          </section>

          {/* Visi & Misi */}
          <section className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-emerald-50/50 p-6">
              <h2 className="text-lg font-bold text-emerald-950">Visi</h2>
              <p className="mt-3 text-sm leading-relaxed text-gray-700">
                Mewujudkan komisariat sebagai ruang perkaderan yang progresif, berintegritas, dan
                kontributif bagi mahasiswa Universitas Banten Jaya serta masyarakat Banten.
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-900">Misi</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
                <li>Menyelenggarakan perkaderan dan kajian keilmuan secara berkelanjutan.</li>
                <li>Mendorong budaya literasi, penulisan, dan publikasi gagasan kader.</li>
                <li>Menjaga tata kelola arsip dan regenerasi kepengurusan yang tertib.</li>
                <li>Memperkuat peran pengabdian sosial dan kemahasiswaan di kampus.</li>
              </ul>
            </div>
          </section>

          {/* Tujuan */}
          <section className="rounded-2xl border border-emerald-900/15 bg-emerald-900 p-6 text-white sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
              Pasal 4 Anggaran Dasar HMI
            </p>
            <h2 className="mt-1 text-xl font-bold">Tujuan HMI</h2>
            <blockquote className="mt-3 text-base leading-relaxed text-emerald-50 sm:text-lg">
              &ldquo;Terbinanya insan akademis, pencipta, pengabdi yang bernafaskan Islam dan
              bertanggung jawab atas terwujudnya masyarakat adil makmur yang diridhoi Allah
              Subhanahu wa Ta&apos;ala.&rdquo;
            </blockquote>
          </section>

          {/* Kontak */}
          <section className="rounded-2xl border border-gray-200 p-6 sm:p-8">
            <h2 className="text-xl font-bold text-gray-900">Kontak Resmi</h2>
            <div className="mt-4 grid gap-4 text-sm text-gray-700 sm:grid-cols-2">
              <div>
                <p className="font-semibold text-gray-900">Sekretariat</p>
                <p className="mt-1 text-gray-600">
                  Lingkungan Universitas Banten Jaya (Unbaja), Kota Serang, Banten.
                </p>
              </div>
              <div>
                <p className="font-semibold text-gray-900">Email &amp; Media Sosial</p>
                <p className="mt-1 text-gray-600">
                  Email dan kanal media sosial resmi komisariat dapat diperbarui pada tahap
                  kelengkapan konten pengurus.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  )
}
