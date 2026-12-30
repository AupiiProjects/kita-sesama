# DariKitaUntukSesama

Situs galang dana (HTML + CSS + JavaScript biasa, tanpa build step). Tampilan dibuat mobile-first: di layar HP penuh satu kolom, di layar laptop tampil di dalam bingkai HP di tengah.

## Struktur

```
index.html            beranda (sorotan, dampak, program, testimoni, mitra)
program.html          cerita program + donatur + penyaluran
laporan.html          rekap transparansi semua program
about.html            profil yayasan
faq.html              cara donasi & pertanyaan umum
kebijakan-privasi.html
syarat-ketentuan.html
admin.html            dashboard pengelola (versi desktop)
css/style.css         desain utama
css/app.css           lapisan mobile (bingkai HP, tab bawah, bottom sheet)
css/admin.css         dashboard
js/shell.js           bilah atas, tab bawah, menu ke bawah, pencarian, akun
js/account.js         login Google untuk donatur (riwayat di perangkat)
js/donate.js          formulir donasi + instruksi GoPay + konfirmasi WhatsApp
js/demo-data.js       data contoh (dipakai kalau backend tidak ada)
js/api.js             pemanggil API + mode demo
js/i18n.js            teks Indonesia/Inggris
functions/            backend (dipakai saat di-host di Qoder Sites)
```

## Jalankan lokal

Buka `index.html` di browser, atau serve folder ini:

```bash
python -m http.server 8123
# lalu buka http://127.0.0.1:8123
```

## Deploy ke Vercel

1. Push folder ini ke repo GitHub (`Myyuspiani14/kita-sesama`).
2. Di [vercel.com/new](https://vercel.com/new) pilih repo tersebut, **Import**.
3. *Framework Preset*: **Other**, *Build Command*: kosong, *Output Directory*: kosong.
4. Deploy. Situs statis langsung jalan.

### Domain sendiri

1. Vercel → project → **Settings → Domains → Add** (misal `darikitauntuksesama.org`).
2. Ikuti instruksi DNS: biasanya `A` record ke `76.76.21.21` dan `CNAME` untuk `www` ke `cname.vercel-dns.com`.
3. Setelah domain aktif, ganti nilai `siteUrl` di `js/site-config.js` dan alamat `canonical`, `og:url`, `og:image`, `twitter:image`, `JSON-LD`, isi `sitemap.xml`, `robots.txt`, `security.txt`, serta kalimat "Situs resmi hanya dari ..." di `js/i18n.js` dan `syarat-ketentuan.html`.

## Login Google (akun donatur)

1. Buka [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials) → **Create Credentials → OAuth client ID → Web application**.
2. Tambahkan domain ke **Authorized JavaScript origins** (mis. `https://darikitauntuksesama.org`, `https://namaproject.vercel.app`, dan `http://localhost:8123` untuk uji lokal).
3. Salin **Client ID**, tempel ke `googleClientId` di `js/site-config.js`.
4. Tombol Google muncul di sheet **Akun donatur** (ikon orang di bilah atas) dan bisa muncul otomatis (One Tap). Nama & email hanya disimpan di perangkat donatur; login ini **tidak** mengubah akses dashboard.

Kalau `googleClientId` dibiarkan kosong, tombol tidak muncul tapi sisa situs tetap jalan, dan donatur bisa lanjut dengan nama manual.

## Data: demo vs backend

`js/api.js` mengecek `/api/health` sekali. Kalau backend tidak ada (Vercel hanya melayani file statis), semua halaman memakai `js/demo-data.js` dan muncul catatan **Mode demo**. Artinya:

- Program, donasi, dan laporan yang tampil adalah **contoh**, uang sungguhan tidak tercatat.
- Donasi nyata tetap lewat GoPay + konfirmasi WhatsApp (nomor ada di `js/donate.js`, `index.html`, `js/shell.js`, dan `admin`).
- Dashboard `admin.html` (tambah program, verifikasi donasi, catat penyaluran) butuh backend; backend ini berjalan di Qoder Sites (`functions/`). Untuk hosting mandiri, backend perlu dipindahkan ke penyedia database/API sendiri.

Untuk memperbarui data demo: edit `js/demo-data.js`.

## Catatan penting sebelum rilis publik

- Nomor GoPay dan WhatsApp masih nomor pribadi pengelola; angka-angka di beranda/laporan adalah angka contoh selama mode demo aktif.
- Ganti nama mitra dan testimoni di `js/demo-data.js` dengan data asli sebelum dipublikasikan luas.
- `CSP` dipasang lewat `<meta>` di tiap halaman. Kalau menambah layanan eksternal (analytics, payment), tambahkan domainnya ke `script-src`, `connect-src`, dan `frame-src`.
