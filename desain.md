# Desain Sistem: E-SBM (Portal Standar Biaya Masukan)

Dokumen ini merupakan panduan arah desain (*style direction*) resmi untuk aplikasi web **E-SBM (Portal Standar Biaya Masukan)** Direktorat Jenderal Prasarana dan Sarana Pertanian, Kementerian Pertanian Republik Indonesia.

## 1. Arah & Karakter Desain

- **Nama Sistem:** **E-SBM** (*Portal Standar Biaya Masukan*), ditampilkan pada header di sebelah logo Kementerian Pertanian serta pada judul tab browser (`E-SBM | Portal Standar Biaya Masukan`) dengan favicon `logo.png`.
- **Identitas:** Portal layanan internal instansi pemerintah yang tegas, resmi, tenang, dan terstruktur.
- **Target Pengguna:** Pegawai dan pejabat Kementerian Pertanian, termasuk pengguna senior yang membutuhkan keterbacaan tinggi, target klik/sentuh yang lega, dan alur kerja yang langsung dipahami.
- **Dial Antislop:** `Dial: ENERGY 1 / RHYTHM 2 / MOTION 2`
  - **ENERGY 1 (Calm):** Tampilan tenang dan berwibawa tanpa dekorasi berlebihan.
  - **RHYTHM 2 (Balanced):** Tata letak konsisten dengan variasi yang jelas antara panel kontrol kiri (sticky), panel pengantar/status, daftar kartu akordeon, dan footer instansi.
  - **MOTION 2 (Balanced):** Transisi halus dan *scroll-reveal* ringan menggunakan GSAP + ScrollTrigger, serta otomatis nonaktif pada `prefers-reduced-motion: reduce`.

## 2. Palet Warna (R-29: 2 Warna Inti + 1 Aksen + Netral)

Palet diambil langsung dari identitas visual resmi Kementerian Pertanian Republik Indonesia dan telah teruji memenuhi standar kontras WCAG AA (rasio >= 4.5:1 untuk teks normal, >= 3:1 untuk teks besar).

| Token CSS | Kode Hex | Peran | Alasan Penggunaan (R-31) |
|---|---|---|---|
| `--d1` | `#163014` | Hijau Tua (Core 1) | Latar top bar dan footer untuk membingkai identitas resmi instansi dengan kontras tinggi. |
| `--d2` | `#244a1f` | Hijau Daun (Core 2) | Latar banner header, header tabel, dan tombol aksi utama agar selaras dengan warna Kementan. |
| `--d3` | `#336629` | Hijau Hover | Variasi interaksi hover pada tombol hijau agar pengguna mendapat umpan balik visual yang jelas. |
| `--y` | `#e8c200` | Kuning Panen (Aksen Tunggal) | Digunakan selektif pada garis pemisah header/footer, tombol **Tambah / Ganti KMK**, nomor poin aktif, dan indikator fokus keyboard (`outline: 3px solid`). |
| `--bg` | `#f4f7f2` | Latar Halaman (Netral) | Hijau-putih sangat lembut untuk mengurangi silau mata saat membaca tabel angka dalam waktu lama. |
| `--surface` | `#ffffff` | Permukaan Kartu (Netral) | Memisahkan panel pencarian dan kartu tarif dari latar halaman secara bersih. |
| `--ink` | `#172315` | Teks Utama | Kontras `16.31:1` di atas putih, sangat nyaman dibaca pengguna senior. |
| `--mut` | `#4b5c47` | Teks Sekunder | Kontras `7.19:1` di atas putih, tetap tajam untuk label dan catatan tanpa terasa pudar. |
| `--line` | `#d4dfd0` | Garis Batas | Pemisah antar baris tabel dan kartu yang lembut namun tetap terlihat jelas. |
| `--pale` | `#e8f0e4` | Latar Sorotan Lembut | Menandai header kartu yang sedang terbuka, baris tabel saat di-hover, dan kotak fakta dokumen. |

### Warna Status Fungsional

- **Error / Penolakan PDF:** Latar `#fdf2f2`, garis `#e5a9a9`, teks `#8b1e1e`.
- **Sukses / KMK Valid:** Latar `#eef7ee`, garis `#a7d4ab`, teks `#1b5e20`.

## 3. Tipografi

Menggunakan font lokal yang tertanam di `fonts.css` agar tetap konsisten tanpa koneksi internet:

- **Font Judul & Kontrol (`--fh`):** `"Montserrat", "Segoe UI", system-ui, sans-serif`
  - Dipakai untuk `h1`, `h2`, `h3`, `h4`, nama instansi, label bagian (`.lb`), tombol utama, dan nomor poin. Memberi kesan formal, tegas, dan modern.
- **Font Isi & Tabel (`--fb`):** `"Inter", "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif`
  - Ukuran dasar `16.5px` dengan `line-height: 1.6` agar nyaman dibaca pengguna berusia lanjut.
  - Seluruh angka tarif pada tabel menggunakan `font-variant-numeric: tabular-nums` agar kolom ribuan/jutaan rupiah sejajar vertikal.

## 4. Tata Letak & Struktur Halaman

1. **Header Tunggal (`.site-header`):**
   - Satu bilah header hijau tua Kementan (`#163014`) dengan garis aksen kuning (`3px`).
   - Sisi kiri menampilkan logo Kementerian Pertanian (`54x54`), nama sistem **E-SBM**, dan keterangan **Portal Standar Biaya Masukan • Ditjen PSP**.
   - Sisi kanan menyatukan pemilih dokumen KMK (`#docSelect`, terurut dari tahun terbaru), tombol **Lihat PDF**, dan tombol utama **Unggah KMK** agar tidak menumpuk di sidebar.
2. **Bilah Pencarian Daerah (`.search-toolbar`):**
   - Membentang di bawah header dengan latar putih bersih, memuat kotak pencarian daerah (`#q`), tombol pilihan cepat daerah, dan informasi **Dokumen Aktif** di sisi kanan.
3. **Workspace Dua Kolom Bersih (`.workspace`):**
   - **Sidebar Kiri (`.side`, lebar `290px` di desktop):** Satu panel navigasi bersih yang sticky dan dapat di-scroll terpisah (`max-height: calc(100vh - 32px); overflow-y: auto`) untuk daftar 8 kategori biaya beserta tombol *Buka semua / Tutup semua*.
   - **Area Utama (`main.content`):**
     - Saat belum mencari: satu baris keterangan ringkas (`.intro-bar`) beserta 8 kartu akordeon kategori biaya.
     - Saat mencari: bar status hasil pencarian (`.st`) dengan tombol **Unduh Excel** dan **Cetak**, diikuti 8 kartu akordeon hasil filter.
4. **Footer Instansi (`footer`):**
   - Dua kolom seimbang: identitas Kementerian Pertanian RI / SIBIYA di kiri dan alamat resmi **Direktorat Jenderal Prasarana dan Sarana Pertanian** (Kantor Pusat Kementerian Pertanian, Jl. Harsono RM. No. 3 Ragunan, Pasar Minggu, Jakarta Selatan 12550, DKI Jakarta) di kanan.
5. **Mode Cetak A4 (`@media print`):**
   - Menyembunyikan header aplikasi, bilah pencarian, sidebar, dan modal; menampilkan kop surat resmi (`.kop`) dengan logo Kementerian Pertanian dan tanggal cetak otomatis.

## 5. Komponen, Radius, & Aksesibilitas

- **Radius Konsisten (R-11):**
  - `10px` untuk kartu utama dan panel (`.sc`, `.c`, `.intro-panel`, `.st`).
  - `8px` untuk tombol, input, select, dan kotak nomor poin.
  - `6px` untuk chip kecil dan angka hitungan navigasi (`.ct`).
  - Tidak menggunakan bentuk pill (`99px`) secara seragam.
- **Target Sentuh & Fokus (R-03, R-32, R-39):**
  - Tombol aksi, input pencarian, dropdown, dan tautan navigasi memiliki tinggi minimal `44px` hingga `48px`.
  - Seluruh elemen interaktif memiliki `cursor: pointer` dan indikator fokus `:focus-visible` berwarna kuning aksen (`3px solid #e8c200`).
  - Modal unggah KMK dapat ditutup lewat tombol tutup, klik area luar, maupun tombol `Escape`.

## 6. Gerak & Animasi Scroll (GSAP + ScrollTrigger)

- Menggunakan `lib/gsap.min.js` dan `lib/ScrollTrigger.min.js` secara lokal.
- **Tujuan UX (R-19):** Memberi orientasi visual saat halaman pertama kali dibuka (`.band-copy`, `.doc-status-box`, `.side .sc`) dan memunculkan kartu poin secara bertahap saat digulir (`ScrollTrigger.batch`).
- Tidak ada animasi berulang (*infinite loop*), pantulan berlebihan, atau efek mengambang.
- Seluruh animasi GSAP dan transisi CSS otomatis dinonaktifkan apabila `prefers-reduced-motion: reduce` aktif.
