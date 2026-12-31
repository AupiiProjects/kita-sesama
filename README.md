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
js/donate.js          formulir donasi + instruksi GoPay + konfirmasi WhatsApp + Snap Midtrans
js/api.js             pemanggil Supabase (PostgREST, GoTrue, Storage)
js/i18n.js            teks Indonesia/Inggris
api/midtrans/charge.js  fungsi server: membuat token bayar Snap (pakai Server Key)
api/midtrans/webhook.js fungsi server: menerima kabar "sudah lunas" dari Midtrans
api/midtrans/status.js  fungsi server: menanyakan status satu pembayaran ke halaman donasi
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

## Payment gateway Midtrans

Tombol **Bayar sekarang (QRIS / e-wallet / VA / kartu)** muncul di langkah terakhir
formulir donasi. Nominal minimal Rp 10.000 (batas kanal Midtrans); di bawah itu situs
otomatis memakai jalur GoPay + WhatsApp seperti sebelumnya.

**Dua kunci, dua tempat berbeda. Ini bagian yang paling penting:**

| Kunci | Awalan | Ditulis di mana | Kenapa |
| --- | --- | --- | --- |
| Client Key | `SB-Mid-client-` / `Mid-client-` | `js/site-config.js` → `midtransClientKey` | Memang dibuat untuk browser, hanya identitas tampilan |
| Server Key | `SB-Mid-server-` / `Mid-server-` | **Hanya** Vercel → Settings → Environment Variables → `MIDTRANS_SERVER_KEY` | Bisa membuat tagihan dan menarik dana; kalau bocor, orang lain bisa meniru tanda tangan notifikasi |
| Service role key Supabase | `eyJ…` | **Hanya** Vercel → Environment Variables → `SUPABASE_SERVICE_ROLE_KEY` | Menembus RLS, jadi hanya boleh dipegang fungsi server |

Server Key dan service role key **tidak pernah** dibaca front-end, tidak pernah masuk
respons, dan tidak pernah di-commit. Fungsi server mengambilnya dari
`process.env` saat dijalankan Vercel.

### Menyiapkan dari nol

1. Supabase → project `kyeacmmerfuucetsqstz` → **SQL Editor** → jalankan seluruh isi
   `supabase/schema.sql` sekali lagi (aman, semuanya `if not exists`). Ini membuat tabel
   `public.payments` dan kolom `donations.order_id`.
2. Vercel → project `kita-sesama` → **Settings → Environment Variables** → tambahkan tiga
   baris ini (Environment: Production + Preview, nilai diketuk langsung di layar itu,
   jangan lewat WhatsApp/Google Docs/chat):
   - `MIDTRANS_SERVER_KEY` = Server Key dari Midtrans Dashboard → Settings → Access Keys
   - `SUPABASE_URL` = `https://kyeacmmerfuucetsqstz.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = Service role key (Settings → API → `secret` `eyJ…`)
   Lalu **Redeploy** (Deployments → titik tiga pada deploy terakhir → Redeploy) supaya
   variabelnya terpakai.
3. Midtrans Dashboard → **Settings → Webhook/Integration URL** (sandbox dan produksi
   dipisah): isi Notification URL dengan `https://www.kita-sesama.com/api/midtrans/webhook`
   dan simpan. Midtrans akan menguji URL itu; kalau balasannya 200 berarti tersambung.
4. Midtrans Dashboard → aktifkan kanal yang diizinkan untuk yayasan (QRIS, VA, e-wallet,
   kartu). Situs tidak memaksa daftar kanal; yang muncul ya yang diaktifkan Midtrans.
5. Ganti Client Key sandbox (`SB-Mid-client-...`) dengan Client Key produksi
   (`Mid-client-...`) di `js/site-config.js` setelah akun Midtrans produksi disetujui, lalu
   push. Environment (sandbox/produksi) ikut awalan key, tidak ada saklar terpisah yang
   bisa tertukar.

### Alur uang dan konfirmasi admin

1. Donatur menekan **Bayar sekarang** → browser memanggil `/api/midtrans/charge`.
2. Fungsi server membuat nomor order `DKS-YYYYMMDDHHMMSS-XXXXXX`, mencatatnya sebagai
   intent di tabel `payments`, lalu meminta token Snap ke Midtrans memakai Server Key.
   Yang balik ke browser cuma token + nomor order.
3. Donatur membayar di popup Snap. Midtrans mengirim notifikasi ke
   `/api/midtrans/webhook`; fungsi itu **menguji tanda tangan** MD5
   (`order_id + status_code + gross_amount + Server Key`) dengan perbandingan
   waktu-tetap, dan mencocokkan nominal dengan intent. Notifikasi palsu atau nominal berbeda
   ditolak/ditandai, tidak jadi apa-apa.
4. Webhook hanya meng-update tabel `payments`. Ia **tidak pernah** menulis ke `donations`,
   jadi tidak ada satu pun pembayaran yang langsung tampil publik.
5. Admin membuka dashboard → **Donasi** → kartu **Pembayaran Midtrans** → menekan
   **Setujui**. Barulah donasi dibuat berstatus `verified`, angka program bertambah, dan
   donatur muncul di halaman publik. **Tolak** menandai `rejected_by_admin`, **Hapus**
   membersihkan baris sampah (baris yang sudah jadi donasi tidak bisa dihapus).

### Keamanan yang sudah menempel

- `payments` hanya bisa dibaca/diubah akun admin: RLS `public.is_admin()` dan tidak ada
  grant untuk peran `anon`.
- `donations.order_id`unik (partial index) sehingga notifikasi Midtrans yang diulang
  berkali-kali tidak bisa menghasilkan donasi ganda.
- Nominal divalidasi ulang di server (10.000–100.000.000), program harus berstatus
  `published`, nama & pesan dipotong panjangnya, dan `charge` dibatasi ±6 permintaan
  per IP per menit.
- Token hanya dibelah di browser untuk tampilan; pembayaran dinilai lunas oleh webhook,
  dan halaman donasi hanya menanyakan status lewat `/api/midtrans/status`.
- `api/midtrans/*` selalu menjawab `Cache-Control: no-store` dan tidak pernah
  menampilkan isi Server Key.
- CSP di `index.html` dan `program.html` sudah mengizinkan `app.midtrans.com`,
  `app.sandbox.midtrans.com`, `*.midtrans.com`, dan `pay.midtrans.com` untuk
  `script-src`/`frame-src`. Tanpa itu popup Snap diblok browser.
- Status transaksi ikut dibaca: `capture`/`settlement` dianggap lunas, `cancel`, `expire`,
  `deny`, `failure`, `refund` tidak; `fraud_status = fraud` tidak dianggap lunas.

Selama `midtransClientKey` kosong, tombol bayar online tidak dirender sama sekali dan situs
berperilaku persis seperti versi GoPay + WhatsApp.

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
- Donasi otomatis lewat Midtrans Snap (lihat bagian **Payment gateway Midtrans**), dan
  tetap ada jalur manual GoPay + konfirmasi WhatsApp (nomor ada di `js/donate.js`,
  `index.html`, `js/shell.js`, dan `admin.html`). Dua-duanya baru tampil publik setelah
  admin mengesahkan.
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
