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
  /* Login Google: buat OAuth Client ID tipe "Web application" di
     https://console.cloud.google.com/apis/credentials , tambahkan domain kamu
     ke Authorized JavaScript origins, lalu tempel nilai .apps.googleusercontent.com di bawah. */
  googleClientId: '',
};
