/* Bilingual ID/EN layer: phrase map, dynamic labels, language switch. */

(() => {
  'use strict';

  const LANG_KEY = 'dks_lang';
  let lang = 'id';
  try { if (localStorage.getItem(LANG_KEY) === 'en') lang = 'en'; } catch { /* storage unavailable */ }

  const PHRASES = {
    /* Global / navigation */
    'Lewati ke konten utama': 'Skip to main content',
    'Beranda': 'Home',
    'Program': 'Programs',
    'Transparansi': 'Transparency',
    'Cara Berdonasi': 'How to Donate',
    'Tentang': 'About',
    'Donasi Sekarang': 'Donate Now',
    'Donasi': 'Donate',
    'Semua program': 'All programs',

    /* Hero */
    'Gerakan Kebaikan Bersama': 'A Movement of Kindness',
    'Kebaikan Kecil,': 'Small Kindness,',
    'Perubahan Besar': 'Big Change',
    'untuk Mereka': 'for Them',
    'Setiap donasi yang kamu titipkan kami salurkan ke program pendidikan, kesehatan, lingkungan, pangan, air bersih, dan kemanusiaan — dengan laporan penyaluran yang bisa kamu cek.':
      'Every donation you entrust to us is channelled into education, health, environment, food, clean water, and humanitarian programs — with distribution reports you can check.',
    'Lihat Program': 'View Programs',
    'Program Kemanusiaan': 'Humanitarian Program',
    'Satu Uluran Tangan,': 'One Helping Hand,',
    'Seribu Harapan Baru': 'A Thousand New Hopes',
    'Hadirkan rasa aman bagi anak-anak dan keluarga yang sedang berjuang melewati masa sulit — mulai dari kebutuhan dasar hingga masa depan mereka.':
      'Bring a sense of safety to children and families going through hard times — from basic needs to their future.',
    'Bersama Relawan': 'Together with Volunteers',
    'Bersama, Kita Bisa': 'Together, We Can',
    'Berbuat Lebih Banyak': 'Do So Much More',
    'Dari dapur umum sampai pelosok desa, kebaikan bergerak lebih jauh saat kita bergandengan tangan.':
      'From community kitchens to remote villages, kindness travels further when we join hands.',
    'Pilih sorotan': 'Choose a highlight',
    'Sorotan sebelumnya': 'Previous highlight',
    'Sorotan berikutnya': 'Next highlight',
    'Sorotan 1': 'Highlight 1',
    'Sorotan 2': 'Highlight 2',
    'Sorotan 3': 'Highlight 3',

    /* Stats / trust */
    'Donatur': 'Donors',
    'Dana terkumpul': 'Funds raised',
    'Program aktif': 'Active programs',
    'Wilayah Terdampak': 'Regions reached',
    'Yayasan berbadan hukum': 'Legally established foundation',
    'Laporan penyaluran terbuka': 'Open distribution reports',

    /* Categories */
    'Bidang Program Unggulan': 'Focus Areas',
    'Menjaga Kemanusiaan, Merawat Kehidupan': 'Protecting Humanity, Nurturing Life',
    'Enam bidang, satu tujuan: membuat hidup orang lain sedikit lebih ringan.':
      'Six fields, one goal: making someone else\u2019s life a little lighter.',
    'Pendidikan': 'Education',
    'Kesehatan': 'Health',
    'Lingkungan': 'Environment',
    'Air Bersih': 'Clean Water',
    'Sembako': 'Food Aid',
    'Kemanusiaan': 'Humanitarian',
    'Beasiswa, seragam, dan perlengkapan belajar agar anak-anak bisa terus sekolah.':
      'Scholarships, uniforms, and school supplies so children can keep learning.',
    'Klinik keliling dan pemeriksaan gratis untuk daerah yang sulit akses layanan.':
      'Mobile clinics and free check-ups for areas with limited access to care.',
    'Penanaman pohon dan energi bersih untuk masa depan yang lebih hijau.':
      'Tree planting and clean energy for a greener future.',
    'Sumur dan sarana air bersih untuk desa yang selama ini kekeringan.':
      'Wells and clean water facilities for villages that have long faced drought.',
    'Paket pangan dan dapur umum untuk keluarga yang sedang kesulitan.':
      'Food packages and community kitchens for families in need.',
    'Bantuan darurat dan pendampingan bagi korban bencana serta anak terlantar.':
      'Emergency relief and support for disaster survivors and children without families.',
    'Lihat program': 'View programs',

    /* Programs section */
    'Program Donasi': 'Donation Programs',
    'Program yang sedang berjalan': 'Programs in progress',
    'Pilih program yang paling dekat dengan kepedulianmu. Setiap donasi tercatat dan dilaporkan.':
      'Choose the cause closest to your heart. Every donation is recorded and reported.',
    'Filter kategori program': 'Filter programs by category',
    'Semua': 'All',
    'Belum ada program pada kategori ini. Silakan pilih kategori lain atau dukung program yang sedang berjalan.':
      'No programs in this category yet. Pick another category or support a program in progress.',
    'Belum ada program yang dibuka saat ini. Donasi tetap bisa dititipkan lewat WhatsApp, dan kami kabari begitu program berikutnya tayang.':
      'No programs are open right now. Donations can still be entrusted via WhatsApp, and we will reach out as soon as the next program goes live.',
    'Baca cerita lengkap': 'Read the full story',

    /* Steps */
    'Tiga langkah, satu kebaikan': 'Three steps, one act of kindness',
    'Sederhana, cepat, dan bisa kamu pantau sampai tuntas.':
      'Simple, fast, and trackable from start to finish.',
    'Pilih program': 'Choose a program',
    'Tentukan program yang paling dekat dengan kepedulianmu — pendidikan, kesehatan, lingkungan, pangan, air bersih, atau kemanusiaan.':
      'Pick the cause that matters most to you — education, health, environment, food, clean water, or humanitarian aid.',
    'Tentukan nominal': 'Set your amount',
    'Donasi mulai Rp 10.000. Pilih nominal instan atau isi sendiri sesuai kemampuanmu.':
      'Donations start at Rp 10,000. Pick a preset or enter your own amount.',
    'Transfer & konfirmasi': 'Transfer & confirm',
    'Transfer sesuai nominal ke GoPay, lalu kirim bukti lewat WhatsApp. Admin memverifikasi sebelum dana disalurkan.':
      'Transfer the exact amount to GoPay, then send your proof via WhatsApp. An admin verifies it before funds are distributed.',
    'Pilih program sekarang': 'Choose a program now',

    /* About section */
    'Tentang Kami': 'About Us',
    'Kebaikan tumbuh subur di tanah yang transparan': 'Kindness thrives on transparent ground',
    'DariKitaUntukSesama menghubungkan kepedulianmu dengan kebutuhan nyata di lapangan. Tim kami bekerja bersama relawan lokal untuk memastikan setiap rupiah sampai kepada yang berhak menerimanya.':
      'DariKitaUntukSesama connects your care with real needs on the ground. Our team works with local volunteers to make sure every rupiah reaches the people who need it.',
    'donasi tercatat dan diverifikasi sebelum disalurkan':
      'of donations recorded and verified before distribution',
    'Laporan penyaluran dirangkum dan dipublikasikan untuk umum.':
      'Distribution reports are compiled and published for the public.',
    'Penerima manfaat diverifikasi bersama relawan setempat.':
      'Beneficiaries are verified together with local volunteers.',
    'Setiap donasi diverifikasi admin sebelum dana disalurkan.':
      'Every donation is verified by an admin before funds are distributed.',
    'Kenali yayasan kami': 'Get to know our foundation',

    /* Voices */
    'Suara Kebaikan': 'Voices of Kindness',
    'Kata mereka yang ikut bergerak.': 'Words from the people who joined in.',
    'Mereka yang sudah bergerak': 'People already taking action',
    '\u201CAwalnya saya hanya menyisihkan sedikit gaji tiap bulan. Setelah melihat laporan penyaluran yang rutin, saya yakin donasi saya benar-benar sampai.\u201D':
      '\u201CAt first I only set aside a little of my salary each month. After seeing the regular distribution reports, I know my donation truly arrives.\u201D',
    'Donatur rutin': 'Regular donor',
    '\u201CSebagai relawan lapangan, saya melihat langsung bagaimana bantuan ini mengubah hari-hari keluarga penerima manfaat.\u201D':
      '\u201CAs a field volunteer, I see firsthand how this support changes the daily lives of beneficiary families.\u201D',
    'Relawan program pangan': 'Food program volunteer',
    '\u201CAnak saya jadi semangat sekolah lagi setelah menerima perlengkapan belajar. Terima kasih untuk semua kebaikannya.\u201D':
      '\u201CMy child is excited about school again after receiving school supplies. Thank you for all the kindness.\u201D',
    'Orang tua penerima manfaat': 'Parent of a beneficiary',

    /* Transparency */
    'Profil yayasan': 'Foundation profile',
    'Prinsip kami': 'Our principles',
    'Setiap rupiah harus bisa dipertanggungjawabkan.': 'Every rupiah must be accountable.',
    'Kami tidak menggabungkan dana antarprogram tanpa catatan. Donasi masuk per program, diverifikasi admin, lalu dilaporkan kepada publik — termasuk ketika ada dana yang belum tersalurkan.':
      'We do not pool funds across programs without records. Donations come in per program, are verified by an admin, then reported to the public — including funds not yet distributed.',
    'Dana dicatat per program, bukan digabung.': 'Funds are recorded per program, never pooled.',
    'Penerima manfaat diverifikasi bersama relawan lokal.': 'Beneficiaries are verified with local volunteers.',
    'Laporan dapat diakses tanpa perlu mendaftar.': 'Reports are accessible without signing up.',
    'Donatur boleh bertanya langsung kepada pengelola.': 'Donors may ask the team directly.',

    /* CTA */
    'Masih banyak yang menunggu uluran tangan kita.': 'Many are still waiting for our helping hand.',
    'Mulai dari Rp 10.000 hari ini. Kebaikan kecilmu bisa menjadi harapan besar bagi mereka esok.':
      'Start with Rp 10,000 today. Your small kindness can become someone\u2019s big hope tomorrow.',
    'Lihat Dampak': 'View Impact',

    /* Footer */
    'Menghubungkan kebaikanmu dengan program pendidikan, kesehatan, lingkungan, pangan, air bersih, dan kemanusiaan di seluruh Indonesia.':
      'Connecting your kindness with education, health, environment, food, clean water, and humanitarian programs across Indonesia.',
    'Informasi': 'Information',
    'Profil Yayasan': 'Foundation Profile',
    'Program Aktif': 'Active Programs',
    'Hubungi Kami': 'Contact Us',
    'Jl. Kebaikan Raya No. 10,': 'Jl. Kebaikan Raya No. 10,',
    'Jakarta Selatan': 'South Jakarta',
    'dikelola oleh yayasan berbadan hukum.': 'managed by a legally established foundation.',
    '\u00A9 2026 DariKitaUntukSesama \u2014 dikelola oleh yayasan berbadan hukum.':
      '\u00A9 2026 DariKitaUntukSesama \u2014 managed by a legally established foundation.',
    '\u00A9 2026 DariKitaUntukSesama. Dibuat dengan niat baik.':
      '\u00A9 2026 DariKitaUntukSesama. Made with good intentions.',
    'Metode pembayaran yang didukung': 'Supported payment methods',
    'Konfirmasi via WhatsApp': 'Confirmation via WhatsApp',
    'Situs resmi hanya': 'The only official site is',
    'Laporkan situs palsu atau penyalahgunaan nama yayasan ke': 'Report fake sites or misuse of our name to',
    '. Laporkan situs palsu atau penyalahgunaan nama yayasan ke': '. Report fake sites or misuse of our name to',

    /* Donation modal */
    'Formulir Donasi': 'Donation Form',
    'Salurkan kebaikanmu': 'Send your kindness',
    'Program pilihan': 'Selected program',
    'Program:': 'Program:',
    'Pilih nominal donasi': 'Choose a donation amount',
    'Nominal lain': 'Other amount',
    'Nama donatur': 'Donor name',
    'Pesan atau doa': 'Message or prayer',
    '(boleh dikosongkan)': '(optional)',
    '(wajib)': '(required)',
    /* Nomor WhatsApp: label yang sama dipakai formulir donasi dan sheet Akun. */
    'Nomor WhatsApp': 'WhatsApp number',
    'Dipakai admin untuk mengonfirmasi donasimu. Nomornya tidak pernah tampil di halaman publik.':
      'Used by our team to confirm your donation. The number never appears on any public page.',
    'Isi sekali, formulir donasi akan terisi otomatis.':
      'Fill it in once and the donation form will complete itself.',
    'Nomor ini otomatis mengisi formulir donasi. Ganti kalau nomormu berubah.':
      'This number pre-fills the donation form. Change it if your number changes.',
    'Simpan nomor': 'Save number',
    'Simpan ulang': 'Save again',
    'Nomor tersimpan. Formulir donasi akan terisi otomatis.':
      'Number saved. The donation form will be filled in automatically.',
    'Nomor WhatsApp tidak valid. Contoh: 081234567890.':
      'That WhatsApp number is not valid. Example: 081234567890.',
    'Nama dan email hanya tersimpan di perangkat kamu. Nomor WhatsApp dikirim ke admin supaya donasimu bisa dikonfirmasi.':
      'Your name and email stay on this device. The WhatsApp number is sent to our team so your donation can be confirmed.',
    'Nama kamu atau Teman Baik': 'Your name or “Teman Baik”',
    'Lanjutkan ke Pembayaran': 'Continue to Payment',
    'Pembayaran manual melalui GoPay, lalu konfirmasi lewat WhatsApp.':
      'Manual payment via GoPay, then confirm through WhatsApp.',
    'Donasi siap diproses': 'Donation ready to process',
    'Nomor GoPay tujuan': 'GoPay number',
    'Salin nomor GoPay': 'Copy GoPay number',
    'Konfirmasi via WhatsApp': 'Confirm via WhatsApp',
    'Tutup': 'Close',
    'Nominal dan nama program otomatis masuk ke pesan WhatsApp. Pembayaran diverifikasi manual oleh admin.':
      'The amount and program name are added to the WhatsApp message automatically. Payment is verified manually by an admin.',
    'Pindai dengan aplikasi apa pun yang mendukung QRIS. Nominal sudah terisi otomatis, tidak perlu diketik ulang.':
      'Scan with any app that supports QRIS. The amount is already set, so there is nothing to type again.',
    'atau transfer manual': 'or transfer manually',
    'Nomor tersalin': 'Number copied',

    /* Program detail page */
    'Memuat cerita program…': 'Loading program story…',
    'Program tidak ditemukan': 'Program not found',
    'Program ini mungkin sudah selesai atau tautannya berubah.':
      'This program may have ended or the link has changed.',
    'Lihat program lain': 'See other programs',
    'Cerita program': 'Program story',
    'dari target': 'of',
    'Cerita Program': 'Program Story',
    'Mengapa program ini hadir': 'Why this program exists',
    'Ajakan untuk kita semua': 'A call to all of us',
    'Bagikan': 'Share',
    'Tautan tersalin': 'Link copied',
    'Program ini membutuhkan': 'This program needs',
    'Donasi mulai Rp 10.000. Pembayaran manual melalui GoPay, lalu konfirmasi lewat WhatsApp.':
      'Donations start at Rp 10,000. Manual payment via GoPay, then confirm through WhatsApp.',
    'Tanya lewat WhatsApp': 'Ask via WhatsApp',
    'Laporan penyaluran terbuka': 'Open distribution reports',
    'Penerima diverifikasi relawan': 'Beneficiaries verified by volunteers',
    'Dana masuk GoPay resmi': 'Funds go to the official GoPay account',
    'Lihat program lainnya': 'See other programs',
    'Terverifikasi': 'Verified',
    'Bagikan program ini agar makin banyak yang terbantu.': 'Share this program so more people can help.',
    'Perkembangan program': 'Program updates',
    'Mereka yang sudah bergerak': 'People already taking action',
    'Nama donatur ditampilkan setelah verifikasi admin. Donatur yang memilih anonim ditampilkan sebagai “Teman Baik”.':
      'Donor names appear after admin verification. Donors who choose to stay anonymous are shown as “Teman Baik”.',
    'Dana tercatat, penyaluran dilaporkan': 'Funds recorded, distribution reported',
    'Dana terkumpul diperbarui dari donasi yang sudah diverifikasi admin.':
      'Raised funds are updated from donations already verified by an admin.',
    'Penerima manfaat diverifikasi bersama relawan lokal di lapangan.':
      'Beneficiaries are verified with local volunteers in the field.',
    'Laporan penyaluran dipublikasikan setelah tahap penyaluran program selesai.':
      'Distribution reports are published after the program\u2019s distribution stage is complete.',
    'Donatur dapat meminta rincian laporan melalui WhatsApp atau email yayasan.':
      'Donors can request detailed reports via WhatsApp or the foundation\u2019s email.',
    'Lihat laporan program': 'View program report',
    'Menu program': 'Program menu',
    'Detail': 'Details',
    'Target': 'Goal',
    'Minimal Rp 10.000': 'Minimum Rp 10,000',
    'Kabar Terbaru': 'Latest Updates',
    'Pencairan Dana': 'Fund Distribution',
    'Laporan': 'Reports',
    'Fundraiser': 'Fundraiser',
    'Ajukan': 'Apply',
    'Setiap rupiah tercatat': 'Every rupiah is recorded',
    'Setiap rupiah tercatat, setiap penyaluran dilaporkan, setiap kebaikan bisa dipertanggungjawabkan.':
      'Every rupiah is recorded, every handover is reported, every act of kindness stands accountable.',
    'Janji kami kepada donatur': 'Our promise to donors',
    'Lihat cerita program': 'Read the program story',
    'Dana dicatat per program, tidak digabung.': 'Funds are recorded per program, never pooled.',
    'Donasi dicocokkan dengan bukti transfer.': 'Donations are matched with transfer proof.',
    'Penerima manfaat diverifikasi di lapangan.': 'Beneficiaries are verified in the field.',
    'Laporan penyaluran dipublikasikan untuk publik.': 'Distribution reports are published for the public.',
    'Lihat laporan penyaluran': 'View distribution report',
    'Dikelola oleh': 'Managed by',
    'Program dijalankan bersama relawan lokal, dengan penerima manfaat yang diverifikasi langsung di lapangan.':
      'Programs run with local volunteers, with beneficiaries verified directly in the field.',

    /* Donor wall & distribution */
    'Donatur terbaru': 'Recent donors',
    'Rincian donatur akan tampil di sini begitu admin memverifikasi dan mencatat donasi. Total dana dan jumlah donatur di atas selalu diperbarui.':
      'Donor details will appear here once an admin verifies and records donations. The totals above are always kept up to date.',
    'Muat lebih banyak': 'Load more',
    'Penyaluran Dana': 'Fund Distribution',
    'Rekap pencairan program': 'Program distribution recap',
    'Setiap pencairan dicatat bersama tanggal, tujuan, jumlah penerima manfaat, narasi, dan dokumentasi foto atau PDF. Dana yang sudah disalurkan mengurangi saldo program secara terbuka.':
      'Every payout is recorded with its date, purpose, number of beneficiaries, a narrative, and photo or PDF documentation. Distributed funds reduce the program balance openly.',
    'Penyaluran dilengkapi narasi dan dokumentasi foto atau PDF yang terbuka untuk publik.':
      'Distributions include a narrative and photo or PDF documentation open to the public.',
    'Terkumpul': 'Raised',
    'Disalurkan': 'Distributed',
    'Sisa dana': 'Remaining funds',
    'Belum ada pencairan yang dicatat untuk program ini. Setelah dana disalurkan, rinciannya akan dipublikasikan di sini dan di halaman laporan.':
      'No payouts recorded for this program yet. Once funds are distributed, the details will be published here and on the reports page.',
    'Lihat rekap semua program': 'View the recap of all programs',

    /* Laporan recap */
    'Dana disalurkan': 'Funds distributed',
    'Saldo belum disalurkan': 'Undistributed balance',
    'Rekap menyeluruh': 'Across all programs',
    'Donasi & penyaluran terbaru': 'Latest donations & distributions',
    'Diverifikasi admin': 'Verified by admin',
    'Total per nama': 'Total per donor',
    'Dicatat admin': 'Recorded by admin',
    'Aktivitas donasi dan penyaluran dari seluruh program, dirangkum di satu tempat.':
      'Donation and distribution activity from every program, summarized in one place.',
    'Donasi terbaru': 'Recent donations',
    'Donatur teratas': 'Top donors',
    'Penyaluran terbaru': 'Recent distributions',
    'Belum ada donasi tercatat. Begitu admin memverifikasi donasi pertama, rinciannya tampil di sini.':
      'No donations recorded yet. Once an admin verifies the first donation, its details will appear here.',
    'Donatur teratas muncul setelah donasi diverifikasi. Nama donatur anonim tidak ditampilkan.':
      'Top donors appear after donations are verified. Anonymous donors are not listed.',
    'Belum ada penyaluran yang dicatat. Catatan pencairan akan tampil di sini begitu dana disalurkan.':
      'No distributions recorded yet. Payout records will appear here once funds are distributed.',

    /* Laporan page */
    'Laporan & Transparansi': 'Reports & Transparency',
    'Dana yang terkumpul, tercatat terbuka.': 'Funds raised, openly recorded.',
    'Rincian dana ditulis per program: berapa yang terkumpul, berapa yang sudah keluar, dan bukti tiap penyaluran. Sebuah angka masuk setelah donasinya diverifikasi atau penyalurannya dicatat pengelola, jadi yang kamu baca di sini catatan yayasan, bukan taksiran.':
      'Funding is written out per program: how much came in, how much went out, and the proof behind each distribution. A figure is listed only after its donation is verified or its payout is recorded by the team, so what you read here is the foundation\u2019s record, not an estimate.',
    'Rincian program': 'Program details',
    'Laporan per program': 'Report by program',
    'Buka satu baris untuk melihat progres dan penyalurannya.':
      'Open a row to see its progress and distributions.',
    'Cara kami melaporkan': 'How we report',
    'Program yang masih berjalan belum memiliki laporan penyaluran final. Donatur dan mitra dapat meminta salinan dokumen legalitas atau rincian laporan melalui':
      'Programs still running do not yet have a final distribution report. Donors and partners may request copies of legal documents or detailed reports via',
    'Lihat laporan': 'View report',

    /* About page */
    'Kebaikan hari ini,': 'Kindness today,',
    'kehidupan yang berlanjut.': 'a life that goes on.',
    'DariKitaUntukSesama mempertemukan kepedulian donatur dengan kebutuhan nyata di lapangan, dicatat per program dan dilaporkan secara terbuka.':
      'DariKitaUntukSesama connects donor care with real needs on the ground, recorded per program and reported openly.',
    'Dukung program yang berjalan': 'Support running programs',
    'Tumbuh dari kepedulian bersama': 'Grown from shared care',
    'Kami percaya perubahan besar lahir dari kebaikan kecil yang dilakukan konsisten. Fokus kami: pendidikan, kesehatan, lingkungan, pangan, air bersih, dan kemanusiaan.':
      'We believe big change grows from small kindness done consistently. Our focus: education, health, environment, food, clean water, and humanitarian aid.',
    'Bersama relawan lokal, kami ingin bantuan tidak berhenti saat disalurkan, tetapi tumbuh menjadi kemandirian.':
      'With local volunteers, we want help to keep growing into independence rather than stopping at the moment it is delivered.',
    'Dari peduli menjadi berlanjut': 'From caring to continuing',
    '1. Peduli': '1. Care',
    'Menjawab kebutuhan mendesak dengan cepat dan bermartabat.':
      'Answering urgent needs quickly and with dignity.',
    '2. Berdaya': '2. Empower',
    'Membuka akses, keterampilan, dan peluang bagi penerima manfaat.':
      'Opening access, skills, and opportunity for beneficiaries.',
    '3. Berlanjut': '3. Sustain',
    'Merawat dampak agar terus hidup bagi masyarakat dan bumi.':
      'Caring for the impact so it keeps living for people and the planet.',
    'Prinsip kami': 'Our principles',
    'Amanah': 'Accountable',
    'Donasi adalah titipan yang harus dipertanggungjawabkan.':
      'A donation is a trust that must be accounted for.',
    'Terbuka': 'Transparent',
    'Laporan penyaluran dapat diakses tanpa mendaftar.':
      'Distribution reports are open to anyone without signing up.',
    'Terukur': 'Measurable',
    'Setiap program punya target, progres, dan catatan penerima manfaat.':
      'Every program has targets, progress, and beneficiary records.',
    'Berpihak': 'Equitable',
    'Mengutamakan mereka yang paling sulit mengakses bantuan.':
      'Prioritising those with the hardest access to support.',
    'Donasi Anda, tercatat jelas': 'Your donation, clearly recorded',
    'Verifikasi & pencatatan': 'Verification & records',
    'Donasi dicocokkan dengan bukti transfer, dicatat per program, dan diverifikasi admin.':
      'Donations are matched against transfer proof, recorded per program, and verified by an admin.',
    'Pelaporan publik': 'Public reporting',
    'Ringkasan dana dan penyaluran dirangkum berkala, termasuk dana yang belum tersalurkan.':
      'Funds raised and distributed are summarised regularly, including money not yet disbursed.',
    'Salinan akta, SK, dan NPWP yayasan dapat diminta melalui':
      'Copies of the deed, ministerial decree, and foundation tax ID are available on request via',
    'Jadilah bagian dari perubahan yang bertahan.': 'Be part of a change that lasts.',
    'Mulai dari Rp 10.000, atau ajak komunitas Anda berkolaborasi.':
      'Start with Rp 10,000, or invite your community to collaborate.',
    'Kebijakan Privasi':
      'Privacy Policy',
    'Syarat & Ketentuan':
      'Terms & Conditions',
    'Kirim email':
      'Send email',
    'Chat WhatsApp':
      'Chat on WhatsApp',
    'Pertanyaan Umum':
      'FAQ',
    'Belum menemukan jawaban yang kamu cari? Tim kami siap membantu.':
      'Haven’t found the answer you’re looking for? Our team is ready to help.',
    'Bagaimana cara berdonasi di DariKitaUntukSesama?':
      'How do I donate to DariKitaUntukSesama?',
    'Pilih program di halaman Beranda, isi nominal pada formulir donasi, lalu transfer ke nomor GoPay yang tampil. Setelah itu kirim bukti transfer lewat WhatsApp supaya admin bisa mencatat dan menyetujuinya.':
      'Pick a program on the homepage, set the amount in the donation form, then transfer to the GoPay number shown. After that, send the transfer proof via WhatsApp so an admin can record and approve it.',
    'Seluruh proses selesai di bawah lima menit dan kamu tidak perlu punya akun. Kalau donasi ingin tercatat atas nama orang lain atau komunitas, tuliskan namanya di kolom nama donatur.':
      'The whole thing takes under five minutes and you do not need an account. If the donation should be listed under someone else’s name or a community, type that name in the donor name field.',
    'Metode pembayaran apa yang tersedia?':
      'Which payment methods are available?',
    'Saat ini donasi masuk lewat QRIS dan transfer GoPay, lalu setiap pembayaran dikonfirmasi manual oleh admin. Saat tombol donasi ditekan, QRIS tampil dengan nominal yang sudah terisi sehingga donatur tinggal memindai. Pembayaran otomatis lewat Midtrans (QRIS, e-wallet lain, dan kartu debit) masih kami siapkan agar tidak perlu konfirmasi tambahan.':
      'Right now donations come in through QRIS and a GoPay transfer, and an admin confirms each payment by hand. When the donate button is pressed, a QRIS code appears with the amount already filled in, so the donor only has to scan it. Automated payment through Midtrans (QRIS, other e-wallets, and debit cards) is still being prepared so that no extra confirmation is needed.',
    'Nomor di luar yang tampil di situs ini tidak pernah kami gunakan. Jangan mentransfer dana ke nomor yang dikirim orang lewat pesan pribadi, meski menyebut nama kami.':
      'We never use a number other than the one shown on this site. Do not transfer funds to a number someone sends you in a private message, even if it claims to be ours.',
    'Berapa donasi minimal?':
      'Is there a minimum donation?',
    'Mulai dari Rp 10.000. Ada tombol nominal cepat, tetapi kamu bebas mengisi angka berapa pun sesuai kemampuan.':
      'Starting at Rp 10,000. There are quick amount buttons, but you are free to enter any figure you can afford.',
    'Tidak ada batas atas dan tidak ada kewajiban menambah. Donasi kecil yang berulang sama berharganya dengan donasi besar sekali waktu — yang membedakan hanya seberapa rapi keduanya dilaporkan.':
      'There is no upper limit and no obligation to add more. Small repeated gifts are worth as much as one large gift — the only difference is how neatly both get reported.',
    'Apakah bisa berdonasi tanpa mencantumkan nama?':
      'Can I donate without giving my name?',
    'Bisa. Kosongkan kolom nama donatur, dan donasi akan tampil sebagai “Teman Baik” di halaman program serta laporan.':
      'Yes. Leave the donor name blank and the donation will appear as “Teman Baik” (a good friend) on the program and report pages.',
    'Nama yang kamu isi tetap kami perlukan untuk pencatatan internal bila suatu saat ada pertanyaan soal transfer, dan tidak pernah kami tampilkan bersama kontakmu.':
      'The name you fill in is still needed for internal records in case a question about the transfer comes up later, and we never display it alongside your contact details.',
    'Kapan donasi saya muncul di halaman publik?':
      'When does my donation appear on the public page?',
    'Donasi tampil setelah admin mencocokkan bukti transfer dan menandainya disetujui. Donasi yang belum diverifikasi tidak ditampilkan, termasuk nilainya.':
      'A donation appears once an admin matches the transfer proof and marks it approved. Unverified donations are not shown, including their amounts.',
    'Bila lewat dari sehari kerja belum juga muncul, kirim ulang bukti transfermu lewat WhatsApp. Biasanya hanya ada satu data yang perlu dicek ulang, bukan dana yang hilang.':
      'If it has been more than a working day, resend your transfer proof via WhatsApp. Usually one detail simply needs rechecking — the money is not lost.',
    'Bagaimana dana disalurkan dan dilaporkan?':
      'How are funds distributed and reported?',
    'Setiap penyaluran dicatat per program bersama tanggal, tujuan, jumlah penerima manfaat, narasi singkat, dan dokumentasi foto atau PDF.':
      'Every distribution is recorded per program with the date, purpose, number of beneficiaries, a short narrative, and photo or PDF documentation.',
    'Catatan itu terbuka di halaman program dan halaman Laporan & Transparansi, jadi kamu bisa membandingkan dana yang masuk dengan dana yang sudah keluar untuk program yang sama.':
      'Those records are open on the program page and the Reports & Transparency page, so you can compare money in against money out for the same program.',
    'Apakah tersedia laporan penggunaan dana?':
      'Are there reports on how funds are used?',
    'Tersedia. Halaman Laporan & Transparansi merangkum dana terkumpul, total penyaluran, dan saldo yang belum tersalurkan untuk setiap program.':
      'Yes. The Reports & Transparency page summarizes funds raised, total distributed, and the undistributed balance for each program.',
    'Untuk laporan dampak yang lebih rinci — dokumentasi lapangan dan rincian biaya — minta lewat email, atau buka tautan arsip yang kami tempel pada program tertentu.':
      'For a more detailed impact report — field documentation and a cost breakdown — request it by email, or open the archive link we attach to certain programs.',
    'Apakah data saya aman?':
      'Is my data safe?',
    'Yang tampil ke publik hanya nama donatur, nominal, dan tanggal. Nomor telepon, email, dan bukti transfer tidak pernah ditampilkan di halaman mana pun.':
      'Only the donor name, amount, and date appear publicly. Phone numbers, emails, and transfer proofs are never shown on any page.',
    'Data kontak dipakai untuk verifikasi dan komunikasi seputar donasimu, tidak dijual atau dibagikan. Rincian lengkapnya ada di Kebijakan Privasi.':
      'Contact data is used for verification and for messages about your donation; it is not sold or shared. The full details are in the Privacy Policy.',
    'Bagaimana jika saya ingin membatalkan donasi?':
      'What if I want to cancel a donation?',
    'Hubungi kami lewat WhatsApp atau email selama dana belum disalurkan. Kami akan mengecek status donasi dan menjelaskan langkah berikutnya sesuai Syarat & Ketentuan.':
      'Contact us via WhatsApp or email while the funds have not yet been distributed. We will check the donation status and explain the next steps under the Terms & Conditions.',
    'Kalau dana sudah sampai ke penerima manfaat, donasi tidak bisa ditarik kembali. Batas ini kami tulis di bagian Pengembalian dana supaya jelas sejak awal.':
      'Once the funds have reached the beneficiaries, a donation cannot be taken back. We state that limit in the Refunds section so it is clear from the start.',
    'Apakah ada donasi otomatis bulanan?':
      'Is there an automatic monthly donation?',
    'Belum ada. Setiap donasi saat ini adalah transaksi sekali jalan yang kamu mulai sendiri, tanpa penarikan berulang.':
      'Not yet. Every donation today is a one-off transaction that you start yourself, with no recurring charge.',
    'Kalau kamu ingin mendukung rutin, simpan tautan programnya dan ulangi nominal yang sama tiap bulan. Donasinya tercatat terpisah dan tetap muncul di laporan.':
      'If you want to support us regularly, save the program link and repeat the same amount each month. Each gift is recorded separately and still shows up in the reports.',
    'Bagaimana cara memastikan ini situs resmi?':
      'How do I make sure this is the official site?',
    'Situs resmi kami hanya www.kita-sesama.com. Alamat itu juga yang kami pakai di media sosial resmi dan pada tanda tangan email balasan.':
      'Our only official site is www.kita-sesama.com. That is also the address we use on official social media and in the signature of our reply emails.',
    'Laporkan tautan, nomor, atau rekening lain yang mengatasnamakan DariKitaUntukSesama ke hello@kita-sesama.com. Kami tidak pernah meminta kata sandi maupun kode OTP.':
      'Report any other link, number, or account using the DariKitaUntukSesama name to hello@kita-sesama.com. We never ask for your password or an OTP code.',
    'Ringkasan singkat':
      'In short',
    'Kebijakan ini menjelaskan data apa yang kami catat saat kamu membuka www.kita-sesama.com atau berdonasi, untuk apa data itu dipakai, dan bagaimana kamu bisa mengelolanya. Isinya sengaja ditulis dengan bahasa sehari-hari supaya mudah dipahami tanpa harus menebak makna istilah hukum.':
      'This policy explains what we record when you open www.kita-sesama.com or make a donation, what that data is used for, and how you can manage it. It is written in everyday language on purpose, so you never have to guess what a legal term means.',
    'Yang kami kumpulkan: nomor WhatsApp, nama (boleh dikosongkan), nominal, program tujuan, tanggal, serta pesan dan bukti transfer yang kamu kirim.':
      'What we collect: your WhatsApp number, name (you may leave it blank), the amount, the chosen program, the date, plus any message and transfer proof you send.',
    'Nomor WhatsApp: diminta di formulir donasi supaya admin bisa mengonfirmasi pembayaranmu. Nomornya hanya dibaca akun admin, tidak pernah tampil di halaman publik, dan tidak dipakai untuk promosi.':
      'WhatsApp number: requested on the donation form so our team can confirm your payment. Only an admin account can read it, it never appears on a public page, and we do not use it for promotion.',
    'Yang kami pakai: mencatat donasi, memverifikasi pembayaran, menyusun laporan, dan menjawab pertanyaanmu.':
      'What we use it for: recording donations, verifying payments, preparing reports, and answering your questions.',
    'Yang tidak kami lakukan: menjual data, menayangkan iklan pihak ketiga, dan meminta kata sandi atau kode OTP.':
      'What we never do: sell data, run third-party advertising, or ask for your password or an OTP code.',
    'Data yang kami kumpulkan':
      'Data we collect',
    'Kami hanya meminta keterangan yang benar-benar dibutuhkan supaya sebuah donasi bisa tercatat dan dipertanggungjawabkan.':
      'We only ask for details a donation genuinely needs in order to be recorded and accounted for.',
    'Data donasi: nama donatur (boleh dikosongkan), nominal, program tujuan, dan tanggal donasi.':
      'Donation data: donor name (optional), amount, chosen program, and donation date.',
    'Data komunikasi: pesan, bukti transfer, serta nomor atau email yang kamu pakai saat menghubungi admin.':
      'Communication data: messages, transfer proofs, and the phone number or email you use to reach an admin.',
    'Data akun: jika kamu masuk dengan Google, kami menerima nama, alamat email, dan foto profil dari Google.':
      'Account data: if you sign in with Google, we receive your name, email address, and profile photo from Google.',
    'Data teknis: halaman yang dibuka, jenis peramban, dan perkiraan wilayah, bila analitik sedang aktif.':
      'Technical data: pages opened, browser type, and approximate region, when analytics is active.',
    'Kami tidak pernah meminta nomor kartu, kata sandi rekening, atau kode OTP. Kalau ada pihak yang memintanya atas nama kami, itu penipuan dan tolong laporkan.':
      'We never ask for card numbers, bank account passwords, or OTP codes. If anyone requests those using our name, it is a scam — please report it.',
    'Cara kami menggunakan data':
      'How we use data',
    'Setiap keterangan yang masuk dipakai untuk tiga keperluan: memproses donasi, menampilkannya di laporan, dan berkomunikasi kembali dengan kamu.':
      'Everything that comes in is used for three purposes: processing the donation, showing it in reports, and getting back to you.',
    'Nomor atau email kamu dipakai untuk keperluan itu saja, misalnya mengonfirmasi donasi yang belum terverifikasi atau menjawab pertanyaan. Kami tidak menambahkannya ke daftar promosi dan tidak mengirim pesan berantai.':
      'Your phone number or email is used only for that, for example to confirm a donation that is still unverified or to answer a question. We do not add you to marketing lists and we do not send blast messages.',
    'Yang tampil ke publik':
      'What appears publicly',
    'Dinding donatur hanya memuat nama, nominal, dan tanggal donasi yang sudah disetujui. Nama yang dikosongkan otomatis tampil sebagai “Teman Baik”.':
      'The donor wall only lists the name, amount, and date of approved donations. A blank name is shown automatically as “Teman Baik”.',
    'Nomor telepon, alamat email, tangkapan layar bukti transfer, dan identitas penerima manfaat tidak pernah ditampilkan di halaman publik. Dokumentasi penyaluran hanya memuat foto kegiatan dan ringkasan biaya.':
      'Phone numbers, email addresses, screenshots of transfer proofs, and beneficiary identities are never shown on public pages. Distribution documentation only contains activity photos and a cost summary.',
    'Layanan yang kami pakai':
      'Services we rely on',
    'Situs ini dijalankan bersama beberapa layanan pihak ketiga. Masing-masing hanya menerima data yang dibutuhkan untuk perannya.':
      'This site runs on a few third-party services. Each one only receives the data needed for its role.',
    'Vercel dan Cloudflare: menyajikan situs dan menjaga lalu lintas tetap aman.':
      'Vercel and Cloudflare: serve the site and keep traffic safe.',
    'Supabase: menyimpan data donasi, program, dan laporan.':
      'Supabase: stores donation, program, and report data.',
    'Midtrans: memproses QRIS, e-wallet, dan kartu debit saat metode itu sudah dibuka.':
      'Midtrans: processes QRIS, e-wallet, and debit card payments once those methods are open.',
    'Google: masuk dengan akun Google serta analitik kunjungan.':
      'Google: sign-in with a Google account and visit analytics.',
    'WhatsApp dan email: jalur komunikasi antara kamu dan admin.':
      'WhatsApp and email: the communication channel between you and an admin.',
    'Penyedia tersebut bisa memproses data di luar Indonesia, misalnya di Singapura, mengikuti kebijakan masing-masing layanan.':
      'These providers may process data outside Indonesia, for example in Singapore, under their own policies.',
    'Penyimpanan dan keamanan':
      'Storage and security',
    'Data disimpan di basis data dengan kontrol akses. Pengunjung hanya bisa membaca donasi yang sudah disetujui, sedangkan perubahan dilakukan dari dashboard admin setelah masuk.':
      'Data sits in a database with access controls. Visitors can only read donations that have been approved, while changes happen from the admin dashboard after signing in.',
    'Kata sandi admin disimpan sebagai hash, sesi dashboard bisa dicabut kapan saja, dan dokumen pendukung penyaluran hanya dapat diunggah oleh admin. Tidak ada sistem yang sepenuhnya bebas risiko, karena itu kami membatasi data yang dikumpulkan sedari awal.':
      'Admin passwords are stored as hashes, dashboard sessions can be revoked at any time, and distribution supporting documents can only be uploaded by an admin. No system is entirely risk-free, which is why we limit what we collect in the first place.',
    'Berapa lama data disimpan':
      'How long we keep data',
    'Catatan donasi dan laporan kami simpan selama yayasan wajib memegang riwayat keuangannya, mengikuti aturan pembukuan dan pemeriksaan.':
      'Donation records and reports are kept for as long as the foundation must hold its financial history, following bookkeeping and audit rules.',
    'Pesan serta bukti transfer yang sudah selesai diverifikasi dihapus bila tidak lagi dibutuhkan, kecuali masih diperlukan untuk pemeriksaan atau permintaan resmi.':
      'Messages and transfer proofs that have finished verification are deleted once they are no longer needed, unless they are still required for an audit or an official request.',
    'Cookie dan penyimpanan lokal':
      'Cookies and local storage',
    'Situs ini tidak memasang cookie iklan. Yang dipakai hanyalah penyimpanan lokal di peramban untuk mengingat pilihan bahasa ID atau EN, plus sesi admin di perangkat pengelola.':
      'This site sets no advertising cookies. The only thing stored locally in your browser is your language choice (ID or EN), plus the admin session on the operator’s device.',
    'Kamu bisa menghapusnya kapan saja lewat pengaturan peramban. Menghapus pilihan bahasa tidak menghapus catatan donasi kamu.':
      'You can clear it at any time through your browser settings. Deleting the language choice does not delete your donation records.',
    'Donasi yang menyangkut anak':
      'Donations involving children',
    'Sebagian program kami menyasar penerima manfaat anak. Yang kami publikasikan adalah kegiatan dan hasilnya, bukan identitas anak: tanpa nama lengkap, alamat, nama sekolah, atau wajah yang bisa ditelusuri ke seseorang.':
      'Some of our programs serve child beneficiaries. What we publish is the activity and its result, not a child’s identity: no full name, address, school, or face that could be traced back to a person.',
    'Situs ini ditujukan untuk dewasa. Jika kamu berusia di bawah 17 tahun, berdonasilah dengan sepengetahuan orang tua atau wali.':
      'This site is intended for adults. If you are under 17, please donate with a parent or guardian’s knowledge.',
    'Hak kamu':
      'Your rights',
    'Kamu bisa mengajukan permintaan berikut melalui hello@kita-sesama.com atau WhatsApp +62 877 2054 6507.':
      'You can submit the following requests through hello@kita-sesama.com or WhatsApp +62 877 2054 6507.',
    'Melihat data apa saja yang kami simpan tentang kamu.':
      'See what data we hold about you.',
    'Meminta salinan catatan donasimu.':
      'Request a copy of your donation record.',
    'Memperbaiki nama, nominal, atau tanggal yang keliru.':
      'Correct a wrong name, amount, or date.',
    'Menghapus data pribadimu sepanjang tidak bertentangan dengan kewajiban pembukuan.':
      'Delete your personal data as long as that does not conflict with bookkeeping duties.',
    'Menarik persetujuan, misalnya tidak lagi dihubungi lewat nomor tertentu.':
      'Withdraw consent, for example by asking not to be contacted on a certain number.',
    'Sebelum memproses permintaan, kami memastikan dulu bahwa pemintanya benar pemilik data, biasanya dengan mencocokkan nomor atau email yang dipakai saat berdonasi.':
      'Before processing a request, we first make sure the requester really owns the data, usually by matching the number or email used when donating.',
    'Perubahan kebijakan':
      'Policy changes',
    'Kebijakan ini bisa berubah saat layanan kami bertambah — misalnya ketika metode pembayaran baru dibuka — atau saat aturan perlindungan data pribadi diperbarui.':
      'This policy can change as our services grow — for instance when a new payment method is opened — or when personal data protection rules are updated.',
    'Perubahan selalu tampil di halaman ini beserta tanggalnya. Versi ini berlaku sejak Desember 2026.':
      'Changes always appear on this page with their date. This version applies from December 2026.',
    'Ada pertanyaan tentang data pribadimu? Hubungi kami untuk meminta salinan, koreksi, atau penghapusan data.':
      'Questions about your personal data? Contact us to request a copy, correction, or deletion.',
    'Ada hal yang perlu diklarifikasi sebelum berdonasi? Hubungi kami lebih dulu.':
      'Anything you need clarified before donating? Contact us first.',
    'Penerimaan ketentuan':
      'Acceptance of terms',
    'Syarat & Ketentuan ini adalah kesepakatan antara kamu sebagai pengguna dan Yayasan DariKitaUntukSesama sebagai pengelola situs www.kita-sesama.com. Dengan membuka situs, berdonasi, atau mengisi data, kamu dianggap sudah membaca dan menyetujuinya bersama Kebijakan Privasi.':
      'These Terms & Conditions are an agreement between you as a user and Yayasan DariKitaUntukSesama as the operator of www.kita-sesama.com. By opening the site, donating, or submitting data, you are deemed to have read and accepted them together with the Privacy Policy.',
    'Jika ada bagian yang tidak kamu setujui, jangan lanjutkan transaksi dan hubungi kami lewat email. Menanyakan isi ketentuan tidak berarti kamu menyetujuinya, dan kami senang menjelaskannya lebih dulu.':
      'If you disagree with any part, do not proceed with a transaction and email us instead. Asking about a clause does not mean you accept it, and we are happy to explain first.',
    'Definisi singkat':
      'Short definitions',
    'Agar tidak ada istilah yang ambigu, berikut arti kata yang dipakai berulang di halaman ini dan di halaman laporan.':
      'So that no term is ambiguous, here are the words used repeatedly on this page and on the reports page.',
    'Donatur: orang atau badan yang menyerahkan dana melalui situs.':
      'Donor: a person or entity that gives funds through the site.',
    'Program: kegiatan penggalangan dana yang punya tujuan, target, jangka waktu, dan penerima manfaat yang jelas.':
      'Program: a fundraising activity with a clear purpose, target, timeframe, and beneficiaries.',
    'Penyaluran: penyerahan dana yang terkumpul kepada penerima manfaat atau mitra pelaksana.':
      'Distribution: handing the collected funds over to beneficiaries or implementing partners.',
    'Laporan: catatan publik berisi penggunaan dana, dokumentasi, dan tanggal penyaluran.':
      'Report: a public record of how funds were used, with documentation and distribution dates.',
    'Data pribadi: keterangan tentang dirimu yang kamu isi saat berdonasi, seperti nama, kontak, dan nominal.':
      'Personal data: the information you fill in when donating, such as name, contact, and amount.',
    'Sifat donasi':
      'Nature of donations',
    'Donasi bersifat sukarela dan menjadi hak yayasan untuk dikelola sesuai program yang kamu pilih. Donasi bukan pembelian, bukan simpanan, dan bukan investasi — tidak ada barang, bunga, atau bagi hasil yang kamu terima sebagai imbalan.':
      'A donation is voluntary and becomes the foundation’s to manage according to the program you chose. It is not a purchase, a deposit, or an investment — you receive no goods, interest, or profit share in return.',
    'Donatur tidak memperoleh kepemilikan atas aset program. Nama dan nominal donasi ditampilkan di halaman laporan sebagai bentuk keterbukaan, kecuali kamu meminta ditulis sebagai anonim.':
      'Donors gain no ownership of program assets. Names and amounts appear on the reports page as a form of openness, unless you ask to be listed anonymously.',
    'Pembayaran dan verifikasi':
      'Payment and verification',
    'Saat ini pembayaran dilakukan manual: transfer ke GoPay resmi yang tertera di situs, lalu dikonfirmasi melalui WhatsApp. Donasi baru tercatat setelah admin mencocokkan bukti transfer dengan data yang kamu kirim.':
      'Payments are currently made manually: transfer to the official GoPay number shown on the site, then confirm via WhatsApp. A donation is only recorded once an admin matches the proof of transfer with the data you sent.',
    'Setelah pembayaran otomatis aktif, transaksi kartu dan QRIS diproses di halaman pembayaran penyedia pembayaran dan tercatat tanpa konfirmasi manual. Nomor rekening, QRIS, atau tautan di luar yang tertera di situs ini bukan bagian dari layanan kami.':
      'Once automatic payment is live, card and QRIS transactions are processed on the payment provider’s page and recorded without manual confirmation. Any account number, QRIS, or link other than the ones shown here is not part of our service.',
    'Nominal dan target program':
      'Amounts and program targets',
    'Target dana pada setiap program adalah perkiraan kebutuhan di lapangan, bukan janji jumlah penerima manfaat. Donasi dengan nominal berapa pun masuk ke pos program yang sama dan diperlakukan sama.':
      'A program’s funding target is an estimate of field needs, not a promise about the number of beneficiaries. Donations of any amount go into the same program budget and are treated the same way.',
    'Jika dana terkumpul melebihi target, kelebihannya dialihkan ke program sejenis atau kebutuhan mendesak lain. Pengalihan itu selalu kami tulis di laporan supaya publik bisa memeriksa.':
      'If funds exceed the target, the surplus is redirected to a similar program or another urgent need. We always note the redirection in the report so the public can check it.',
    'Pengembalian dana':
      'Refunds',
    'Kamu dapat meminta pengembalian dana selama dana belum disalurkan, atau bila terjadi kesalahan transfer seperti nominal dan tujuan yang tidak sesuai.':
      'You may request a refund while the funds have not been distributed, or if a transfer error occurred, such as a wrong amount or destination.',
    'Ajukan lewat email hello@kita-sesama.com atau WhatsApp resmi dengan melampirkan bukti transfer dan nama donatur.':
      'Submit the request by email to hello@kita-sesama.com or via the official WhatsApp, attaching the proof of transfer and the donor’s name.',
    'Dana yang sudah sampai ke penerima manfaat tidak dapat ditarik kembali.':
      'Funds already received by beneficiaries cannot be reclaimed.',
    'Pengembalian dikirim ke sumber dana asal, dan perkembangannya kami kabari sampai tuntas.':
      'Refunds go back to the original funding source, and we keep you updated until it is settled.',
    'Penyaluran dan pelaporan':
      'Distribution and reporting',
    'Penyaluran dilakukan bersama relawan atau mitra lokal, didokumentasikan lewat foto dan catatan pengeluaran, lalu dipublikasikan di halaman program dan halaman Laporan.':
      'Distribution is carried out with volunteers or local partners, documented with photos and expense records, then published on the program page and the Reports page.',
    'Program yang masih berjalan ditandai jelas agar pembaca tahu datanya belum final. Kami tidak menerbitkan angka penyaluran yang belum ada bukti penerimaannya.':
      'Ongoing programs are clearly marked so readers know the data is not final. We never publish distribution figures without proof of receipt.',
    'Konten dan kekayaan intelektual':
      'Content and intellectual property',
    'Nama, logo, teks, dan foto di situs ini milik DariKitaUntukSesama atau pihak yang sudah memberi izin pakai. Foto penerima manfaat kami tayangkan atas persetujuan, dan bisa kami turunkan bila yang bersangkutan memintanya.':
      'The name, logo, text, and photos on this site belong to DariKitaUntukSesama or parties who granted permission. Beneficiary photos are published with consent and can be taken down on request.',
    'Kamu boleh membagikan tautan program selama menyebut sumbernya. Penggunaan ulang untuk komersial, untuk penggalangan dana pihak lain, atau dengan mengubah konteks foto membutuhkan izin tertulis.':
      'You may share program links as long as you credit the source. Reuse for commercial purposes, for another party’s fundraising, or with altered photo context requires written permission.',
    'Situs resmi dan penipuan':
      'Official site and fraud',
    'Situs resmi kami hanya www.kita-sesama.com. Kami tidak pernah meminta kata sandi, kode OTP, atau biaya administrasi, dan tidak menghubungi donatur dari nomor di luar yang tertera di situs.':
      'Our only official site is www.kita-sesama.com. We never ask for passwords, OTP codes, or admin fees, and we do not contact donors from numbers other than those listed on the site.',
    'Kalau kamu menemukan tautan, nomor, atau rekening lain yang mengatasnamakan kami, laporkan ke hello@kita-sesama.com supaya bisa kami periksa dan umumkan ke publik.':
      'If you find another link, number, or account using our name, report it to hello@kita-sesama.com so we can check it and warn the public.',
    'Batasan tanggung jawab':
      'Limitation of liability',
    'Situs disediakan apa adanya. Kami menjaga ketersediaan dan keakuratan catatan semampu kami, tetapi tidak bertanggung jawab atas gangguan teknis, kegagalan layanan penyedia pembayaran, atau kerugian yang berada di luar kendali kami.':
      'The site is provided as is. We do our best to keep records available and accurate, but are not liable for technical disruptions, payment-provider outages, or losses beyond our control.',
    'Kami bukan bank, lembaga investasi, maupun penasihat keuangan. Semua informasi di situs bertujuan menjelaskan program, bukan rekomendasi finansial atau hukum.':
      'We are not a bank, an investment institution, or a financial adviser. Everything on the site exists to explain the programs, not to give financial or legal advice.',
    'Perubahan ketentuan':
      'Changes to terms',
    'Ketentuan ini dapat diperbarui mengikuti kebutuhan program, metode pembayaran, dan peraturan yang berlaku, termasuk aturan perlindungan data pribadi dan aturan yayasan. Versi ini berlaku sejak Desember 2026.':
      'These terms may be updated to follow program needs, payment methods, and applicable regulations, including personal data protection and foundation rules. This version applies from December 2026.',
    'Perubahan berlaku sejak ditampilkan di halaman ini. Donasi yang sudah masuk tetap mengikuti ketentuan yang berlaku pada saat transaksi dilakukan.':
      'Changes take effect once shown on this page. Donations already made remain under the terms in force at the time of the transaction.',

    /* App shell: bilah bawah, sheet menu, pencarian */
    'Cerita': 'Story',
    'Menu': 'Menu',
    'Hubungi': 'Contact',
    'Lainnya': 'More',
    'Pilih bahasa': 'Choose language',
    'Cari program yang ingin kamu bantu': 'Search the program you want to support',
    'Cari program': 'Search programs',
    'Ketik nama program, bidang, atau kota': 'Type a program name, field, or city',
    'Program tidak ketemu. Coba kata lain, misalnya “air” atau “beasiswa”.':
      'No program found. Try another word, like “water” or “scholarship”.',
    'Akun donatur': 'Donor account',
    'Masuk dengan Google belum diaktifkan pada salinan ini.':
      'Sign in with Google is not enabled in this copy.',
    'Isi Client ID Google di js/site-config.js untuk mengaktifkan tombol ini.':
      'Add the Google Client ID in js/site-config.js to enable this button.',
    'Masuk untuk menyimpan nama donatur, melihat riwayat donasi, dan mengisi formulir secara otomatis.':
      'Sign in to save your donor name, see your donation history, and autofill the form.',
    'Google tidak bisa dihubungi. Periksa koneksi atau Client ID-nya.':
      'Google could not be reached. Check your connection or the Client ID.',
    'Atau lanjut tanpa akun': 'Or continue without an account',
    'Nama kamu': 'Your name',
    'Boleh juga “Teman Baik”': 'You can also leave it blank',
    'Lanjut': 'Continue',
    'Riwayat donasi': 'Donation history',
    'Total donasi tersimpan': 'Total donated',
    'Donasi tercatat': 'Donations recorded',
    'Belum ada donasi tersimpan di perangkat ini.': 'No donations saved on this device yet.',
    'Keluar': 'Sign out',
    'Nama dan email hanya tersimpan di perangkat kamu. Konfirmasi pembayaran tetap lewat WhatsApp.':
      'Your name and email are only stored on your device. Payment confirmation still goes through WhatsApp.',

    /* Beranda mobile: sorotan, dampak, bidang, program, mitra, ajakan */
    'Kebaikan Kecil, Perubahan Besar': 'Small Kindness, Big Change',
    'Untuk Mereka yang': 'For Those Who Are',
    'Sedang Berjuang': 'Going Through Hard Times',
    'Donasimu disalurkan ke program pendidikan, kesehatan, air bersih, dan kemanusiaan — dengan laporan yang bisa kamu cek.':
      'Your donation goes to education, health, clean water, and humanitarian programs — with reports you can check.',
    'Seribu Harapan': 'A Thousand Hopes',
    'Hadirkan rasa aman bagi anak-anak dan keluarga yang sedang melewati masa sulit.':
      'Bring a sense of safety to children and families going through a difficult time.',
    'Berbuat Lebih': 'Do More',
    'Lihat program': 'View programs',
    'Lihat laporan': 'View reports',
    'Salurkan sesuai kepedulianmu': 'Give to what you care about',
    'Semua': 'All',
    'Air Bersih': 'Clean Water',
    'Butuh segera': 'Needed now',
    'Penggalangan Mendesak': 'Urgent appeals',
    'Kebaikan Berkelanjutan': 'Kindness that keeps going',
    'Semua program yang berjalan': 'Every program running now',
    'Setiap program dibuka dengan target dan cerita yang jelas, dicatat per program, lalu ditutup dengan laporan penyaluran.':
      'Every program opens with a clear target and story, is recorded per program, and closes with a distribution report.',
    'Belum ada program yang dibuka saat ini. Silakan cek lagi nanti.':
      'No program is open right now. Please check back later.',
    'Belum ada program pada kategori ini. Silakan pilih bidang lain.':
      'No programs in this category yet. Please pick another field.',
    'Mulai dari saat ini': 'Start from right now',
    'Rp 10.000 yang #TemanBaik hari ini titipkan, kami pertanggungjawabkan dengan bijaksana. Setiap rupiah tercatat dan terlaporkan.':
      'The Rp 10,000 you entrust today as #TemanBaik, we account for wisely. Every rupiah is recorded and reported.',
    'Kami menjaga titipan kebaikan masyarakat supaya dikelola secara amanah dan terukur, lalu tumbuh jadi program kolaboratif yang berdampak panjang — dari lingkungan terdekat hingga lintas negara.':
      'We safeguard what people entrust to us, managing it honestly and measurably until it grows into collaborative programs with lasting impact — from our immediate surroundings to beyond borders.',
    'Kita-Sesama berkomitmen menerapkan Sistem Manajemen Anti Penyuapan sehingga tidak membolehkan segala bentuk penyuapan dan gratifikasi, serta tidak akan mendukung atau menyediakan dana/material untuk individu maupun organisasi yang dikenal menganjurkan, mendukung, atau terlibat dalam aktivitas melanggar hukum, kekerasan, pencucian uang ataupun terorisme.':
      'Kita-Sesama is committed to an Anti-Bribery Management System: no form of bribery or gratification is permitted, and we will not support or fund any individual or organisation known to advocate, support, or take part in unlawful activity, violence, money laundering, or terrorism.',
    'Privasi': 'Privacy',
    'Syarat': 'Terms',
  };

  const PLACEHOLDERS = {
    'Nominal lain': 'Other amount',
    'Nama kamu atau Teman Baik': 'Your name or “Teman Baik”',
    'Tulis pesan atau doa baik untuk program ini': 'Write a kind message or prayer for this program',
    'Ketik nama program, bidang, atau kota': 'Type a program name, field, or city',
  };

  const ARIA = {
    'DariKitaUntukSesama — kembali ke beranda': 'DariKitaUntukSesama — back to home',
    'Navigasi utama': 'Main navigation',
    'Buka menu navigasi': 'Open navigation menu',
    'Tutup menu navigasi': 'Close navigation menu',
    'Sorotan kebaikan': 'Kindness highlights',
    'Pilih sorotan': 'Choose a highlight',
    'Filter kategori program': 'Filter programs by category',
    'Komitmen kami': 'Our commitments',
    'Pilih nominal donasi': 'Choose a donation amount',
    'Bagian program': 'Program sections',
    'Nominal donasi lain': 'Other donation amount',
    'Tutup formulir donasi': 'Close donation form',
    'Metode pembayaran yang didukung': 'Supported payment methods',
    'Bidang program': 'Program areas',
    'Pilih bidang program': 'Choose a program field',
    'Nama kamu atau Teman Baik': 'Your name or “Teman Baik”',
    'Akun donatur': 'Donor account',
    'Menu navigasi samping': 'Side navigation menu',
    'Hasil pencarian program': 'Program search results',
    'Daftar program donasi': 'Donation program list',
    'Filter bidang program': 'Filter programs by field',
    'Cari program': 'Search programs',
    'Lihat program': 'View programs',
    'Lihat laporan': 'View reports',
    'Tentang kami': 'About us',
  };

  const DYN = {
    donors: ['{n} donatur', '{n} donors'],
    toGridView: ['Ganti ke tampilan kotak', 'Switch to grid view'],
    toListView: ['Ganti ke tampilan daftar', 'Switch to list view'],
    daysLeft: ['{n} hari lagi', '{n} days left'],
    noDeadline: ['Tanpa batas waktu', 'No deadline'],
    finished: ['Program selesai', 'Program completed'],
    fundedFrom: ['{n}% dari {target}', '{n}% of {target}'],
    progressAria: ['Progres donasi {title}', 'Donation progress: {title}'],
    collected: ['Terkumpul', 'Raised'],
    defaultCampaign: ['Program pilihan', 'Selected program'],
    copyGopay: ['Salin nomor GoPay', 'Copy GoPay number'],
    copied: ['Nomor tersalin', 'Number copied'],
    minAmount: ['Masukkan nominal donasi minimal Rp 1.000.', 'Please enter a donation of at least Rp 1,000.'],
    waRequired: ['Nomor WhatsApp wajib diisi.', 'Your WhatsApp number is required.'],
    waInvalid: ['Nomor WhatsApp tidak valid. Contoh: 081234567890.', 'That WhatsApp number is not valid. Example: 081234567890.'],
    payNoteManual: ['Pembayaran manual melalui GoPay, lalu konfirmasi lewat WhatsApp.', 'Pay manually via GoPay, then confirm through WhatsApp.'],
    payNoteQris: ['Pilih metode pembayaran yang tersedia.', 'Choose from the payment methods shown below.'],
    qrisFor: ['untuk {campaign}', 'for {campaign}'],
    payNoteBoth: ['Bayar online lewat QRIS, e-wallet, virtual account, atau kartu — atau transfer GoPay lalu konfirmasi WhatsApp.', 'Pay online with QRIS, e-wallet, virtual account, or card — or transfer via GoPay and confirm on WhatsApp.'],
    snapPay: ['Bayar sekarang (QRIS / e-wallet / VA / kartu)', 'Pay now (QRIS / e-wallet / VA / card)'],
    snapPaying: ['Membuka pembayaran…', 'Opening payment…'],
    snapDone: ['Pembayaran selesai', 'Payment finished'],
    snapNote: [
      'Transaksi diproses Midtrans. Catatan pembayaran baru tampil di dinding donatur setelah admin mengesahkannya.',
      'The transaction is processed by Midtrans. It appears on the donor wall only after the admin confirms it.',
    ],
    snapChecking: ['Menunggu konfirmasi dari Midtrans…', 'Waiting for Midtrans confirmation…'],
    snapPaid: ['Pembayaran diterima. Terima kasih! Donasimu masuk antrean verifikasi admin sebelum ditampilkan.', 'Payment received. Thank you! Your donation is queued for admin verification before it is shown.'],
    snapPending: ['Pembayaran tercatat dan masih diproses. Setelah lunas, admin mengesahkannya lalu donasimu tampil.', 'Payment recorded and still processing. Once settled the admin confirms it and your donation appears.'],
    snapFailed: ['Pembayaran tidak bisa dibuka. Coba lagi atau pakai jalur manual di bawah.', 'Payment could not be opened. Try again or use the manual option below.'],
    snapNoChannel: ['Bayar online tersedia mulai nominal Rp 10.000. Silakan pakai jalur manual.', 'Online payment starts at Rp 10,000. Please use the manual option.'],
    share: ['Bagikan', 'Share'],
    shareCopied: ['Tautan tersalin', 'Link copied'],
    navOpen: ['Buka menu navigasi', 'Open navigation menu'],
    navClose: ['Tutup menu navigasi', 'Close navigation menu'],
    updateOpened: ['Program dibuka', 'Program opened'],
    updateOpenedText: [
      'Program dibuka dengan target {target} untuk {excerpt}',
      'The program opened with a goal of {target} for {excerpt}',
    ],
    updateSummary: ['Ringkasan donasi', 'Donation summary'],
    updateAuto: ['Diperbarui otomatis', 'Updated automatically'],
    updateSummaryText: [
      'Hingga saat ini, {donors} donatur telah berdonasi dan terkumpul {raised} ({percent}% dari target). Setiap donasi diverifikasi admin sebelum dicatat.',
      'So far, {donors} donors have given and {raised} has been raised ({percent}% of the goal). Every donation is verified by an admin before it is recorded.',
    ],
    reportActive: ['Berjalan', 'Active'],
    reportDone: ['Selesai', 'Completed'],
    reportView: ['Lihat program', 'View program'],
    reportEmpty: ['Belum ada program yang dipublikasikan saat ini.', 'No programs are published yet.'],
    reportError: [
      'Laporan sedang tidak dapat dimuat. Periksa koneksi lalu muat ulang halaman.',
      'The report could not be loaded. Check your connection and reload the page.',
    ],
    donorWallMeta: ['{total} donasi tercatat', '{total} donations recorded'],
    donorMore: ['Muat lebih banyak', 'Load more'],
    beneficiaries: ['{n} penerima manfaat', '{n} beneficiaries'],
    payoutPlanned: ['Direncanakan', 'Planned'],
    payoutItemFallback: ['Penyaluran dana program', 'Program fund distribution'],
    payoutDocTitle: ['Dokumentasi penyaluran', 'Distribution documentation'],
    payoutDocPhotoAlt: ['Foto dokumentasi penyaluran', 'Distribution documentation photo'],
    payoutDocPdf: ['Dokumen PDF', 'PDF document'],
    recapRaised: ['Terkumpul', 'Raised'],
    recapDisbursed: ['Disalurkan', 'Distributed'],
    recapBalance: ['Saldo', 'Balance'],
    recapDonorMeta: ['{count} donasi', '{count} donations'],
    recapPayoutMeta: ['{date} \u00B7 {campaign}', '{date} \u00B7 {campaign}'],
    showAllPrograms: ['Tampilkan semua program', 'Show all programs'],
    showFewerPrograms: ['Tampilkan lebih sedikit', 'Show fewer'],
    donatur: ['donatur', 'donors'],
    urgentFlag: ['Mendesak', 'Urgent'],
    categoryShowing: ['Menampilkan program {cat}', 'Showing {cat} programs'],
    clearCategory: ['lihat semua kategori', 'view all categories'],
    searchFixed: [
      'Mungkin maksudmu “{word}”. Ini program yang paling dekat dengan kata itu.',
      'Did you mean “{word}”? These are the closest programs.',
    ],
    searchFallback: [
      'Kata itu belum cocok dengan program mana pun. Ini program yang sedang diprioritaskan.',
      'That word does not match any program yet. Here are the ones being prioritized.',
    ],
  };

  const CATEGORY_EN = {
    pendidikan: 'Education',
    kesehatan: 'Health',
    lingkungan: 'Environment',
    air: 'Clean Water',
    sembako: 'Food Aid',
    kemanusiaan: 'Humanitarian',
  };

  const META = {
    '/': {
      en: {
        title: 'DariKitaUntukSesama — Protecting Humanity, Nurturing Life',
        description: 'A transparent donation platform for education, health, environment, food, and clean water programs in Indonesia.',
      },
    },
    '/about': {
      en: {
        title: 'Foundation Profile — DariKitaUntukSesama',
        description: 'Profile, vision, and governance of DariKitaUntukSesama: a legally established foundation running social programs with open records and reporting.',
      },
    },
    '/program': {
      en: {
        title: 'Program Story — DariKitaUntukSesama',
        description: 'Read the full story, latest updates, and funding report of a DariKitaUntukSesama program.',
      },
    },
    '/laporan': {
      en: {
        title: 'Reports & Transparency — DariKitaUntukSesama',
        description: 'Per-program funding report for DariKitaUntukSesama: funds raised, donors, progress, and distribution commitments open to anyone.',
      },
    },
    '/faq': {
      en: {
        title: 'Frequently Asked Questions — DariKitaUntukSesama',
        description: 'Short answers about how to donate, distribution transparency, and data security at DariKitaUntukSesama.',
      },
    },
    '/kebijakan-privasi': {
      en: {
        title: 'Privacy Policy — DariKitaUntukSesama',
        description: 'How DariKitaUntukSesama handles the data you provide when donating and visiting this site.',
      },
    },
    '/syarat-ketentuan': {
      en: {
        title: 'Terms & Conditions — DariKitaUntukSesama',
        description: 'Terms that apply when you use the DariKitaUntukSesama website and donation services.',
      },
    },
  };

  const textOriginal = new Map();

  const t = (key, vars = {}) => {
    const pair = DYN[key];
    if (!pair) return key;
    let value = pair[lang === 'en' ? 1 : 0];
    Object.keys(vars).forEach((k) => {
      value = value.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
    });
    return value;
  };

  const category = (value) => (lang === 'en' ? CATEGORY_EN[value] || 'Humanitarian' : null);

  const daysLeft = (deadline) => {
    if (!deadline) return '';
    const end = new Date(`${deadline}T23:59:59+07:00`).getTime();
    if (Number.isNaN(end)) return '';
    const diff = Math.ceil((end - Date.now()) / (24 * 3600 * 1000));
    if (diff <= 0) return t('finished');
    return t('daysLeft', { n: diff });
  };

  /* Tanda kutip di awal/akhir tetap dipertahankan saat teks diterjemahkan. */
  const quoteless = (value) => value.replace(/^[“”‘’"']+/, '').replace(/[“”‘’"']+$/, '');

  const translateText = (node) => {
    const raw = node.nodeValue;
    if (!raw) return;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const bare = quoteless(trimmed);
    const key = PHRASES[trimmed] ? trimmed : (PHRASES[bare] ? bare : null);
    if (!key) return;
    const value = PHRASES[key];
    if (!textOriginal.has(node)) textOriginal.set(node, raw);
    const lead = raw.slice(0, raw.indexOf(key));
    const tail = raw.slice(raw.indexOf(key) + key.length);
    node.nodeValue = lead + value + tail;
  };

  const translateAttrs = (el) => {
    if (!el.__i18nOrig) el.__i18nOrig = {};
    ['placeholder', 'aria-label', 'title'].forEach((attr) => {
      if (!el.hasAttribute(attr)) return;
      const current = el.getAttribute(attr);
      const map = attr === 'placeholder' ? PLACEHOLDERS : attr === 'aria-label' ? ARIA : {};
      const value = map[current];
      if (!value) return;
      if (!(attr in el.__i18nOrig)) el.__i18nOrig[attr] = current;
      el.setAttribute(attr, value);
    });
  };

  const walk = (callback, root = document.body) => {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node = walker.nextNode();
    while (node) {
      const parent = node.parentElement;
      if (parent && !parent.closest('script, style, svg, .brand-text, #gopayNumber, .paybox-number')) {
        nodes.push(node);
      }
      node = walker.nextNode();
    }
    nodes.forEach(callback);
  };

  const applyAll = () => {
    if (lang !== 'en') return;
    walk(translateText);
    document.querySelectorAll('[placeholder], [aria-label], [title]').forEach(translateAttrs);
  };

  const revertAll = () => {
    textOriginal.forEach((value, node) => { node.nodeValue = value; });
    textOriginal.clear();
    document.querySelectorAll('[placeholder], [aria-label], [title]').forEach((el) => {
      if (!el.__i18nOrig) return;
      Object.keys(el.__i18nOrig).forEach((attr) => el.setAttribute(attr, el.__i18nOrig[attr]));
      el.__i18nOrig = {};
    });
  };

  const metaOriginal = {
    title: document.title,
    description: (document.querySelector('meta[name="description"]') || {}).content || '',
  };

  const applyMeta = () => {
    const detail = document.getElementById('detailContent');
    if (detail && !detail.hidden) return;
    const path = window.location.pathname
      .replace(/\/index(\.html)?$/, '')
      .replace(/\.html$/, '')
      .replace(/\/$/, '') || '/';
    const entry = META[path] || null;
    const titleEl = document.querySelector('meta[name="description"]');
    if (lang === 'en' && entry && entry.en) {
      document.title = entry.en.title;
      if (titleEl) titleEl.setAttribute('content', entry.en.description);
    } else {
      if (metaOriginal.title) document.title = metaOriginal.title;
      if (titleEl && metaOriginal.description) titleEl.setAttribute('content', metaOriginal.description);
    }
  };

  const updateButtons = () => {
    document.querySelectorAll('[data-lang-set]').forEach((button) => {
      const active = button.dataset.langSet === lang;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  };

  const setLang = (next) => {
    lang = next === 'en' ? 'en' : 'id';
    try { localStorage.setItem(LANG_KEY, lang); } catch { /* storage unavailable */ }
    document.documentElement.lang = lang;
    if (lang === 'en') applyAll();
    else revertAll();
    applyMeta();
    updateButtons();
    document.dispatchEvent(new CustomEvent('dks:langchange', { detail: { lang } }));
  };

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-lang-set]');
    if (!button) return;
    event.preventDefault();
    setLang(button.dataset.langSet);
  });

  let scheduled = false;
  const observer = new MutationObserver(() => {
    if (lang !== 'en' || scheduled) return;
    scheduled = true;
    window.setTimeout(() => {
      scheduled = false;
      applyAll();
    }, 60);
  });

  window.DKI18n = { t, category, daysLeft, apply: applyAll, setLang, phrases: PHRASES, get lang() { return lang; } };

  document.documentElement.lang = lang;
  if (lang === 'en') {
    applyAll();
    applyMeta();
  }
  updateButtons();
  if ('MutationObserver' in window) observer.observe(document.body, { childList: true, subtree: true });
})();
