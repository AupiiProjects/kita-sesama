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
js/api.js             pemanggil Supabase (PostgREST, GoTrue, Storage)
js/i18n.js            teks Indonesia/Inggris
supabase/schema.sql   tabel, Row Level Security, dan bucket Storage
vercel.json           alamat bersih tanpa .html (cleanUrls)
functions/            backend lama Qoder Sites, sudah tidak dipakai
```

## Jalankan lokal

Semua tautan ditulis tanpa `.html` (`program`, `laporan`, `admin`). Hanya Vercel yang
mengerti alamat itu; server file biasa tidak bisa. Jadi uji tampilan lewat
`https://www.kita-sesama.com`, bukan dengan membuka berkas di laptop.

Kalau terpaksa menelusuri berkas langsung (`index.html` dua klik), halaman pertama
terbuka tapi tautan menunya kosong, dan `python -m http.server` menjawab 404 untuk
`/program`. Tulis alamat lengkapnya manual: `http://127.0.0.1:8123/program.html`.

## Alamat tanpa .html

`vercel.json` berisi `cleanUrls: true` dan `trailingSlash: false`:

- `https://www.kita-sesama.com/` = beranda, `/program` = daftar program,
  `/program?slug=nama-program` = cerita satu program, `/admin` = dashboard.
- Alamat lama yang masih berakhiran `.html` tidak mati: Vercel mengirim
  pengalihan 301 ke alamat bersih, jadi tautan yang sudah terlanjur dikirim lewat
  WhatsApp tetap sampai.
- `canonical`, `og:url`, `sitemap.xml`, dan `robots.txt` sudah memakai alamat bersih,
  jadi Google hanya melihat satu bentuk.
- Tautan di dalam kode ditulis relatif (`program`, `./` untuk beranda). Kalau
  someday menaruh situs ini di subfolder, bentuk relatif itu tetap benar;
  `sync-dist.sh` untuk mirror Qoder Sites tidak dapat `cleanUrls`, jadi alamat
  bersih hanya berlaku di Vercel.

## Deploy ke Vercel

1. Push folder ini ke repo GitHub (`AupiiProjects/kita-sesama`).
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

## Data

Semua halaman membaca dan menulis langsung ke Supabase yang alamatnya tertulis di
`js/site-config.js` (`supabaseUrl` dan `supabaseAnonKey`). Tidak ada lagi data contoh:
kalau database kosong, beranda memang menampilkan "belum ada program".

- Pengunjung hanya melihat `campaigns` berstatus `published`, `donations` berstatus
  `verified`, `disbursements` berstatus `distributed`, serta mitra dan kutipan dengan
  `is_active = true`. Aturan ini dijaga Row Level Security di `supabase/schema.sql`,
  bukan oleh kode JavaScript, jadi kunci publishable memang aman dipublikasikan.
- Kalau Supabase tidak terjawab, halaman menampilkan keadaan kosong atau error
  `backend_unavailable`. Angka tidak pernah diganti contoh.
- Donasi nyata tetap lewat GoPay + konfirmasi WhatsApp (nomor ada di `js/donate.js`,
  `index.html`, `js/shell.js`, dan `admin.html`).
- Dashboard `admin.html` login lewat Supabase Auth; pengelola terdaftar di tabel
  `public.admins`.
- Kolom **Slug URL** di dashboard wajib diisi manual (minimal 3 karakter). Slug tidak
  pernah diturunkan dari judul program, jadi alamat halaman persis seperti isian itu.
  Kalau slug sudah dipakai program lain, otomatis diberi akhiran `-2`, `-3`.
- Kotak **Pesan atau doa** di formulir donasi ikut masuk ke pesan WhatsApp saat tombol
  konfirmasi ditekan; donasi tetap diverifikasi dan dicatat manual oleh admin.

Siapkan dari nol: jalankan seluruh `supabase/schema.sql` di Supabase → **SQL Editor**,
buat akun di **Authentication → Users**, lalu masukkan `id` user itu ke
`public.admins` lewat SQL. Mencocokkan lewat email bisa gagal diam-diam kalau user
belum dibuat, jadi pakai UUID-nya.

## Catatan penting sebelum rilis publik

- Nomor GoPay dan WhatsApp masih nomor pribadi pengelola.
- Isi mitra dan testimoni lewat dashboard → **Kutipan & Mitra** dengan data asli.
- `CSP` dipasang lewat `<meta>` di tiap halaman. Kalau menambah layanan eksternal (analytics, payment), tambahkan domainnya ke `script-src`, `connect-src`, dan `frame-src`.
