# DESIGN.md: E-SBM (Portal Standar Biaya Masukan)

Dokumen arah desain (*style direction*) final untuk **E-SBM (Portal Standar Biaya Masukan)**, Direktorat Jenderal Prasarana dan Sarana Pertanian, Kementerian Pertanian Republik Indonesia.

---

## 1. Arah & Karakter Desain

- **Identitas:** Portal resmi instansi pemerintah dengan warna identitas **Kementerian Pertanian RI** yang dipadukan tipografi editorial agar rapi, berwibawa, dan mudah dibaca oleh pegawai maupun pejabat senior.
- **Nama Sistem:** **E-SBM** (*Portal Standar Biaya Masukan*), ditampilkan di header sebelah logo Kementerian Pertanian serta pada judul tab browser (`E-SBM | Portal Standar Biaya Masukan`) dengan favicon `logo.png`.
- **Dial Antislop:** `ENERGY 1 / RHYTHM 2 / MOTION 2`
  - **ENERGY 1 (Calm):** Permukaan datar tanpa gradien atau glow dekoratif.
  - **RHYTHM 2 (Balanced):** Masthead tegas, area pencarian lapang, sidebar Daftar Isi berbingkai, dan 8 kartu kategori berbingkai jelas.
  - **MOTION 2 (Balanced):** Animasi masuk dan *scroll-reveal* ringan menggunakan GSAP + ScrollTrigger lokal serta tombol *Ke Atas* yang muncul halus saat digulir. Otomatis nonaktif pada `prefers-reduced-motion: reduce`.

---

## 2. Token Warna Resmi Kementerian Pertanian (`:root`)

```css
:root {
  /* Kanvas & Permukaan */
  --bg-canvas: #F5F8F3;
  --bg-surface: #FFFFFF;
  --bg-tint: #E9F1E5;

  /* Warna Inti Kementerian Pertanian */
  --brand-primary: #163014;   /* Hijau Tua Resmi (Header, Footer, Header Tabel) */
  --brand-secondary: #244A1F; /* Hijau Daun (Aksen Kartu Aktif, Nomor Indeks) */
  --brand-hover: #336629;

  /* Aksen Tunggal (Kuning Panen Kementan) */
  --accent: #E8C200;
  --accent-ink: #244A1F;
  --accent-soft: #FCF8DC;
  --accent-border: #D9B700;

  /* Tinta & Garis */
  --ink-primary: #172315;
  --ink-muted: #4B5C47;
  --rule: #D1DCCB;
  --rule-strong: #244A1F;

  /* Status Fungsional */
  --status-err-bg: #FDF2F2;
  --status-err-ink: #8B1E1E;
  --status-err-rule: #E2B4B4;
  --status-ok-bg: #EEF7EE;
  --status-ok-ink: #1B5E20;
  --status-ok-rule: #A7D4AB;

  /* Tipografi */
  --font-serif: "Source Serif 4", "Georgia", "Times New Roman", serif;
  --font-sans: "IBM Plex Sans", "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;

  /* Radius Terukur */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
}
```

---

## 3. Tipografi

- **Judul, Wordmark & Judul Kategori (`--font-serif`):** `Source Serif 4` (fallback `Georgia`, `Times New Roman`). Memberi wibawa seperti buku tarif resmi negara.
- **Antarmuka, Kontrol & Tabel (`--font-sans`):** `IBM Plex Sans` (fallback `Inter`, `Segoe UI`, `system-ui`).
- **Ukuran Dasar:** `16.5px` (`line-height: 1.6`) untuk keterbacaan nyaman bagi pengguna senior.
- **Angka Rupiah:** `font-variant-numeric: tabular-nums lining-nums`, rata kanan agar sejajar vertikal.

---

## 4. Tata Letak & Struktur Halaman

1. **Masthead Resmi (`.masthead`):**
   - Latar `#163014`, garis bawah `4px solid #E8C200`.
   - Kiri: Logo Kementerian Pertanian (`52x52px`), nama sistem **E-SBM**, dan subjudul **Portal Standar Biaya Masukan**.
   - Kanan: Pemilih dokumen KMK (`min-width: 280px` agar tidak terpotong, terurut dari tahun terbaru), tombol **Lihat PDF**, dan tombol **Unggah KMK**.
2. **Hero Pencarian (`.search-hero`):**
   - Judul singkat dan kotak **Dokumen Aktif** berbingkai tegas (`#E9F1E5`, border `#244A1F`) di sisi kanan.
   - Kolom pencarian lebar (`min-height: 56px`, border `2px solid #163014`) dan pilihan cepat daerah bergaya teks bergaris bawah halus.
3. **Workspace Dua Kolom (`.workspace`):**
   - **Sidebar Kiri (`.side`, lebar `304px`):** Berbingkai putih tegas (`1.5px solid #C6D5BE`), sticky, dapat di-scroll terpisah, berisi judul **Daftar Isi**, kontrol satu baris *Buka semua / Tutup semua*, dan 8 tautan kategori (`.ni .no` `32x32px` dan `.ct` `min-width: 38px`).
   - **Area Utama (`main.content`):** 8 kartu kategori berbingkai tegas (`1.5px solid #C6D5BE`, nomor `01` sampai `08` berubah menjadi kuning `#E8C200` saat kartu terbuka).
4. **Tombol Kembali ke Atas (`#backToTop`):**
   - Muncul di pojok kanan bawah saat halaman digulir melewati `360px`, membantu pengguna saat membuka banyak tabel panjang. Disembunyikan saat mencetak.
5. **Footer Instansi (`footer`):**
   - Latar `#163014` dengan garis atas `4px solid #E8C200`, terdiri dari 2 kolom: identitas Kementerian Pertanian RI / E-SBM di kiri dan alamat kantor pusat Direktorat Jenderal Prasarana dan Sarana Pertanian (Jl. Harsono RM. No. 3 Ragunan, Pasar Minggu, Jakarta Selatan 12550, DKI Jakarta) di kanan.
6. **Mode Cetak A4 (`@media print`):**
   - Menyembunyikan elemen navigasi, modal, dan tombol *Ke Atas*; menampilkan kop surat resmi Kementerian Pertanian beserta tanggal cetak otomatis.

---

## 5. Aksesibilitas & Kualitas

- **Target Sentuh:** Tinggi minimal `44px` untuk tombol, select, navigasi, dan kontrol modal (`56px` untuk input pencarian utama).
- **Fokus Keyboard:** `outline: 3px solid #E8C200; outline-offset: 2px`. Modal mengembalikan fokus ke tombol pemicu saat ditutup (`Escape`, tombol tutup, atau klik luar).
- **Kontras:** Seluruh pasangan teks dan latar memenuhi standar WCAG AA (`>= 4.5:1` teks normal).
- **Radius & Kebersihan UI:** Tidak memakai pill/capsule badge dekoratif (R-09), gradien, atau glow berlebih.
