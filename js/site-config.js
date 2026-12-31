/* Konfigurasi situs. Isi ID analitik di sini setelah akun dibuat. */

window.DKS_CONFIG = {
  siteUrl: 'https://www.kita-sesama.com',
  /* Satu-satunya host yang punya /functions (data asli + dashboard). Domain publik
     dilayani Vercel tanpa server, jadi dashboard hanya bisa dipakai di alamat ini. */
  backendUrl: 'https://dari-kita-untuk-sesama-igpy6fyrs08.qoder.website',
  /* Sumber data asli: Supabase. Kunci publishable memang dibuat untuk browser; yang
     rahasia (service_role) tidak boleh masuk file ini. */
  supabaseUrl: 'https://kyeacmmerfuucetsqstz.supabase.co',
  supabaseAnonKey: 'sb_publishable_jYZc8AcFrAcx-uxIUZ1K3Q_2uM8tZuq',
  gtmId: '', // contoh: 'GTM-ABC1234'
  ga4Id: '', // contoh: 'G-XXXXXXXXXX' (dipakai jika gtmId kosong)
  /* Login Google: OAuth Client ID tipe "Web application" dari project Google Cloud
     "kita-sesama" (https://console.cloud.google.com/auth/clients). Origin yang sudah
     didaftarkan di Authorized JavaScript origins: https://www.kita-sesama.com dan
     https://kita-sesama.com — kalau alamat situs berubah, origin barunya harus
     ditambahkan di console juga, tidak cukup ganti di file ini. */
  googleClientId: '1075958874367-1nfiabvof0dsda36bmm6bkg8mbh0ev74.apps.googleusercontent.com',
  /* Midtrans SNAP: isi dengan CLIENT KEY (awalan "SB-Mid-client-" untuk sandbox,
     "Mid-client-" untuk produksi). Yang ini memang dibuat untuk browser.
     SERVER KEY ("SB-Mid-server-...") JANGAN pernah ditulis di file ini atau file
     front-end mana pun — simpan hanya sebagai Environment Variable di Vercel
     dengan nama MIDTRANS_SERVER_KEY. Selama kolom ini kosong, tombol bayar online
     tidak muncul dan donatur memakai jalur GoPay + WhatsApp seperti biasa. */
  midtransClientKey: '',
  /* QRIS dinamis sementara (jembatan sampai Midtrans selesai).
     qrisPayload = TEKS payload QRIS statis yayasan, hasil "Decode" dari aplikasi
     bank / e-wallet: string panjang yang dimulai dengan 000201... BUKAN foto
     QR-nya dan BUKAN nomor HP. Salin sampai karakter terakhir, jangan sampai
     ada yang terpotong — kalau CRC16-nya tidak cocok, QR tidak ditampilkan.
     Kosong = kotak QRIS tidak muncul, donatur memakai GoPay + WhatsApp.
     qrisNmid = NMID yang tercetak di bawah QR asli. Fungsinya cuma pengaman:
     kalau nomornya tidak ada di dalam payload, QRIS itu bukan milik yayasan.
     qrisMaxAmount = batas nominal yang kami tampilkan sebagai QRIS; di atas itu
     donatur kembali ke kotak nomor GoPay. Sesuaikan dengan batas acquirer. */
  qrisPayload: '00020101021126610014COM.GO-JEK.WWW01189360091430151621040210G0151621040303UMI51440014ID.CO.QRIS.WWW0215ID10266553884720303UMI5204839853033605802ID5912Untuk Sesama6015JAKARTA SELATAN61051233062070703A016304CB34',
  qrisNmid: 'ID1026655388472',
  qrisMaxAmount: 10000000,
};
