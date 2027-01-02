# DariKitaUntukSesama

Situs galang dana (HTML + CSS + JavaScript biasa, tanpa build step). Tampilan dibuat mobile-first: di layar HP penuh satu kolom, di layar laptop tampil di dalam bingkai HP di tengah.

## Struktur

```
index.html            beranda (sorotan, dampak, program, testimoni)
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
js/qris.js            QRIS dinamis sementara: sisip tag nominal ke payload statis + CRC16
js/vendor/qrcode-generator-1.4.4.js  gambar QR dibuat offline (MIT, tidak memanggil layanan luar)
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

## Halaman program dan Google

`program.html` adalah satu berkas untuk semua program, jadi alamat aslinya berbentuk
`/program?slug=nama-slug`. Tiga hal yang membuat tiap program tetap terbaca Google
sebagai halaman sendiri:

- `syncSeo()` di `js/program.js` menimpa `canonical`, `og:url`, `og:title`, dan
  deskripsi mengikuti program yang sedang dibuka. Tanpa itu HTML awal semua program
  identik ("Cerita Program — DariKitaUntukSesama") dan Google bisa menganggapnya halaman kembar.
- Tiap program punya satu blok `<url>` di `sitemap.xml`. **Program baru = satu blok
  `<url>` baru**: salin blok yang sudah ada, ganti slug-nya, isi `<lastmod>` dengan tanggal
  hari itu. Setelah push, kirim ulang alamatnya di Search Console → **Peta Situs** →
  kotak "Tambahkan peta situs baru" → tempel `https://www.kita-sesama.com/sitemap.xml` →
  **KIRIM**. Tombol "Muat ulang" tidak ada di Search Console; mengirim ulang sebagai
  permintaan baru adalah satu-satunya cara meminta Google membaca filenya sekarang.
  (Menghapus baris kiriman yang salah: klik **barisnya** → halaman detail → **⋮** →
  **Hapus peta situs**.)
- Mengganti slug sama dengan mengganti alamat halaman. Baris di `sitemap.xml` ikut diganti,
  dan alamat lama hilang dari hasil pencarian Google.

Google mengabaikan `<priority>` dan `<changefreq>`; yang dibaca hanya `<loc>` dan
`<lastmod>` — dan `<lastmod>` dipercaya kalau tanggalnya benar-benar cocok dengan
perubahan halaman, jadi jangan diisi asal maju.

`/laporan?slug=...` sengaja **tidak** didaftarkan: parameter itu hanya membuka salah satu
kartu di halaman yang sama, canonical-nya diarahkan ke `/laporan` supaya tidak dianggap
halaman duplikat.

## Bingkai ponsel di layar laptop

Situs dibuat seperti aplikasi ponsel: konten max `--frame` (430px), di layar ≥900px jadi
kartu putih melengkung. Aturan anti-kilat yang harus tetap utuh:

- `<div class="app-frame">` **ditulis di HTML** pada ketujuh halaman (`index`, `program`,
  `about`, `faq`, `laporan`, `kebijakan-privasi`, `syarat-ketentuan`), bukan dibuat saat
 runtime. `wrapContent()` di `js/shell.js` hanya memakai bingkai yang sudah ada — begitu
  bingkai menunggu JavaScript, halaman sempat melebar seukuran laptop sepersekian detik.
- Jangan pindahkan `<main>` keluar dari bingkai dan jangan hapus komentarnya; tes cepat:
  muat ulang `http://127.0.0.1/` dengan DevTools lebar laptop, kolom konten tidak boleh
  pernah selebar viewport.
- Tombol **Donasi** di menu bawah mengikuti program mendesak paling atas (aturan yang sama
  dengan rail "Mendesak": `urgent` atau `featured_order > 0`, urutan server). Logikanya ada
  di `goDonate()` (`js/shell.js`) untuk halaman tanpa formulir dan `topUrgent()`
  (`js/donate.js`) untuk tombol nominal — jangan disamakan dengan `program` saja.

## Dashboard admin (tampilan Bento)

Halaman `admin.html` panel **Dashboard** disusun sebagai mosaik ubin (`.bento`, 12 kolom):

| Ubin | Isi |
| --- | --- |
| `tile--hero` | angka dana terkumpul terbesar + garis target gabungan + tiga angka uang |
| `tile--queue` | daftar "Yang perlu kamu kerjakan", tiap baris melompat ke panel aslinya |
| `tile--chart` | grafik 7 hari + total dan hari tertinggi |
| `tile--today` | donasi hari ini, donatur unik, nominal, rata-rata harian, pembanding |
| `tile--top` / `tile--recent` | program teratas dan donasi terbaru |
| `tile--rail` | jumlah program: berjalan, target tercapai, draft, total |

Aturan yang harus dijaga kalau panel ini disentuh lagi:

- **Jangan ganti `id` angka** (`statRaised`, `statDisbursed`, `statBalance`, `statMonth`,
  `statDonationsToday`, `statDonorsToday`, `statTodayAmount`, `statAvgDay`, `statActive`,
  `statCompleted`, `statDrafts`, `statPrograms`). `renderDashboard()` di `js/admin.js`
  mengisi semuanya berdasarkan id, bukan urutan.
- Daftar "Yang perlu kamu kerjakan" dibangun `renderQueue()` dari data yang **sudah**
  dimuat halaman (`state.payments`, `state.campaigns`, `state.banners`, `totals`), jadi
  tidak ada pertanyaan baru ke server. Barisnya `<button data-goto="...">` dan
  diklik lewat satu pendengar di `#queueList` — kalau daftarnya dipindah, pendengarnya
  ikut dipindah.
- Semua angka di halaman ini dihitung dari data asli. Kalau datanya belum ada,
  tulisannya "Belum ada...", bukan angka contoh.
- Gerakannya sengaja tipis: ubin muncul bergeser 6px, maksimal 150ms, dan dimatikan
  otomatis kalau pemilik aktifkan `prefers-reduced-motion`.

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

### Hasil audit keamanan (2027-01-02, diukur bukan ditebak)

Bukti dikumpulkan dari: permintaan nyata ke PostgREST memakai publishable key, pembacaan
seluruh riwayat git, header HTTP live, dan penelusuran semua titik `innerHTML`.

| Titik | Putusan | Buktinya |
| --- | --- | --- |
| Kunci API di server | aman | Server Key & service role hanya dari env (`api/midtrans/charge.js`); `js/site-config.js` hanya berisi publishable key, Google Client ID, dan payload QRIS yang memang publik |
| Provider auth | aman | Supabase Auth + Google Identity Services, tidak ada auth buatan sendiri |
| RLS / anti-IDOR | aman | `donor_contacts` dan `admins` → **401** untuk anon; `campaigns?status=eq.draft` → `[]`; `donations?status=eq.pending` → `[]`; `rpc/bootstrap_admin` → **401** |
| Hash password | aman | Tidak ada kolom password di `admins`; hashing dikerjakan Supabase Auth |
| Validasi server | aman sejak audit | Kebijakan `donor_contacts_add` memaksa bentuk baris + pemicu `donor_contacts_burst` membatasi laju (20/menit) |
| Escape anti-XSS | aman | Semua teks donatur dan admin dibungkus `DK.escapeHtml()`; slug lewat `encodeURIComponent`; pesan donatur tidak dirender di halaman publik; semua `target="_blank"` punya `noopener` |
| Query berparameter | aman | Tidak ada SQL rakitan — semua lewat PostgREST; SQL teks hanya ada di file migrasi |
| Rate limit | aman sejak audit | `charge` ±6/menit per IP (in-memory, antar-instance tidak dibagi) + atap 20 baris/menit di database untuk kontak |
| Security header | aman | Live: CSP penuh, HSTS 2 tahun, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`; `/supabase/schema.sql` dan `/functions/routes.mjs` → **404** |
| Token CSRF | tidak berlaku | Nol pemakaian `document.cookie`; sesi lewat header Bearer, jadi tidak ada CSRF cookie. Konsekuensinya CSP wajib tetap ketat |
| Batas upload | aman sejak audit | Maks 3,3 MB, daftar mime tetap, dan kini JPG/PNG/WEBP/PDF diperiksa tanda tangan byte pertamanya (`isImageBytes`) |
| Nilai dari server | aman | Nominal ditetapkan dan diverifikasi ulang di `charge` + `webhook`; webhook tidak pernah menulis `donations` — donasi terbit hanya setelah admin menyetujui |
| Update dependency | tidak berlaku | Tidak ada `package.json` dan tidak ada paket npm; skrip vendor dimuat dari host yang dikunci CSP |
| Riwayat git | bersih untuk secret | Nol `service_role`, nol JWT, nol `SB-Mid-server-` di **seluruh** commit. Tersisa satu email author pribadi (butuh persetujuan untuk menulis riwayat) |
| Pantau login gagal | belum ada | Supabase menyimpannya di Authentication → Logs, tapi tidak ada peringatan. Di luar kode situs |
| Tes sebelum launch | sebagian | Jalur QRIS/GoPay sudah terbukti; jalur Midtrans masih `503 payment_not_configured` karena env belum diisi |

Tambahan di luar daftar itu yang kini dipasang: **logout otomatis 20 menit** di
`js/admin.js` (dashboard memuat nomor donatur), `admin.html` sudah `noindex, nofollow`,
dan `security.txt` punya masa berlaku.

Yang masih menunggu tindakan di dashboard, bukan di kode: tabel `payments` dan bucket
Storage `media` **belum ada** di proyek Supabase (keduanya terukur 404/`NoSuchBucket`),
sehingga pembayaran online dan unggah bukti transfer belum bisa berjalan. Menjalankan
seluruh `supabase/schema.sql` sekali lagi menyelesaikan ini — file itu idempoten dan tidak
berisi `delete`, `truncate`, maupun `drop table`.

## QRIS dinamis sementara (jembatan sebelum Midtrans aktif)

Situs bisa mengubah QRIS statis yayasan menjadi QRIS yang nominalnya terisi sendiri
saat donatur menekan tombol donasi. Mesinnya `js/qris.js`: payload statis diurai per
tag EMVCo, tag `54` (Amount) disisipkan pada urutan yang benar, lalu CRC16 di tag `63`
dihitung ulang. Gambarnya dibuat lokal oleh `js/vendor/qrcode-generator-1.4.4.js`
(MIT) — tidak ada layanan pihak ketiga dan tidak ada pembayaran yang lewat server luar.

Status: **aktif** sejak 31 Desember 2026. Payload yang terpasang berasal dari QRIS statis
GoPay Merchant "UNTUK SESAMA" (NMID `ID1026655388472`, merchant `Untuk Sesama`, tag `01`
= `11` artinya statis/bisa dipakai ulang). Nama program hanya tampil sebagai teks di situs;
tag `59` di dalam QR tetap nama merchant asli dari acquirer, tidak pernah diubah.

Cara mengaktifkan (hanya mengisi kolom di `js/site-config.js`):

1. Buka QRIS statis yayasan lewat aplikasi bank / e-wallet yang biasa dipakai, pilih
   menu **Decode / Lihat detail** sampai muncul teks payload panjang yang dimulai
   dengan `000201...`. Yang diambil adalah teks itu, bukan foto QR-nya.
2. Tempel ke `qrisPayload: '',` menjadi `qrisPayload: '000201...6304XXXX',`. Salin
   sampai karakter terakhir — satu huruf hilang membuat CRC16 tidak cocok dan QR
   tidak ditampilkan.
3. `qrisNmid` sudah terisi `ID1026655388472`; biarkan. Kolom ini pengaman: kalau
   nomor itu tidak ditemukan di dalam payload, QRIS itu bukan milik yayasan dan
   kotak QRIS tetap sembunyi.
4. `qrisMaxAmount` (bawaan 10.000.000) adalah batas nominal yang masih ditampilkan
   sebagai QRIS. Di atas itu donatur otomatis kembali ke kotak nomor GoPay.
5. Simpan dan muat ulang, lalu coba tombol donasi: kotak **QRIS** tampil di atas
   tombol Konfirmasi WhatsApp dan nominalnya mengikuti angka yang dipilih donatur.

Kalau kotak QRIS tidak muncul, tekan F12 → Console: `js/qris.js` menulis alasan
singkatnya (CRC16 tidak cocok, NMID tidak ditemukan, atau payload memakai tag tanda
tangan acquirer).

Batas jujur cara ini — dan alasan Midtrans tetap jadi tujuan utama:

- QR hasil modifikasi **tidak dijamin diterima semua aplikasi bank/e-wallet**; sebagian
  acquirer menolak payload QRIS statis yang nominalnya diubah.
- Tidak ada notifikasi otomatis: donatur tetap mengirim bukti lewat WhatsApp, lalu
  admin menekan **Setujui** di dashboard supaya donasinya tampil publik.
- Tidak ada pencocokan otomatis antara QR yang discan dan program yang dipilih.

## Data

Semua halaman membaca dan menulis langsung ke Supabase yang alamatnya tertulis di
`js/site-config.js` (`supabaseUrl` dan `supabaseAnonKey`). Tidak ada lagi data contoh:
kalau database kosong, beranda memang menampilkan "belum ada program".

- Pengunjung hanya melihat `campaigns` berstatus `published`, `donations` berstatus
  `verified`, `disbursements` berstatus `distributed`, serta kutipan dengan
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
- Kotak **Nomor WhatsApp (wajib)** di formulir yang sama disimpan ke `donor_contacts`
  dan tampil di panel **Hubungi Donatur** (lihat bagian itu). Nomor tidak pernah dibaca
  halaman publik dan tidak memengaruhi nilai donasi mana pun.

Siapkan dari nol: jalankan seluruh `supabase/schema.sql` di Supabase → **SQL Editor**,
buat akun di **Authentication → Users**, lalu masukkan `id` user itu ke
`public.admins` lewat SQL. Mencocokkan lewat email bisa gagal diam-diam kalau user
belum dibuat, jadi pakai UUID-nya.

### Donatur tanpa nama

Donasi yang namanya dikosongkan disebut **Teman Baik**. Nilai bawaannya ada di satu
tempat per lapisan: `donorName()` di `js/api.js`, `publicDonorName()` di
`functions/routes.mjs`, dan `donorLabel()` di `js/admin.js`. Donasi lama yang masih
tersimpan sebagai `Hamba Allah` dibaca sebagai nama bawaan juga, jadi dinding donatur
tidak menampilkan dua sebutan sekaligus. Kalau sebutan ini mau diganti lagi, ubah
konstanta `ANON_DONOR` / `ANON_LABEL` itu, lalu sesuaikan teks di `index.html`,
`program.html`, `faq.html`, `kebijakan-privasi.html`, `admin.html`, `js/account.js`,
dan entri `Teman Baik` di `js/i18n.js`.

Nama anonim tidak pernah masuk ke daftar "donatur teratas" di halaman laporan — hanya
donatur yang menulis namanya sendiri yang dihitung di sana.

### Menu Donatur di dashboard

`/api/admin/donors` mengembalikan **satu baris per donasi**, bukan rekap per nama,
supaya 100 donatur bernama "Teman Baik" tetap terbaca sebagai transaksi berbeda.
Setiap baris berisi: nama + kode referensi 5 karakter (dari `id` donasi) + metode,
program tujuan, nilai donasi, tanggal dan jam, serta pesan donatur yang dipotong
sebaris (teks utuhnya muncul sebagai tooltip). Kotak pencarian dan dropdown program di
atas tabel menyaring daftar ini di sisi browser. Batasnya 500 donasi terverifikasi
terbaru.

### Hubungi Donatur (CRM)

Dashboard → **Hubungi Donatur** (menu di grup Galang Dana) adalah daftar tindak lanjut:
satu baris = satu nomor yang masuk, dengan nama, sumber, program, nominal, jam masuk,
dan status `Menunggu` / `Sudah dihubungi`.

- Nomornya diambil dari kolom **Nomor WhatsApp (wajib)** di formulir donasi
  (`#donorWa` di `index.html` dan `program.html`) atau dari sheet **Akun** saat donatur
  masuk dengan Google / lanjut tanpa akun (`js/account.js`).
- Aturan formatnya satu tempat: `normalizeWa()` dan `formatWa()` di `js/api.js`
  (salinannya ada di `functions/routes.mjs`). `08xx`, `+62`, `62xx`, spasi, dan tanda
  strip semuanya jadi `62…`; nomor rumah/kantor ikut ditolak.
- Nomor dikirim ke `POST /api/contacts` (`source: 'donasi'` atau `'akun'`) dan
  **juga tertulis di pesan WhatsApp** yang dibuka donatur, jadi kalau tabelnya belum
  ada nomornya tidak hilang.
- Pencarian, penyaring status, **Salin nomor**, **Tandai sudah dihubungi**, dan hapus
  disaring di browser; batasnya 500 kontak terbaru. Baris antrian "donatur menunggu
  dihubungi" di Bento Dashboard dihitung dari data yang sama, tanpa permintaan ekstra.
- Nomor tidak pernah tampil di halaman publik dan tidak ikut `/api/donors` mana pun:
  anon hanya punya hak INSERT, SELECT/UPDATE/DELETE khusus akun admin.
- Kebijakan `donor_contacts_add` hanya menerima `campaign_title` yang sama persis dengan
  judul program berstatus *published* (atau baris `source='akun'` yang kosong judul dan
  nominalnya). Karena itu `ensureRealCampaign()` di `js/donate.js` mengganti label cadangan
  "Program pilihan" dengan program mendesak teratas sebelum nomor dikirim. Jangan menghapus
  langkah itu: kalau judulnya bukan program nyata, database menolak barisnya dan nomor
  donatur hilang tanpa pesan kesalahan.
- Panel **Donatur** punya kolom *Nomor WhatsApp* (kolom kedua, setelah nama). Angkanya
  tidak disimpan di tabel `donations` — tabel itu dibaca halaman publik — melainkan
  digabung di browser oleh `matchContacts()` di `js/admin.js`: program dan nominal harus
  sama, kontak yang paling dekat waktunya dipakai lebih dulu, dan satu kontak hanya
  dipakai satu donasi. Karena itu donasi lama (dicatat sebelum kolom nomor ada)
  menampilkan `—`, dan dua donasi identik di hari yang sama bisa tertukar nomornya;
  panel **Hubungi Donatur** tetap sumber yang paling akurat.

Blok SQL-nya ada di `supabase/schema.sql` (bagian *Kontak donatur*). Untuk database lama,
jalankan blok ini saja di Supabase → **SQL Editor**:

```sql
create table if not exists public.donor_contacts (
  id             uuid primary key default gen_random_uuid(),
  whatsapp       text not null,
  name           text not null default '',
  email          text not null default '',
  source         text not null default 'donasi',
  campaign_title text not null default '',
  amount         bigint not null default 0,
  note           text not null default '',
  followed_at    timestamptz,
  created_at     timestamptz not null default now()
);

create index if not exists donor_contacts_created
  on public.donor_contacts (created_at desc);

grant insert on public.donor_contacts to anon, authenticated;
grant select, update, delete on public.donor_contacts to authenticated;

alter table public.donor_contacts enable row level security;

drop policy if exists donor_contacts_add on public.donor_contacts;
create policy donor_contacts_add on public.donor_contacts
  for insert to anon, authenticated
  with check (
    source in ('donasi', 'akun')
    and whatsapp ~ '^62[0-9]{8,15}$'
    and char_length(name) <= 80
    and char_length(email) <= 160
    and char_length(note) <= 300
    and (
      (source = 'akun' and amount = 0 and campaign_title = '')
      or (
        amount between 1000 and 100000000
        and char_length(campaign_title) between 3 and 200
        and exists (
          select 1 from public.campaigns c
          where c.title = campaign_title and c.status = 'published'
        )
      )
    )
  );

drop policy if exists donor_contacts_read on public.donor_contacts;
create policy donor_contacts_read on public.donor_contacts
  for select to authenticated using (public.is_admin());

drop policy if exists donor_contacts_write on public.donor_contacts;
create policy donor_contacts_write on public.donor_contacts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists donor_contacts_remove on public.donor_contacts;
create policy donor_contacts_remove on public.donor_contacts
  for delete to authenticated using (public.is_admin());

-- Atap banjir: lebih dari 20 baris per menit dari jalur non-admin ditolak.
create or replace function public.donor_contacts_burst()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if (select count(*) from public.donor_contacts
      where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'too_many_contacts' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.donor_contacts_burst() from public;

drop trigger if exists donor_contacts_burst on public.donor_contacts;
create trigger donor_contacts_burst
  before insert on public.donor_contacts
  for each row execute function public.donor_contacts_burst();
```

Kedua lapisan itu bekerja sama: kebijakan RLS menjaga **bentuk** baris (nomor harus
sudah dipernormalisasi ke `62…`, nominal 1.000–100.000.000, dan program yang disebut
harus benar-benar ada serta sudah terbit), pemicunya menjaga **laju** masuk. Aturan
yang sama ditiru di `addContact()` (`js/api.js`) supaya donatur sungguhan tidak pernah
ditolak database.

Sama seperti banner: tanpa tabelnya panel hanya menampilkan cara membuatnya, pencatatan
kontak gagal diam-diam, dan donasi tetap berjalan seperti biasa.

### Banner beranda

Dashboard → **Banner Beranda** mengatur slide besar di paling atas beranda: gambar,
label kecil, judul, teks pendek, tujuan, urutan tampil, dan bisa disembunyikan.
Judul boleh memakai `*satu kata*` supaya kata itu tampil berwarna seperti slide bawaan.

- Satu baris = satu slide, disusun dari `sort_order` kecil ke besar (maksimal 8 yang
  dimuat beranda).
- Tujuan boleh program di situs ini (`program?slug=…`), halaman lain (`laporan`), atau
  tautan `https://` (dibuka di tab baru). Alamat `javascript:` dan `data:` ditolak
  `linkOk()` di `js/api.js` dan `linkProblem()` di `js/admin.js`.
- Tidak ada tombol teks lagi di slide: seluruh banner adalah satu tautan
  (`.m-slide-go`, dibuat `bannerMarkup()` di `js/main.js`). Tautannya berupa lapisan
  `position: absolute` dengan `z-index: 2`; hanya tombol **Donasi Sekarang** yang
  `z-index: 3` supaya tetap membuka formulir donasi, bukan berpindah halaman. Kolom
  `cta_label` masih ada di tabel dan masih diisi default oleh API, tetapi tidak dibaca
  beranda lagi.
- `#heroRail` di `index.html` sengaja **kosong** dan `js/main.js` menggambar
  `.m-slide-skeleton` (tinggi persis slide) lebih dulu. Itu sebabnya banner lama / foto
  bawaan tidak berkedip sebelum `/api/banners` datang. Slide cadangan sekarang tinggal
  `FALLBACK_BANNERS` di `js/main.js`, bukan HTML statis.
- Selama datanya kosong — tabelnya belum ada, atau semua banner disembunyikan — beranda
  memakai `FALLBACK_BANNERS`, jadi menghapus banner tidak pernah meninggalkan hero kosong.
  Rail baru digambar setelah `bannersReady` **dan** `campaignsReady` sama-sama true supaya
  tautan `program?slug=…` tidak menunjuk program yang belum dimuat.
- Pengunjung hanya melihat baris `is_active = true` (policy `banners_read`); menulis
  hanya admin (`banners_write`).

Blok SQL di bawah sudah ada di `supabase/schema.sql`. Kalau database lama belum punya
tabelnya, jalankan blok ini saja di Supabase → **SQL Editor** tanpa mengulang skema lain:

```sql
create table if not exists public.banners (
  id         uuid primary key default gen_random_uuid(),
  badge      text not null default '',
  title      text not null default '',
  body       text not null default '',
  image_url  text not null default '',
  link       text not null default '',
  cta_label  text not null default 'Lihat program',
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select on public.banners to anon, authenticated;
grant insert, update, delete on public.banners to authenticated;

alter table public.banners enable row level security;

drop policy if exists banners_read on public.banners;
create policy banners_read on public.banners
  for select using (is_active or public.is_admin());

drop policy if exists banners_write on public.banners;
create policy banners_write on public.banners
  for all using (public.is_admin()) with check (public.is_admin());
```

Tanpa tabel itu, panel Banner hanya menampilkan cara membuatnya dan tombol
**Tambah Banner** tetap mati — dashboard bagian lain tidak ikut error.

## Catatan penting sebelum rilis publik

- Nomor GoPay dan WhatsApp masih nomor pribadi pengelola.
- Isi testimoni lewat dashboard → **Suara Kebaikan** dengan data asli.
- `CSP` dipasang lewat `<meta>` di tiap halaman. Kalau menambah layanan eksternal (analytics, payment), tambahkan domainnya ke `script-src`, `connect-src`, dan `frame-src`.
