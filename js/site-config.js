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
};
