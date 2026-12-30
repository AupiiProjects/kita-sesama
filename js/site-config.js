/* Konfigurasi situs. Isi ID analitik di sini setelah akun dibuat. */

window.DKS_CONFIG = {
  siteUrl: 'https://www.kita-sesama.com',
  /* Satu-satunya host yang punya /functions (data asli + dashboard). Domain publik
     dilayani Vercel tanpa server, jadi dashboard hanya bisa dipakai di alamat ini. */
  backendUrl: 'https://dari-kita-untuk-sesama-igpy6fyrs08.qoder.website',
  gtmId: '', // contoh: 'GTM-ABC1234'
  ga4Id: '', // contoh: 'G-XXXXXXXXXX' (dipakai jika gtmId kosong)
  /* Login Google: buat OAuth Client ID tipe "Web application" di
     https://console.cloud.google.com/apis/credentials , tambahkan domain kamu
     ke Authorized JavaScript origins, lalu tempel nilai .apps.googleusercontent.com di bawah. */
  googleClientId: '',
};
