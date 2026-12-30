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
    'Donasi diverifikasi admin': 'Donations verified by admin',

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

    /* Partners */
    'Jaringan Kolaborasi': 'Collaboration Network',
    'Mitra yang berjalan bersama kami': 'Partners walking alongside us',
    'Perusahaan, komunitas, dan lembaga yang ikut mendukung penyaluran program.':
      'Companies, communities, and institutions that help us deliver the programs.',

    /* Transparency */
    'Transparansi & Akuntabilitas': 'Transparency & Accountability',
    'Kepercayaan dibangun dari keterbukaan': 'Trust is built on openness',
    'Donatur berhak tahu ke mana dana mengalir. Karena itu setiap donasi dicatat, diverifikasi, dan dilaporkan secara terbuka.':
      'Donors deserve to know where funds go. Every donation is recorded, verified, and reported openly.',
    'Legalitas yang jelas': 'Clear legal standing',
    'Program dikelola oleh yayasan berbadan hukum. Dokumen legalitas tersedia dan dapat ditunjukkan kepada donatur maupun calon mitra.':
      'Programs are managed by a legally established foundation. Legal documents are available to donors and prospective partners.',
    'Profil yayasan': 'Foundation profile',
    'Laporan penyaluran publik': 'Public distribution reports',
    'Setiap program memiliki catatan penerima manfaat dan bukti penyaluran yang dirangkum dalam laporan berkala dan dapat diakses siapa saja.':
      'Each program keeps beneficiary records and distribution evidence, summarized in periodic reports open to anyone.',
    'Lihat laporan dampak': 'View impact reports',
    'Donasi diverifikasi admin': 'Donations verified by admin',
    'Setiap donasi dicocokkan dengan bukti transfer sebelum dicatat. Angka pada halaman ini mencerminkan dana yang benar-benar masuk.':
      'Every donation is matched against transfer proof before it is recorded. The figures on this page reflect funds actually received.',
    'Cara berdonasi': 'How to donate',
    'Lihat laporan per program': 'View the per-program report',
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
    '(boleh dikosongkan)': '(optional)',
    'Nama kamu atau Hamba Allah': 'Your name or Anonymous',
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
    'Nama donatur ditampilkan setelah verifikasi admin. Donatur yang memilih anonim ditampilkan sebagai \u201CHamba Allah\u201D.':
      'Donor names appear after admin verification. Donors who choose to stay anonymous are shown as \u201CHamba Allah\u201D.',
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
    'Halaman ini merangkum dana terkumpul, dana yang sudah disalurkan, jumlah donatur, dan progres setiap program langsung dari catatan yayasan. Angka diperbarui otomatis setiap kali donasi diverifikasi atau penyaluran dicatat admin.':
      'This page summarizes funds raised, funds already distributed, donor counts, and each program\u2019s progress straight from the foundation\u2019s records. Figures update automatically whenever a donation is verified or a distribution is recorded by an admin.',
    'Dari donasi yang sudah diverifikasi': 'From verified donations',
    'Dari penyaluran yang tercatat': 'From recorded distributions',
    'Donatur tercatat di seluruh program': 'Donors recorded across all programs',
    'Program yang sedang berjalan': 'Programs currently running',
    'Rincian program': 'Program details',
    'Laporan per program': 'Report by program',
    'Setiap program memiliki target dan catatan donasi sendiri. Pilih program untuk melihat cerita lengkap dan status penyalurannya.':
      'Each program has its own goal and donation records. Choose a program to see its full story and distribution status.',
    'Cara kami melaporkan': 'How we report',
    'Dari donasi menjadi laporan': 'From donation to report',
    'Kami tidak menyalurkan dana tanpa catatan. Setiap tahap punya bukti, dan ringkasannya bisa dicek di halaman ini tanpa perlu mendaftar.':
      'We do not distribute funds without records. Every step has evidence, and the summary can be checked on this page without signing up.',
    'Donasi dicocokkan dengan bukti transfer sebelum dicatat.': 'Donations are matched with transfer proof before being recorded.',
    'Dana dicatat per program, tidak digabung dalam satu rekening tanpa keterangan.':
      'Funds are recorded per program, not pooled into one unexplained account.',
    'Penyaluran dilakukan bersama relawan lokal dan didokumentasikan.': 'Distribution is carried out with local volunteers and documented.',
    'Laporan penyaluran dipublikasikan setelah tahap program selesai.': 'Distribution reports are published after the program stage is complete.',
    'Program yang masih berjalan belum memiliki laporan penyaluran final. Donatur dan mitra dapat meminta salinan dokumen legalitas atau rincian laporan melalui':
      'Programs still running do not yet have a final distribution report. Donors and partners may request copies of legal documents or detailed reports via',
    'Lihat laporan': 'View report',

    /* About page */
    'Kebaikan yang tercatat, bukan sekadar janji.': 'Kindness on record, not just a promise.',
    'DariKitaUntukSesama dikelola oleh yayasan berbadan hukum yang menghubungkan kepedulian donatur dengan kebutuhan nyata di lapangan — dengan pencatatan per program dan pelaporan yang bisa diakses siapa saja.':
      'DariKitaUntukSesama is run by a legally established foundation connecting donor care with real needs on the ground — with per-program records and reports anyone can access.',
    'Dukung program yang berjalan': 'Support running programs',
    'Siapa kami': 'Who we are',
    'Yayasan yang tumbuh dari kepedulian bersama': 'A foundation grown from shared care',
    'Kami percaya perubahan besar lahir dari kebaikan kecil yang dilakukan konsisten. Karena itu kami memilih fokus pada program yang bisa diukur dan dipertanggungjawabkan: pendidikan, kesehatan, lingkungan, pangan, air bersih, dan kemanusiaan.':
      'We believe big change grows from small kindness done consistently. That is why we focus on measurable, accountable programs: education, health, environment, food, clean water, and humanitarian aid.',
    'Setiap program dijalankan bersama relawan lokal. Penerima manfaat diverifikasi di lapangan, dan dana dicatat per program — bukan digabung dalam satu rekening tanpa keterangan.':
      'Every program runs with local volunteers. Beneficiaries are verified in the field, and funds are recorded per program — not pooled into one unexplained account.',
    'Sebagai yayasan berbadan hukum, kami terikat pada tata kelola yang jelas: keputusan program, pencatatan donasi, dan pelaporan penyaluran.':
      'As a legally established foundation, we are bound to clear governance: program decisions, donation records, and distribution reporting.',
    'Amanah': 'Accountable',
    'Dana donatur diperlakukan sebagai titipan yang harus dipertanggungjawabkan.':
      'Donor funds are treated as a trust that must be accounted for.',
    'Terbuka': 'Transparent',
    'Laporan penyaluran dapat diakses publik tanpa perlu mendaftar.':
      'Distribution reports are publicly accessible without signing up.',
    'Terukur': 'Measurable',
    'Setiap program memiliki target, progres, dan catatan penerima manfaat.':
      'Every program has targets, progress, and beneficiary records.',
    'Berpihak': 'Equitable',
    'Kami mengutamakan kelompok yang paling sulit mengakses bantuan.':
      'We prioritize groups with the hardest access to support.',
    'Tata kelola': 'Governance',
    'Legalitas dan akuntabilitas': 'Legal standing and accountability',
    'Dokumen dan mekanisme yang membuat donasi Anda dapat dipertanggungjawabkan.':
      'The documents and mechanisms that keep your donation accountable.',
    'Badan hukum yayasan': 'Foundation legal entity',
    'Program dikelola dalam naungan yayasan berbadan hukum, dengan pengurus dan tujuan yang tercatat resmi.':
      'Programs are managed under a legally established foundation, with officially recorded boards and purposes.',
    'Verifikasi & pencatatan': 'Verification & records',
    'Donasi dicocokkan dengan bukti transfer, dicatat per program, dan diverifikasi admin sebelum disalurkan.':
      'Donations are matched against transfer proof, recorded per program, and verified by an admin before distribution.',
    'Pelaporan publik': 'Public reporting',
    'Ringkasan dana terkumpul dan penyaluran dirangkum berkala, termasuk ketika ada dana yang belum tersalurkan.':
      'Summary of funds raised and distributed is compiled periodically, including funds not yet disbursed.',
    'Salinan dokumen legalitas (akta, SK, dan NPWP yayasan) dapat diminta melalui':
      'Copies of legal documents (deed, ministerial decree, and foundation tax ID) are available on request via',
    'untuk keperluan verifikasi donatur, mitra, atau lembaga.':
      'for donor, partner, or institutional verification.',
    'Fokus program': 'Program focus',
    'Enam bidang, satu tujuan': 'Six fields, one goal',
    'Kami memilih bidang yang paling dekat dengan kebutuhan dasar dan masa depan penerima manfaat. Setiap program dibuka dengan target yang jelas dan ditutup dengan laporan.':
      'We choose fields closest to basic needs and the future of beneficiaries. Every program opens with a clear target and closes with a report.',
    'Pangan / Sembako': 'Food / Groceries',
    'Cara kami bekerja': 'How we work',
    'Dari donasi menjadi dampak': 'From donation to impact',
    'Program dibuka dengan target, cerita, dan kebutuhan yang jelas.':
      'A program opens with a clear target, story, and needs.',
    'Donasi masuk dan diverifikasi admin, lalu dicatat per program.':
      'Donations come in, are verified by an admin, and recorded per program.',
    'Penyaluran dilakukan bersama relawan lokal dan didokumentasikan.':
      'Distribution is carried out with local volunteers and documented.',
    'Hasil dan laporan dipublikasikan untuk donatur dan publik.':
      'Results and reports are published for donors and the public.',
    'Pelajari komitmen transparansi': 'Read our transparency commitment',
    'Ingin menjadi bagian dari perubahan ini?': 'Want to be part of this change?',
    'Mulai dari Rp 10.000, atau ajak komunitas Anda berkolaborasi untuk program yang lebih besar.':
      'Start with Rp 10,000, or invite your community to collaborate on a bigger program.',
    'Hubungi pengelola': 'Contact the team',
    'Kebijakan Privasi':
      'Privacy Policy',
    'Syarat & Ketentuan':
      'Terms & Conditions',
    'Daftar isi':
      'Contents',
    'Terakhir diperbarui: Desember 2026':
      'Last updated: December 2026',
    'Kirim email':
      'Send email',
    'Chat WhatsApp':
      'Chat on WhatsApp',
    'Tanya Jawab':
      'Q&A',
    'Hal yang sering ditanyakan sebelum berdonasi.':
      'Things people often ask before donating.',
    'Penjelasan singkat tentang cara berdonasi, transparansi penyaluran, dan keamanan data di DariKitaUntukSesama.':
      'Short answers about how to donate, distribution transparency, and data security at DariKitaUntukSesama.',
    'Belum menemukan jawaban yang kamu cari? Tim kami siap membantu.':
      'Haven’t found the answer you’re looking for? Our team is ready to help.',
    'Bagaimana cara berdonasi di DariKitaUntukSesama?':
      'How do I donate to DariKitaUntukSesama?',
    'Pilih program, tentukan nominal di formulir donasi, lalu transfer ke nomor GoPay yang tertera. Setelah itu kirim bukti transfer melalui WhatsApp agar dicatat dan diverifikasi admin.':
      'Choose a program, set the amount in the donation form, then transfer to the GoPay number shown. After that, send the transfer proof via WhatsApp so an admin can record and verify it.',
    'Apakah bisa berdonasi tanpa mencantumkan nama?':
      'Can I donate without giving my name?',
    'Bisa. Kosongkan kolom nama donatur, dan donasi akan tampil sebagai “Hamba Allah” di halaman program serta laporan.':
      'Yes. Leave the donor name blank and the donation will appear as “Hamba Allah” (Anonymous) on the program and report pages.',
    'Kapan donasi saya muncul di halaman publik?':
      'When does my donation appear on the public page?',
    'Donasi tampil setelah admin mencocokkan bukti transfer dan menandainya terverifikasi. Donasi yang belum terverifikasi tidak ditampilkan.':
      'A donation appears once an admin matches the transfer proof and marks it verified. Unverified donations are not shown.',
    'Bagaimana dana disalurkan dan dilaporkan?':
      'How are funds distributed and reported?',
    'Setiap penyaluran dicatat per program bersama tanggal, tujuan, jumlah penerima manfaat, narasi, dan dokumentasi foto atau PDF. Catatan tersebut terbuka di halaman program dan halaman Laporan & Transparansi.':
      'Every distribution is recorded per program with the date, purpose, number of beneficiaries, a narrative, and photo or PDF documentation. These records are open on the program page and the Reports & Transparency page.',
    'Apakah tersedia laporan penggunaan dana?':
      'Are there reports on how funds are used?',
    'Tersedia. Halaman Laporan & Transparansi merangkum dana terkumpul, total penyaluran, dan saldo yang belum tersalurkan untuk setiap program. Laporan dampak lengkap dapat diminta melalui email.':
      'Yes. The Reports & Transparency page summarizes funds raised, total distributed, and undistributed balance for each program. Full impact reports can be requested by email.',
    'Apakah data saya aman?':
      'Is my data safe?',
    'Hanya nama donatur dan nominal yang ditampilkan ke publik. Data kontak yang kamu kirim lewat WhatsApp atau email hanya dipakai untuk verifikasi donasi dan tidak dijual atau dibagikan. Rinciannya ada di Kebijakan Privasi.':
      'Only the donor name and amount are shown publicly. Contact details you send via WhatsApp or email are used solely to verify donations and are never sold or shared. Details are in the Privacy Policy.',
    'Bagaimana jika saya ingin membatalkan donasi?':
      'What if I want to cancel a donation?',
    'Hubungi kami lewat WhatsApp atau email sebelum dana disalurkan. Kami akan mengecek status donasi dan menjelaskan langkah berikutnya sesuai Syarat & Ketentuan.':
      'Contact us via WhatsApp or email before the funds are distributed. We will check the donation status and explain the next steps under the Terms & Conditions.',
    'Bagaimana cara memastikan ini situs resmi?':
      'How do I make sure this is the official site?',
    'Situs resmi hanya dari-kita-untuk-sesama-igpy6fyrs08.qoder.website. Laporkan tautan, nomor, atau rekening lain yang mengatasnamakan DariKitaUntukSesama ke hello@darikitauntuk-sesama.id.':
      'The official site is only dari-kita-untuk-sesama-igpy6fyrs08.qoder.website. Report any other link, number, or account using the DariKitaUntukSesama name to hello@darikitauntuk-sesama.id.',
    'Bagaimana DariKitaUntukSesama mengelola data yang kamu berikan saat berdonasi dan mengunjungi situs ini.':
      'How DariKitaUntukSesama handles the data you provide when donating and visiting this site.',
    'Data yang kami kumpulkan':
      'Data we collect',
    'Saat kamu berdonasi, kami mengumpulkan nama donatur (boleh dikosongkan), nominal, program tujuan, tanggal donasi, serta bukti transfer dan pesan yang kamu kirim melalui WhatsApp atau email. Jika analitik diaktifkan, kami juga mencatat data teknis ringkas seperti halaman yang dibuka dan jenis peramban.':
      'When you donate, we collect the donor name (optional), amount, chosen program, donation date, and the transfer proof and messages you send via WhatsApp or email. If analytics is enabled, we also record basic technical data such as pages opened and browser type.',
    'Cara kami menggunakan data':
      'How we use data',
    'Data dipakai untuk mencatat dan memverifikasi donasi, menampilkan dinding donatur untuk donasi terverifikasi, menyusun laporan program dan penyaluran, menanggapi pertanyaan atau permintaan pengembalian dana, serta menjaga keandalan dan keamanan situs.':
      'Data is used to record and verify donations, display the donor wall for verified donations, compile program and distribution reports, respond to questions or refund requests, and keep the site reliable and secure.',
    'Yang tampil ke publik':
      'What appears publicly',
    'Halaman publik hanya menampilkan nama donatur, nominal, dan tanggal donasi yang sudah terverifikasi. Nama yang dikosongkan otomatis tampil sebagai “Hamba Allah”. Nomor telepon, email, dan bukti transfer tidak pernah ditampilkan ke publik.':
      'Public pages only show the donor name, amount, and date of verified donations. A blank name is automatically shown as “Hamba Allah” (Anonymous). Phone numbers, emails, and transfer proofs are never shown publicly.',
    'Penyimpanan dan keamanan':
      'Storage and security',
    'Data tersimpan di server aplikasi milik pengelola situs. Kata sandi admin disimpan dalam bentuk hash, akses dashboard memakai sesi yang dapat dicabut kapan saja, dan dokumen pendukung penyaluran hanya dapat diunggah oleh admin.':
      'Data is stored on the application server managed by the site operator. Admin passwords are stored as hashes, dashboard access uses sessions that can be revoked at any time, and distribution supporting documents can only be uploaded by admins.',
    'Pembagian data':
      'Data sharing',
    'Kami tidak menjual atau menyewakan data pribadi. Data hanya dibagikan kepada penyedia layanan yang dibutuhkan situs, seperti layanan hosting, atau jika diwajibkan oleh hukum yang berlaku.':
      'We do not sell or rent personal data. Data is only shared with service providers needed to run the site, such as hosting services, or when required by applicable law.',
    'Penyimpanan lokal di peramban':
      'Local storage in your browser',
    'Situs memakai localStorage untuk mengingat pilihan bahasa dan sesi admin di perangkat pengelola. Kamu dapat menghapus data tersebut kapan saja melalui pengaturan peramban.':
      'The site uses localStorage to remember the language choice and the admin session on the operator’s device. You can delete this data at any time through your browser settings.',
    'Hak kamu':
      'Your rights',
    'Kamu berhak meminta salinan, koreksi, atau penghapusan data pribadi, serta menarik persetujuan pemrosesan. Ajukan permintaan melalui hello@darikitauntuk-sesama.id atau WhatsApp +62 877 2054 6507.':
      'You have the right to request a copy, correction, or deletion of your personal data, and to withdraw consent for processing. Submit requests via hello@darikitauntuk-sesama.id or WhatsApp +62 877 2054 6507.',
    'Perubahan kebijakan':
      'Policy changes',
    'Kebijakan ini dapat diperbarui mengikuti perubahan layanan atau aturan yang berlaku. Perubahan akan ditampilkan di halaman ini dengan tanggal pembaruan terbaru.':
      'This policy may be updated to reflect service or regulatory changes. Changes will be shown on this page with the latest update date.',
    'Ada pertanyaan tentang data pribadimu? Hubungi kami untuk meminta salinan, koreksi, atau penghapusan data.':
      'Questions about your personal data? Contact us to request a copy, correction, or deletion.',
    'Ketentuan yang berlaku saat kamu menggunakan situs dan layanan donasi DariKitaUntukSesama.':
      'Terms that apply when you use the DariKitaUntukSesama website and donation services.',
    'Ada hal yang perlu diklarifikasi sebelum berdonasi? Hubungi kami lebih dulu.':
      'Anything you need clarified before donating? Contact us first.',
    'Penerimaan ketentuan':
      'Acceptance of terms',
    'Dengan mengakses situs dan berdonasi, kamu dianggap telah membaca serta menyetujui Syarat & Ketentuan ini bersama Kebijakan Privasi. Jika tidak setuju, mohon tidak menggunakan layanan.':
      'By accessing the site and donating, you are deemed to have read and agreed to these Terms & Conditions together with the Privacy Policy. If you do not agree, please do not use the service.',
    'Sifat donasi':
      'Nature of donations',
    'Donasi merupakan pemberian sukarela untuk mendukung program yayasan dan tidak dapat ditukar dengan barang atau imbalan. Donatur tidak memperoleh kepemilikan atas aset program.':
      'Donations are voluntary contributions supporting the foundation’s programs and cannot be exchanged for goods or rewards. Donors do not acquire ownership of program assets.',
    'Pembayaran dan verifikasi':
      'Payment and verification',
    'Pembayaran dilakukan manual melalui GoPay ke nomor resmi yang tertera di situs, lalu dikonfirmasi melalui WhatsApp. Donasi dicatat setelah admin memverifikasi bukti transfer. Jangan mengirim dana ke nomor atau rekening lain yang mengatasnamakan kami.':
      'Payments are made manually via GoPay to the official number shown on the site, then confirmed via WhatsApp. A donation is recorded after an admin verifies the transfer proof. Do not send funds to any other number or account using our name.',
    'Nominal dan target program':
      'Amounts and program targets',
    'Jika dana terkumpul melebihi target, kelebihan dana dapat dialihkan ke program sejenis atau kebutuhan mendesak lain, dan pengalihan tersebut dijelaskan dalam laporan.':
      'If funds raised exceed the target, the surplus may be redirected to a similar program or other urgent needs, and the redirection is explained in the report.',
    'Pengembalian dana':
      'Refunds',
    'Permintaan pengembalian dana dapat diajukan sebelum dana disalurkan atau apabila terjadi kesalahan transfer. Dana yang sudah diterima penerima manfaat tidak dapat ditarik kembali.':
      'Refund requests may be submitted before funds are distributed or in case of a transfer error. Funds already received by beneficiaries cannot be reclaimed.',
    'Penyaluran dan pelaporan':
      'Distribution and reporting',
    'Penyaluran dilakukan bersama relawan atau mitra lokal, dicatat bersama narasi dan dokumentasi foto atau PDF, lalu dipublikasikan di halaman program dan halaman Laporan & Transparansi.':
      'Distribution is carried out with local volunteers or partners, recorded with a narrative and photo or PDF documentation, then published on the program page and the Reports & Transparency page.',
    'Konten dan kekayaan intelektual':
      'Content and intellectual property',
    'Nama, logo, teks, dan foto di situs ini milik DariKitaUntukSesama atau pihak yang memberi izin. Konten tidak boleh dipakai ulang untuk tujuan komersial tanpa izin tertulis.':
      'The name, logo, text, and photos on this site belong to DariKitaUntukSesama or the parties who granted permission. Content may not be reused for commercial purposes without written permission.',
    'Situs resmi dan penipuan':
      'Official site and fraud',
    'Situs resmi hanya dari-kita-untuk-sesama-igpy6fyrs08.qoder.website. Waspadai pihak yang mengatasnamakan yayasan melalui tautan, nomor, atau rekening lain, dan laporkan ke hello@darikitauntuk-sesama.id.':
      'The official site is only dari-kita-untuk-sesama-igpy6fyrs08.qoder.website. Be wary of parties using the foundation’s name through other links, numbers, or accounts, and report them to hello@darikitauntuk-sesama.id.',
    'Batasan tanggung jawab':
      'Limitation of liability',
    'Situs disediakan apa adanya. Kami berupaya menjaga ketersediaan dan keakuratan catatan, tetapi tidak bertanggung jawab atas gangguan teknis atau kerugian yang timbul di luar kendali kami.':
      'The site is provided as is. We strive to keep records available and accurate, but are not liable for technical disruptions or losses beyond our control.',
    'Perubahan ketentuan':
      'Changes to terms',
    'Ketentuan ini dapat diperbarui dan berlaku sejak ditampilkan di halaman ini. Versi terbaru selalu tersedia di halaman Syarat & Ketentuan.':
      'These terms may be updated and take effect once shown on this page. The latest version is always available on the Terms & Conditions page.',

    /* App shell: bilah bawah, sheet menu, pencarian */
    'Cerita': 'Story',
    'Menu': 'Menu',
    'Jelajah': 'Explore',
    'Hubungi': 'Contact',
    'Lainnya': 'More',
    'Laporan & transparansi': 'Reports & transparency',
    'Tentang kami': 'About us',
    'FAQ & cara donasi': 'FAQ & how to donate',
    'Email kami': 'Email us',
    'Kebijakan privasi': 'Privacy policy',
    'Syarat & ketentuan': 'Terms & conditions',
    'Pilih bahasa': 'Choose language',
    'Bahasa Indonesia': 'Bahasa Indonesia',
    'Mode demo': 'Demo mode',
    'Program, donasi, dan laporan di layar ini adalah contoh untuk pratinjau.':
      'The programs, donations, and reports on this screen are samples for preview.',
    'Cari program yang ingin kamu bantu': 'Search the program you want to support',
    'Cari program': 'Search programs',
    'Ketik nama program, bidang, atau kota': 'Type a program name, field, or city',
    'Program tidak ketemu. Coba kata lain, misalnya “air” atau “beasiswa”.':
      'No program found. Try another word, like “water” or “scholarship”.',
    'Masuk dengan Google': 'Sign in with Google',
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
    'Boleh juga “Hamba Allah”': 'You can also use “Anonymous”',
    'Lanjut': 'Continue',
    'Riwayat donasi': 'Donation history',
    'Total donasi tersimpan': 'Total donated',
    'Donasi tercatat': 'Donations recorded',
    'catatan demo': 'demo note',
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
    'Enam bidang, satu laporan yang sama terbukanya.': 'Six fields, one equally open set of reports.',
    'Semua': 'All',
    'Air Bersih': 'Clean Water',
    'Butuh segera': 'Needed now',
    'Penggalangan mendesak': 'Urgent appeals',
    'Program yang berjalan': 'Programs running now',
    'Belum ada program pada kategori ini. Silakan pilih bidang lain.':
      'No programs in this category yet. Please pick another field.',
    'Jaringan Kolaborasi': 'Collaboration network',
    'Mitra yang berjalan bersama': 'Partners walking alongside us',
    'Mulai dari yang kamu punya': 'Start with what you have',
    'Rp 10.000 hari ini lebih berarti daripada menunggu nanti. Setiap rupiah tercatat dan dilaporkan.':
      'Rp 10,000 today means more than waiting for later. Every rupiah is recorded and reported.',
    'Tanya dulu via WhatsApp': 'Ask us on WhatsApp first',
    'Kami menjaga titipan kebaikan masyarakat supaya dikelola secara amanah dan terukur, lalu tumbuh jadi program kolaboratif yang berdampak panjang — dari lingkungan terdekat hingga lintas negara.':
      'We safeguard what people entrust to us, managing it honestly and measurably until it grows into collaborative programs with lasting impact — from our immediate surroundings to beyond borders.',
    'Donasi disalurkan manual oleh pengelola dan dikonfirmasi lewat WhatsApp.':
      'Donations are distributed manually by our team and confirmed through WhatsApp.',
    'Privasi': 'Privacy',
    'Syarat': 'Terms',
    '— program, donasi, dan laporan di layar ini adalah contoh untuk pratinjau.':
      '— programs, donations, and reports on this screen are samples for preview.',
  };

  const PLACEHOLDERS = {
    'Nominal lain': 'Other amount',
    'Nama kamu atau Hamba Allah': 'Your name or Anonymous',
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
    'Nominal donasi lain': 'Other donation amount',
    'Tutup formulir donasi': 'Close donation form',
    'Metode pembayaran yang didukung': 'Supported payment methods',
    'Bidang program': 'Program areas',
    'Pilih bidang program': 'Choose a program field',
    'Navigasi utama': 'Main navigation',
    'Nama kamu atau Hamba Allah': 'Your name or Anonymous',
    'Akun donatur': 'Donor account',
    'Menu navigasi samping': 'Side navigation menu',
    'Hasil pencarian program': 'Program search results',
  };

  const DYN = {
    donors: ['{n} donatur', '{n} donors'],
    daysLeft: ['{n} hari lagi', '{n} days left'],
    noDeadline: ['Tanpa batas waktu', 'No deadline'],
    finished: ['Program selesai', 'Program completed'],
    funded: ['{n}% tercapai', '{n}% funded'],
    progressAria: ['Progres donasi {title}', 'Donation progress: {title}'],
    collected: ['Terkumpul', 'Raised'],
    target: ['Target', 'Goal'],
    defaultCampaign: ['Program pilihan', 'Selected program'],
    copyGopay: ['Salin nomor GoPay', 'Copy GoPay number'],
    copied: ['Nomor tersalin', 'Number copied'],
    minAmount: ['Masukkan nominal donasi minimal Rp 1.000.', 'Please enter a donation of at least Rp 1,000.'],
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
    reportUpdated: [
      'Angka diperbarui {date} dari catatan donasi terverifikasi.',
      'Figures updated {date} from verified donation records.',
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
    '/about.html': {
      en: {
        title: 'Foundation Profile — DariKitaUntukSesama',
        description: 'Profile, vision, and governance of DariKitaUntukSesama: a legally established foundation running social programs with open records and reporting.',
      },
    },
    '/program.html': {
      en: {
        title: 'Program Story — DariKitaUntukSesama',
        description: 'Read the full story, latest updates, and funding report of a DariKitaUntukSesama program.',
      },
    },
    '/laporan.html': {
      en: {
        title: 'Reports & Transparency — DariKitaUntukSesama',
        description: 'Per-program funding report for DariKitaUntukSesama: funds raised, donors, progress, and distribution commitments open to anyone.',
      },
    },
    '/faq.html': {
      en: {
        title: 'Frequently Asked Questions — DariKitaUntukSesama',
        description: 'Short answers about how to donate, distribution transparency, and data security at DariKitaUntukSesama.',
      },
    },
    '/kebijakan-privasi.html': {
      en: {
        title: 'Privacy Policy — DariKitaUntukSesama',
        description: 'How DariKitaUntukSesama handles the data you provide when donating and visiting this site.',
      },
    },
    '/syarat-ketentuan.html': {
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
    const path = window.location.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '') || '/';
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
