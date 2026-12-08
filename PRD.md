# PRD Website HMI Komisariat Unbaja

Versi 1.0 (draf) · 8 Desember 2026

## 1. Ringkasan

Website resmi Himpunan Mahasiswa Islam (HMI) Komisariat Universitas Banten Jaya (Unbaja) sebagai pusat profil organisasi, publikasi karya kader, arsip kegiatan, dan database kader serta alumni. Dikelola oleh pengurus yang bisa coding.

## 2. Masalah dan tujuan

Asumsi masalah yang perlu dikonfirmasi pengurus: informasi organisasi tersebar di media sosial, dokumen sulit dicari, dan data kader hilang saat pergantian kepengurusan.

- Menyediakan profil resmi yang mudah ditemukan mahasiswa dan publik.
- Menjadi wadah berita dan artikel kader.
- Menyimpan data kader dan alumni secara aman dan berkelanjutan.
- Memudahkan serah terima antar periode.

## 3. Pengguna dan hak akses

| Peran | Hak akses |
| --- | --- |
| Pengunjung | Membaca halaman publik dan mengunduh dokumen publik |
| Penulis (kader) | Membuat dan mengedit draf artikelnya sendiri |
| Admin konten | Menerbitkan artikel, mengelola agenda, galeri, dan dokumen |
| Super admin | Semua akses, termasuk akun dan database kader serta alumni |

## 4. Ruang lingkup

Masuk versi 1: halaman publik, berita dan artikel, struktur pengurus, agenda, galeri, unduhan, database kader dan alumni, serta login admin.

Di luar versi 1: pendaftaran LK1 online, pembayaran atau iuran, forum, aplikasi mobile, dan portal login alumni.

## 5. Halaman

| Halaman | Isi |
| --- | --- |
| Beranda | Sambutan, berita terbaru, agenda terdekat |
| Profil | Sejarah, visi, misi, tujuan, kontak |
| Struktur | Pengurus dan bidang per periode |
| Berita dan Artikel | Daftar, kategori, pencarian, detail |
| Agenda | Kegiatan mendatang dan yang sudah lewat |
| Galeri | Album foto per kegiatan |
| Unduhan | Dokumen dan materi publik |
| Admin | Dasbor pengelolaan, hanya setelah login |

## 6. Kebutuhan fungsional

| Kode | Fitur | Kriteria diterima | Prioritas |
| --- | --- | --- | --- |
| F1 | Login admin | Hanya akun terdaftar bisa masuk; ada reset kata sandi | Wajib |
| F2 | Berita dan artikel | Ada status draf dan terbit; gambar sampul; kategori | Wajib |
| F3 | Struktur pengurus | Admin bisa menambah periode tanpa menghapus yang lama | Wajib |
| F4 | Agenda | Judul, waktu, tempat, deskripsi; otomatis pindah ke arsip | Wajib |
| F5 | Galeri | Unggah banyak foto per album; ukuran dikompres | Penting |
| F6 | Unduhan | Dokumen bisa diatur publik atau internal | Penting |
| F7 | Database kader dan alumni | Tambah, edit, cari, filter angkatan, impor dan ekspor CSV | Wajib |

## 7. Data

| Entitas | Kolom utama |
| --- | --- |
| User | nama, email, peran, status aktif |
| Anggota | nama, angkatan, fakultas, prodi, tahun LK1, status (kader atau alumni), kontak, pekerjaan |
| Periode dan Jabatan | tahun periode, bidang, jabatan, anggota |
| Artikel | judul, slug, isi, kategori, penulis, status, tanggal terbit |
| Agenda | judul, waktu, tempat, deskripsi |
| Album dan Foto | judul, tanggal, berkas foto, keterangan |
| Dokumen | judul, berkas, kategori, visibilitas |

## 8. Keamanan dan privasi

- Database kader dan alumni tidak boleh tampil di halaman publik.
- Minta persetujuan anggota sebelum menyimpan data, dan sediakan cara memperbaiki atau menghapusnya sesuai UU Pelindungan Data Pribadi.
- Jangan simpan NIK atau data yang tidak diperlukan.
- Aktifkan HTTPS, kebijakan akses per peran di database, dan backup rutin.
- Kunci API disimpan di environment variable, bukan di repositori.

## 9. Kebutuhan non-fungsional

- Nyaman dibuka di ponsel.
- Halaman publik dimuat di bawah 3 detik pada jaringan 4G.
- SEO dasar: judul, deskripsi, sitemap.
- Bahasa Indonesia.

## 10. Teknologi yang disarankan

Next.js dan Tailwind CSS untuk tampilan, Supabase untuk database, login, dan penyimpanan berkas, serta Vercel untuk hosting. Kode disimpan di GitHub milik organisasi, bukan akun pribadi. Periksa batas paket gratis sebelum dipakai.

## 11. Tahapan

Estimasi untuk 1–2 orang paruh waktu.

| Tahap | Hasil | Estimasi |
| --- | --- | --- |
| 1 | Setup proyek, desain, halaman profil dan struktur | 1 minggu |
| 2 | Login, peran, berita dan artikel | 2 minggu |
| 3 | Agenda, galeri, unduhan | 1 minggu |
| 4 | Database kader dan alumni | 2 minggu |
| 5 | Uji coba, isi konten, rilis, panduan admin | 1 minggu |

## 12. Ukuran keberhasilan

- Minimal 2 artikel terbit per bulan.
- Data pengurus periode aktif lengkap saat rilis.
- Pengurus baru bisa mengelola website dengan membaca panduan.

## 13. Yang perlu dilengkapi

- [ ] Sejarah, visi, dan misi komisariat
- [ ] Logo, warna, dan foto kegiatan
- [ ] Susunan pengurus periode aktif
- [ ] Kontak dan media sosial resmi
- [ ] Nama domain dan anggaran
- [ ] Penanggung jawab data kader dan alumni
