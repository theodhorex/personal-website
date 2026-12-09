# Raka Studio

Portofolio interaktif dengan tampilan pembuka berbahasa Inggris dan sepuluh studi kasus contoh berbahasa Indonesia. Tampilan utama memuat tulisan kaca “hello” yang bisa diputar. Kartu karya memiliki gambar kedua dan halaman detail yang dapat dibuka lewat tautan langsung.

## Buka website

Buka file HTML siap pakai yang menyertai arsip ini dengan browser modern. Gambar, font, JavaScript, dan suara tersedia secara lokal. Pada perangkat yang tidak mendukung WebGL, halaman memakai ilustrasi pengganti.

## Jalankan kode sumber

Gunakan Node.js 22.12 atau lebih baru dan npm. Dari folder yang berisi package.json, jalankan perintah berikut.

```bash
npm ci
npm run dev
```

Buka alamat lokal yang ditampilkan Vite. Untuk membuat ulang file HTML mandiri, jalankan perintah berikut.

```bash
npm run build
```

Hasilnya ada di `dist/index.html`. File itu bisa dipindahkan sendiri.

## Ubah konten

- Edit identitas, bio, dan tautan email di `index.html`. Alamat `raka@example.com` adalah contoh.
- Edit judul, tahun, dan isi studi kasus di `src/content.js`.
- Setiap proyek mempunyai dua berkas di `assets/`. Misalnya, `sela.webp` untuk sampul dan `sela-alt.webp` untuk gambar ketika kartu disorot. Nama ini mengikuti slug proyek.
- Warna dan tata letak utama ada di `src/style.css`. Bentuk tulisan, panah 3D, dan stiker ada di `src/models.js`.

## Interaksi

Tulisan “hello” berputar dari samping saat halaman terbuka dan kembali miring saat digulir. Di bagian kontak, tulisan kaca membalik dari bawah mengikuti posisi scroll. Sapukan kursor melintasi huruf tanpa mengeklik. Bagian huruf yang dilewati melengkung searah sapuan, lalu kembali ke bentuk semula saat aliran di sekitarnya mereda.

Geser tulisan kaca atau fokuskan lalu tekan panah kiri dan kanan. Arahkan penunjuk ke kartu karya untuk melihat gambar kedua. Enter membuka detail proyek dan Escape menutupnya. Di ponsel, navigasi tersedia lewat tombol menu. Suara latar aktif setelah tombol suara ditekan. Mode kurangi gerakan mengikuti pengaturan sistem.

Scroll halaman utama bergerak 70% dari jarak input roda mouse atau trackpad dan 90% dari jarak usapan satu jari. Untuk mengubah rasanya, atur `wheelMultiplier`, `touchMultiplier` dan `lerp` di `src/frames.js`. Detail proyek memakai scroll bawaan browser.

## Sumber

Arah visual dan teknik gerak mengacu pada [portofolio Wen Haoqi](https://www.wenhaoqi.com/) dan [tulisan pembuatnya di Codrops](https://tympanus.net/codrops/2026/08/15/inside-haoqi-design-letting-dom-and-webgl-share-a-retro-futurist-stage/).

Foto profil menggunakan [karya Tony Chen di Unsplash](https://unsplash.com/photos/mans-face-illuminated-in-dramatic-low-light-sMeGq2w2B5g). Foto berfungsi sebagai ilustrasi untuk identitas fiktif. Karya galeri merupakan desain contoh.

Teks lisensi Three.js, Lenis, TikTok Sans, Geist Mono, dan Departure Mono tersedia di folder `licenses/`.
