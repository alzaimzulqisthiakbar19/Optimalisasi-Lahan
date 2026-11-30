# FieldOps — Field Survey Management System

Website monitoring pekerjaan surveyor dengan frontend GitHub Pages, backend Google Apps Script, dan database Google Sheets.

## Fitur
- Form laporan surveyor yang responsif untuk HP/laptop.
- Rekap data pada dashboard admin.
- KPI: total laporan, selesai, berjalan, dan terkendala.
- Grafik tren laporan 7 hari dan komposisi status.
- Insight otomatis: laporan terkendala, capaian di bawah 50%, dan rata-rata capaian.
- Filter laporan dan ekspor CSV.
- Mode demo lokal saat URL Apps Script belum dipasang.

## Struktur file
- `index.html` — antarmuka website.
- `config.js` — URL backend Apps Script.
- `Code.gs` — backend Google Apps Script.
- `README.md` — panduan instalasi.

## A. Menyiapkan database Google Sheets
1. Buat Google Spreadsheet baru, misalnya `Database FieldOps`.
2. Buka **Extensions > Apps Script**.
3. Ganti isi `Code.gs` dengan kode dari folder ini.
4. Simpan, pilih fungsi `setup`, lalu klik **Run**. Berikan izin yang diminta.
5. Kembali ke Spreadsheet. Sheet `Laporan` akan dibuat otomatis.

## B. Deploy Google Apps Script
1. Di Apps Script klik **Deploy > New deployment**.
2. Pilih tipe **Web app**.
3. `Execute as`: **Me**.
4. `Who has access`: pilih sesuai kebijakan organisasi. Untuk pengujian lintas akun, biasanya `Anyone`; ini membuat endpoint dapat diakses publik.
5. Klik **Deploy**, selesaikan otorisasi, lalu salin URL yang berakhiran `/exec`.
6. Tempel URL itu pada `API_URL` di `config.js`.

Jika mengubah kode Apps Script setelah deployment, buka **Deploy > Manage deployments > Edit**, pilih versi baru, lalu deploy kembali.

## C. Hosting frontend di GitHub Pages
1. Buat repository GitHub baru, misalnya `fieldops-survey`.
2. Upload `index.html` dan `config.js` ke root repository.
3. Edit `config.js`, isi URL Apps Script:
   ```js
   window.CONFIG = {
     API_URL: "https://script.google.com/macros/s/ID_DEPLOYMENT/exec",
     API_TOKEN: ""
   };
   ```
4. Buka **Settings > Pages**.
5. Pada Build and deployment pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu Save.
6. Buka URL GitHub Pages yang diberikan GitHub.

Alternatif cepat: buka website, klik avatar `AD` di kanan atas, lalu masukkan URL Apps Script. URL disimpan di browser tersebut.

## D. Alur penggunaan
- Surveyor membuka halaman **Input Laporan**, mengisi data, lalu menekan **Kirim Laporan**.
- Backend memvalidasi dan menambahkan baris baru ke Google Sheets.
- Admin membuka **Dashboard** untuk melihat ringkasan dan **Data Laporan** untuk menelusuri data.
- Tombol **Export CSV** mengunduh rekap yang sedang tersedia di halaman.

## Rumus analisis
- Persentase capaian = (Realisasi / Target) × 100%.
- Persentase penyelesaian = (Jumlah laporan berstatus Selesai / Total laporan) × 100%.
- Laporan prioritas: status `Terkendala`.
- Peringatan produktivitas: capaian di bawah 50% (tidak termasuk status Menunggu).

Catatan: capaian di atas 100% tidak dibatasi karena dapat menunjukkan realisasi melampaui target.

## Penting: keamanan dan pengembangan produksi
Versi ini adalah starter/prototipe operasional. Endpoint JSONP memakai GET agar frontend GitHub Pages dapat menerima respons Apps Script lintas domain. Karena itu, URL backend yang publik dapat dipanggil siapa pun yang mengetahuinya. `API_TOKEN` pada frontend bukan rahasia dan tidak boleh dianggap autentikasi yang aman.

Sebelum dipakai untuk data operasional sensitif:
- Tambahkan autentikasi Google yang benar dan validasi peran admin/surveyor di sisi server.
- Jangan mengandalkan pilihan menu atau PIN yang hanya diperiksa di browser.
- Pertimbangkan backend perantara yang mendukung CORS dan autentikasi, atau host UI melalui Apps Script HTML Service dengan `google.script.run`.
- Batasi akses Spreadsheet hanya untuk personel berwenang.
- Tambahkan audit log, validasi duplikasi, unggah foto lapangan ke Google Drive, serta mekanisme persetujuan laporan.
- Pertimbangkan pemisahan tabel proyek, personel, target harian, dan laporan agar analisis produktivitas per tim/proyek lebih akurat.

## Batasan versi awal
- Contoh data demo ditampilkan saat belum ada data server.
- Foto/lampiran, GPS otomatis, akun pengguna, approval workflow, dan notifikasi belum diaktifkan.
- Dashboard menghitung produktivitas per laporan, bukan produktivitas per jam-orang; untuk itu diperlukan standar target dan durasi yang konsisten.
