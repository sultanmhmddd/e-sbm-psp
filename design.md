# DESIGN.md: E-SBM (Konsep Editorial Buku Tarif Resmi)

Dokumen arah desain (*style direction*) alternatif untuk **E-SBM (Portal Standar Biaya Masukan)**, Direktorat Jenderal Prasarana dan Sarana Pertanian, Kementerian Pertanian Republik Indonesia.

Berbeda dari versi sebelumnya yang menggunakan header hijau gelap dan susunan kartu berbingkai, konsep ini mengusung pendekatan **Editorial Buku Tarif Digital**: tenang, lapang, berwibawa seperti dokumen resmi negara, serta menghilangkan tampilan kotak bertumpuk (*nested boxes*) yang sering membuat web terasa ramai atau generik.

---

## 1. Design Read & Dial Antislop

> Reading this as: *portal buku tarif dan regulasi perjalanan dinas untuk pegawai dan pejabat senior Kementerian Pertanian RI, dalam gaya editorial instansi modern berbasis kertas hangat dan garis tipis, dial ENERGY 1 / RHYTHM 2 / MOTION 1.*

- **Dial:** `ENERGY 1 / RHYTHM 2 / MOTION 1`
  - **ENERGY 1 (Calm):** Permukaan datar dan tenang tanpa gradien mencolok, tanpa bayangan besar, dan tanpa elemen dekoratif yang merebut perhatian dari angka tarif.
  - **RHYTHM 2 (Balanced):** Komposisi berbeda antar area (header tipis menyatu dengan kanvas, area pencarian lapang, indeks daftar isi bergaris horizontal, dan lembar tabel lebar) sehingga tidak monoton.
  - **MOTION 1 (Minimal & Fungsional):** Transisi halus hanya saat interaksi nyata (buka/tutup kategori, hover baris tabel, buka/tutup modal). Nonaktif otomatis pada `prefers-reduced-motion: reduce`.
- **Identitas Motif:** Garis pembatas horizontal tipis (*hairline rules*), tipografi serif berwibawa untuk judul, dan angka tabular rata kanan layaknya tabel buku anggaran negara.

---

## 2. Token Desain (`:root`)

```css
:root {
  /* Kanvas & Permukaan (Warm Official Paper) */
  --bg-canvas: #FAF8F4;
  --bg-surface: #FFFFFF;
  --bg-tint: #F1EEE7;

  /* Warna Inti Instansi (2 Core Colors) */
  --brand-primary: #1B4332;   /* Deep Botanical Green */
  --brand-secondary: #2D6A4F; /* Forest Leaf (hover/interaksi) */

  /* 1 Aksen Tunggal (Harvest Ochre / Tembaga Tua) */
  --accent: #9A4207;
  --accent-soft: #FBF1E8;

  /* Tinta & Garis */
  --ink-primary: #1C241E;
  --ink-muted: #4A574E;
  --rule: #DFDAD0;
  --rule-strong: #1B4332;

  /* Status Fungsional */
  --status-err-bg: #FDF2F2;
  --status-err-ink: #8B1E1E;
  --status-err-rule: #E2B4B4;
  --status-ok-bg: #EEF6F1;
  --status-ok-ink: #1B4332;
  --status-ok-rule: #A9CBB8;

  /* Tipografi */
  --font-serif: "Source Serif 4", "Georgia", "Times New Roman", serif;
  --font-sans: "IBM Plex Sans", "Segoe UI", system-ui, -apple-system, sans-serif;

  /* Radius Terukur (R-11) */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;

  /* Spacing Scale */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
}
```

### Verifikasi Kontras WCAG AA (R-25)

Seluruh rasio di bawah ini telah dihitung dengan skrip pemeriksa kontras (`contrast-check.py`):

| Pasangan Warna | Rasio | Status Teks Normal (4.5:1) |
|---|---|---|
| `#1C241E` di atas `#FAF8F4` | `14.99:1` | PASS |
| `#4A574E` di atas `#FAF8F4` | `7.16:1` | PASS |
| `#1B4332` di atas `#FAF8F4` | `10.44:1` | PASS |
| `#FFFFFF` di atas `#1B4332` | `11.08:1` | PASS |
| `#9A4207` di atas `#FAF8F4` | `6.27:1` | PASS |
| `#FFFFFF` di atas `#9A4207` | `6.65:1` | PASS |

---

## 3. Tipografi (R-06)

Pasangan huruf dipilih secara sengaja untuk memisahkan **otoritas regulasi** (judul/brand) dari **keterbacaan data operasional** (tabel/pencarian):

- **Judul & Nama Sistem (`--font-serif`):** `Source Serif 4` (fallback `Georgia`, `Times New Roman`).
  - *Alasan:* Memberi karakter resmi seperti publikasi peraturan negara/buku tarif cetak, sekaligus keluar dari pola default AI sans-serif generik.
- **Antarmuka, Kontrol & Tabel (`--font-sans`):** `IBM Plex Sans` (fallback `Segoe UI`, `system-ui`).
  - *Alasan:* Bentuk huruf terbuka (*open apertures*) sangat mudah dibaca pengguna berusia lanjut dan memiliki angka sejajar bawaan (`font-variant-numeric: tabular-nums lining-nums`).
- **Skala Ukuran:**
  - `h1`: `clamp(1.75rem, 2.8vw, 2.35rem)`, `line-height: 1.2`, weight `600`.
  - `h2` (Judul kategori): `1.15rem`, `line-height: 1.35`, weight `600`.
  - `body`: `16.5px`, `line-height: 1.6`, weight `400`.
  - `table`: `0.97rem`, padding sel `13px 16px`, kolom rupiah rata kanan dengan `tabular-nums`.

---

## 4. Arsitektur Tata Letak (R-05, C-3)

Menggunakan pendekatan **Open Editorial Sheet** (hampir tanpa kotak berbingkai di atas kotak lain):

1. **Header Tipis Menyatu dengan Kanvas (`.masthead`):**
   - Tidak menggunakan blok header gelap yang berat. Latar tetap `#FAF8F4` dengan garis bawah tegas `2px solid #1B4332`.
   - **Kiri:** Logo Kementerian Pertanian (`48x48px`) + wordmark serif **E-SBM** dan subjudul *Portal Standar Biaya Masukan, Ditjen PSP*.
   - **Kanan:** Pemilih dokumen KMK (`#docSelect`, terurut dari tahun terbaru), tautan teks bergaris bawah **Lihat PDF**, dan 1 tombol utama solid **Unggah KMK** (`#1B4332` teks putih).
2. **Band Pencarian Utama (Terbuka & Fokus):**
   - Satu fokus utama di layar pertama: judul serif singkat (*"Cari tarif perjalanan dinas dan rapat menurut daerah."*) diikuti kotak pencarian lebar (`min-height: 54px`, border tegas `2px solid #1B4332`, latar `#FFFFFF`).
   - Di bawah kotak pencarian: deretan tautan cepat daerah (bukan capsule/pill badge, cukup tombol teks rapi dengan garis bawah halus) dan satu baris status **Dokumen Aktif** yang tenang di sisi kanan.
3. **Daftar Indeks 8 Kategori Biaya (Ala Daftar Isi Buku):**
   - **Tidak menggunakan 8 kartu kotak terpisah dengan shadow.** Setiap kategori adalah satu baris horizontal lapang yang dipisahkan oleh garis tipis `1px solid #DFDAD0`:
     - Kolom kiri: Nomor indeks monospace/tabular (`01` hingga `08`) berwarna `--accent`.
     - Tengah: Judul kategori (serif/sans tebal) + keterangan halaman PDF.
     - Kanan: Jumlah data hasil pencarian (`14 data` atau `Tidak ada data`) + ikon chevron tegas.
   - Saat kategori dibuka, latar area tabel berubah menjadi `#FFFFFF` yang bersih dengan batas `1px solid #DFDAD0`, di atasnya terdapat satu baris rujukan sumber tipis (*Halaman tabel PDF* dan *Halaman ketentuan aturan pemakaian*).
4. **Sidebar Daftar Isi Opsional (Desktop >= 1100px):**
   - Hanya berupa daftar teks polos (`position: sticky; top: 24px`) tanpa border kotak, dengan penanda garis pendek di kiri item aktif untuk navigasi cepat.
   - Pada layar tablet dan HP, sidebar menyatu rapi menjadi navigasi lompat sederhana tanpa memenuhi layar.
5. **Footer Instansi Minimalis:**
   - Latar `#F1EEE7` dengan garis atas `2px solid #1B4332` (tidak gelap pekat, tetap selaras dengan nuansa kertas resmi).
   - Dua kolom seimbang:
     - **Kiri:** Logo kecil + **Kementerian Pertanian Republik Indonesia** / **Direktorat Jenderal Prasarana dan Sarana Pertanian** dan deskripsi singkat E-SBM.
     - **Kanan:** **Alamat Kantor Pusat** (Jl. Harsono RM. No. 3 Ragunan, Pasar Minggu, Jakarta Selatan 12550, DKI Jakarta).

---

## 5. Komponen & Aturan Anti-Slop

- **Tanpa Pill/Capsule Badge Dekoratif (R-09):** Semua tombol, input, select, dan label hitungan memakai radius tegas `4px` hingga `6px`. Tidak ada kapsul berborder dengan titik status menyala.
- **Tanpa Warna Gradien, Glow, atau Glassmorphism (R-01, R-10, R-13):** Seluruh permukaan bersifat solid (*matte*) seperti kertas cetak berkualitas tinggi.
- **Tanpa Shadow Berlebihan (R-12):** Hanya modal unggah KMK yang memakai bayangan elevasi karena melayang di atas halaman (`box-shadow: 0 18px 42px rgba(28, 36, 30, 0.18)`). Elemen halaman lain datar dan dipisahkan oleh garis (`--rule`) dan ruang kosong.
- **Satu Aksen Terkendali (Core Part 3):** Warna tembaga panen (`#9A4207`) hanya dipakai pada nomor indeks kategori, indikator fokus/sorotan aktif, dan penanda penting yang perlu langsung ditangkap mata.
- **Target Sentuh & Keyboard (R-03, R-32, R-39):**
  - Tinggi minimal seluruh tombol, baris kategori, input, dan select adalah `44px` (`54px` untuk kotak pencarian utama).
  - Fokus keyboard memakai `outline: 3px solid #9A4207; outline-offset: 2px`.
  - Semua elemen interaktif memakai `cursor: pointer`.
  - Modal unggah mendukung tombol `Escape` untuk menutup.

---

## 6. Perbedaan Ringkas vs `desain.md` Sebelumnya

| Aspek | `desain.md` (Versi Sebelumnya) | `design.md` (Konsep Editorial Ini) |
|---|---|---|
| Nuansa | Header & footer hijau tua pekat + aksen kuning cerah | Light-first kertas gading hangat (`#FAF8F4`) + hijau hutan (`#1B4332`) + aksen tembaga (`#9A4207`) |
| Tipografi | `Montserrat` + `Inter` | `Source Serif 4` (editorial) + `IBM Plex Sans` (UI & angka tabular) |
| Penyajian 8 Poin | 8 kartu kotak putih terpisah | Baris indeks bergaris horizontal ala daftar isi buku tarif resmi |
| Elevasi & Garis | Border kartu + panel toolbar penuh | Permukaan datar *hairline rules*, tanpa kotak bertumpuk |
| Dial | `ENERGY 1 / RHYTHM 2 / MOTION 2` | `ENERGY 1 / RHYTHM 2 / MOTION 1` |
