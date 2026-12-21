# E-SBM | Portal Standar Biaya Masukan (Catatan Pengelola)

Aplikasi web statis untuk mencari 8 jenis tarif Standar Biaya Masukan (SBM) dari dokumen resmi Keputusan Menteri Keuangan (KMK) berdasarkan nama provinsi, kabupaten, atau kota. Berjalan langsung di browser tanpa server, database, atau koneksi internet.
Panduan untuk pegawai tersedia di `PANDUAN_PENGGUNA.md`, sedangkan panduan visual dan desain sistem ada di `desain.md`.

## Isi Folder

| Berkas / Folder | Fungsi | Ikut Di-upload ke Hosting? |
|---|---|---|
| `index.html` | Kerangka utama halaman E-SBM, header, toolbar pencarian, modal unggah, dan kop cetak | Ya |
| `style.css` | Tampilan resmi tema Kementerian Pertanian (ramah pengguna senior & cetak A4) | Ya |
| `fonts.css` | Font lokal Inter dan Montserrat yang tertanam. Jangan diedit | Ya |
| `app.js` | Logika pencarian, manajemen dokumen KMK (IndexedDB), ekspor Excel, dan animasi scroll | Ya |
| `kmk-parser.js` | Validator & ekstraktor PDF KMK langsung di browser (otomatis menolak PDF selain KMK) | Ya |
| `data.js` | Data bawaan 8 poin hasil ekstraksi `KMK_296.pdf`. Jangan diedit manual | Ya |
| `KMK_296.pdf` | PDF sumber bawaan, dibuka lewat tombol **Lihat PDF** | Ya |
| `logo.png` | Logo Kementerian Pertanian untuk header, favicon tab browser, dan kop cetak | Ya |
| `api.php` | Penyimpanan bersama KMK di server PHP agar semua pegawai melihat dokumen yang sama | Ya (jika pakai PHP) |
| `lib/` | Library lokal (`pdf.min.js`, `pdf.worker.min.js`, `gsap.min.js`, `ScrollTrigger.min.js`) | Ya |
| `skrip/` | Skrip Python (`ekstrak_data.py`, `cek_data.py`) untuk membuat & mengecek `data.js` | Tidak |
| `desain.md`, `README.md`, `PANDUAN_PENGGUNA.md`, `AGENTS.md`, `.agents/` | Dokumentasi dan konfigurasi pengembangan | Tidak |

## Menjalankan di Komputer

- Disarankan menjalankan lewat server lokal (misalnya ekstensi **Live Server / Go Live** di VS Code, atau `python -m http.server`) agar seluruh fitur seperti web worker PDF.js berjalan optimal.
- Untuk penggunaan standar tanpa server lokal, `index.html` juga tetap dapat dibuka langsung di browser.

## Memasang ke Hosting

Salin berkas yang bertanda **Ya** pada tabel di atas ke folder `public_html` (cPanel) atau layanan hosting statis (Netlify, Cloudflare Pages, GitHub Pages, atau server internal kantor). Tidak memerlukan PHP, Node.js, maupun database.

## Cara Memperbarui Data KMK

Ada dua cara memperbarui data KMK:

1. **Langsung dari Web (Fitur Unggah KMK):**
   - Klik tombol **Unggah KMK** pada header kanan atas.
   - Pilih atau seret file PDF KMK SBM terbaru. Sistem otomatis memvalidasi keaslian dokumen (menolak file non-PDF atau PDF selain KMK Standar Biaya Masukan), mengekstrak 8 poin tarif, dan mengurutkan dokumen terbaru di paling atas berdasarkan tahun.
   - Catatan: Jika di-hosting dengan `api.php`, dokumen otomatis tersimpan di folder `uploads/` server dan langsung terlihat oleh seluruh pegawai. Jika tanpa PHP, dokumen tersimpan di **IndexedDB** browser masing-masing.
2. **Pembaruan Bawaan di Server (Memperbarui `data.js`):**
   - Ganti PDF sumber dan jalankan `python skrip/ekstrak_data.py <nama_file.pdf>` (membutuhkan `pdftotext` dari Poppler), lalu cek silang dengan `python skrip/cek_data.py <nama_file.pdf>`.
   - Perbarui konstanta `DEFAULT_DOC` di bagian atas `app.js` bila nama file PDF bawaan atau nomor halamannya berubah.

## Yang Sering Disesuaikan

- **Dokumen bawaan (`DEFAULT_DOC`) & halaman ketentuan (`ket`):** di `app.js`.
- **Singkatan daerah (`ALIAS`):** di `app.js` (contoh: `jogja`, `babel`, `ntt`, `jabar`, `jatim`).
- **Palet warna:** variabel CSS di bagian `:root` pada `style.css`.
- **Alamat instansi di footer:** bagian `<footer>` pada `index.html`.
