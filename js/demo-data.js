/* =========================================================
   DariKitaUntukSesama — data demo
   Dipakai saat backend tidak tersedia (mis. hosting statis).
   Semua angka di file ini CONTOH, bukan donasi sungguhan.
   ========================================================= */

(() => {
  'use strict';

  const day = (offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return date.toISOString().slice(0, 10);
  };

  const stamp = (offsetDays, hour = 9) => {
    const date = new Date();
    date.setDate(date.getDate() - offsetDays);
    date.setHours(hour, 0, 0, 0);
    return date.toISOString();
  };

  const campaigns = [
    {
      id: 'demo-01',
      slug: 'beasiswa-120-anak-yatim',
      title: 'Beasiswa untuk 120 Anak Yatim',
      category: 'pendidikan',
      location: 'Bandung, Jawa Barat',
      excerpt: 'Biaya sekolah, seragam, dan perlengkapan belajar selama satu tahun penuh.',
      story: 'Setiap pagi, Rani berjalan kaki hampir tiga kilometer menuju sekolah. Ia tidak pernah mengeluh, tetapi tahun lalu sempat hampir berhenti karena biaya seragam dan buku yang tidak sanggup ditanggung neneknya.\n\nMelalui program ini, 120 anak yatim akan menerima beasiswa satu tahun penuh: biaya sekolah, seragam, tas, buku, dan perlengkapan belajar. Setiap penerima didampingi relawan lokal agar tetap semangat belajar sampai tuntas.\n\nKebaikanmu bukan hanya membayar sekolah. Kamu memberi mereka alasan untuk tetap bermimpi.',
      appeal: 'Bantu Rani dan 119 anak lainnya kembali ke bangku sekolah. Mulai dari Rp 10.000, setiap rupiah langsung kami salurkan dengan laporan yang terbuka.',
      image_url: 'assets/img/program-pendidikan.jpg',
      target_amount: 150000000,
      raised_amount: 98400000,
      donor_count: 412,
      deadline: day(12),
      status: 'published',
      featured_order: 1,
      created_at: stamp(26),
      updated_at: stamp(1),
    },
    {
      id: 'demo-02',
      slug: 'paket-sembako-500-keluarga',
      title: 'Paket Sembako untuk 500 Keluarga',
      category: 'sembako',
      location: 'Jakarta Timur, DKI Jakarta',
      excerpt: 'Beras, minyak, telur, dan kebutuhan pokok sebulan untuk keluarga pra-sejahtera.',
      story: 'Bagi banyak keluarga di pelosok kota, akhir bulan adalah masa paling berat. Beras tinggal setengah karung, minyak habis, dan uang sewa menunggu.\n\nProgram ini menyalurkan paket sembako sebulan — beras, minyak, telur, gula, dan kebutuhan pokok lain — kepada 500 keluarga pra-sejahtera yang telah diverifikasi bersama pengurus RT dan relawan setempat.\n\nDengan satu paket, sebuah keluarga bisa melewati satu bulan tanpa harus berutang di warung.',
      appeal: 'Satu paket sembako menghadirkan tenang di dapur sebuah keluarga. Salurkan bantuanmu hari ini dan kami laporkan penyalurannya secara terbuka.',
      image_url: 'assets/img/program-sembako.jpg',
      target_amount: 75000000,
      raised_amount: 52100000,
      donor_count: 286,
      deadline: day(9),
      status: 'published',
      featured_order: 2,
      created_at: stamp(22),
      updated_at: stamp(2),
    },
    {
      id: 'demo-03',
      slug: 'sumur-bersih-untuk-desa-kering',
      title: 'Sumur Bersih untuk Desa Kering',
      category: 'air',
      location: 'Kupang, Nusa Tenggara Timur',
      excerpt: 'Pembangunan dua sumur bor dan penampungan air untuk 300 kepala keluarga.',
      story: 'Di musim kemarau, warga desa harus berjalan lebih dari dua jam untuk mendapat air. Anak-anak sering datang terlambat ke sekolah karena antre di sumber mata air yang mulai mengering.\n\nBersama warga dan pemerintah desa, kami membangun dua sumur bor dan penampungan air yang dapat melayani 300 kepala keluarga sepanjang tahun. Warga dilibatkan dalam pembangunan agar fasilitas ini terawat setelah selesai.\n\nAir bersih adalah awal dari kesehatan, pendidikan, dan harapan yang lebih panjang.',
      appeal: 'Bantu warga desa berhenti berjalan jauh hanya untuk air. Donasimu membangun sumur yang akan dipakai lintas generasi.',
      image_url: 'assets/img/program-air.jpg',
      target_amount: 120000000,
      raised_amount: 74600000,
      donor_count: 351,
      deadline: day(21),
      status: 'published',
      featured_order: 3,
      created_at: stamp(31),
      updated_at: stamp(1),
    },
    {
      id: 'demo-04',
      slug: 'klinik-keliling-daerah-terpencil',
      title: 'Klinik Keliling Daerah Terpencil',
      category: 'kesehatan',
      location: 'Jayawijaya, Papua Pegunungan',
      excerpt: 'Pemeriksaan gratis dan obat-obatan untuk desa yang jauh dari puskesmas.',
      story: 'Untuk warga di beberapa desa pegunungan, perjalanan ke puskesmas terdekat memakan waktu lebih dari enam jam. Banyak ibu menunda memeriksakan anaknya sampai kondisi menjadi serius.\n\nKlinik keliling kami membawa tenaga kesehatan, obat-obatan, dan alat pemeriksaan dasar ke desa-desa tersebut secara berkala. Setiap kunjungan juga mencakup penyuluhan gizi dan kesehatan ibu serta anak.\n\nKehadiran tenaga kesehatan yang rutin membuat warga tidak perlu menunggu terlambat untuk mendapat pertolongan.',
      appeal: 'Bantu hadirkan layanan kesehatan ke desa yang paling sulit dijangkau. Donasimu menyelamatkan waktu, bahkan nyawa.',
      image_url: 'assets/img/program-kesehatan.jpg',
      target_amount: 200000000,
      raised_amount: 132800000,
      donor_count: 508,
      deadline: day(30),
      status: 'published',
      featured_order: 0,
      created_at: stamp(40),
      updated_at: stamp(3),
    },
    {
      id: 'demo-05',
      slug: 'dapur-umum-tanggap-bencana',
      title: 'Dapur Umum Tanggap Bencana',
      category: 'kemanusiaan',
      location: 'Aceh Besar, Aceh',
      excerpt: 'Makanan siap saji harian untuk warga yang terdampak bencana alam.',
      story: 'Saat banjir datang, warga kehilangan dapur, bahan makanan, dan akses ke pasar dalam waktu yang sama. Makanan hangat menjadi kebutuhan yang paling mendesak pada hari-hari pertama.\n\nDapur umum kami menyiapkan dan menyalurkan makanan siap saji setiap hari ke posko pengungsian. Relawan memasak bersama warga setempat agar bantuan berjalan cepat dan melibatkan komunitas yang terdampak.\n\nSatu piring hangat di hari yang sulit membuat seseorang tahu bahwa mereka tidak sendirian.',
      appeal: 'Bantu sajikan makanan hangat bagi keluarga yang baru kehilangan tempat berlindung. Donasimu bergerak cepat bersama relawan kami.',
      image_url: 'assets/img/program-logistik.jpg',
      target_amount: 60000000,
      raised_amount: 44900000,
      donor_count: 197,
      deadline: day(7),
      urgent: true,
      status: 'published',
      featured_order: 0,
      created_at: stamp(14),
      updated_at: stamp(1),
    },
    {
      id: 'demo-06',
      slug: 'santunan-rumah-aman-anak',
      title: 'Santunan & Rumah Aman Anak',
      category: 'kemanusiaan',
      location: 'Surabaya, Jawa Timur',
      excerpt: 'Tempat tinggal sementara dan pendampingan untuk anak-anak tanpa keluarga.',
      story: 'Tidak semua anak pulang ke rumah yang aman. Sebagian kehilangan orang tua, sebagian lain harus keluar dari rumah karena alasan yang tidak mereka pahami.\n\nRumah aman kami menyediakan tempat tinggal sementara, makanan, pendidikan informal, dan pendampingan psikologis untuk anak-anak tersebut. Anak-anak dibantu kembali ke sekolah dan ditemani sampai mendapat tempat tinggal yang lebih layak.\n\nMereka tidak meminta perlindungan. Tetapi kita bisa memilih untuk memberikannya.',
      appeal: 'Jadilah bagian dari keluarga kedua bagi anak-anak yang kehilangan rumah. Setiap donasi menghadirkan rasa aman yang mereka rindukan.',
      image_url: 'assets/img/program-santunan.jpg',
      target_amount: 90000000,
      raised_amount: 61300000,
      donor_count: 244,
      deadline: day(16),
      status: 'published',
      featured_order: 0,
      created_at: stamp(28),
      updated_at: stamp(4),
    },
    {
      id: 'demo-07',
      slug: 'tanam-10000-pohon-untuk-desa',
      title: 'Tanam 10.000 Pohon untuk Desa',
      category: 'lingkungan',
      location: 'Katingan, Kalimantan Tengah',
      excerpt: 'Bibit pohon produktif dan pendampingan warga untuk memulihkan lahan kritis.',
      story: 'Lahan di sekitar desa dulu menjadi sumber buah dan kayu bagi warga. Kini sebagian mengering dan tidak lagi produktif setelah bertahun-tahun dimanfaatkan tanpa penanaman ulang.\n\nProgram ini menanam 10.000 pohon produktif dan tanaman pelindung, disertai pendampingan warga untuk merawat bibit pada tahun pertama. Setiap pohon dicatat dan dipantau bersama kelompok tani setempat.\n\nHari ini kita menanam, beberapa tahun lagi anak-anak desa yang akan memanen.',
      appeal: 'Satu pohon yang kamu dukung hari ini akan tumbuh menjadi naungan bagi generasi berikutnya. Ikut hijaukan desa bersama kami.',
      image_url: 'assets/img/program-lingkungan.jpg',
      target_amount: 60000000,
      raised_amount: 32500000,
      donor_count: 173,
      deadline: day(25),
      status: 'published',
      featured_order: 0,
      created_at: stamp(19),
      updated_at: stamp(5),
    },
    {
      id: 'demo-08',
      slug: 'listrik-surya-untuk-sekolah',
      title: 'Listrik Surya untuk Sekolah',
      category: 'lingkungan',
      location: 'Sumba Barat, Nusa Tenggara Timur',
      excerpt: 'Panel surya dan lampu hemat energi agar sekolah tetap terang tanpa listrik mahal.',
      story: 'Sejumlah sekolah di Sumba masih belajar tanpa listrik yang stabil. Ruang kelas gelap saat mendung, dan komputer bantuan jarang bisa dipakai karena daya listrik tidak mencukupi.\n\nProgram ini memasang panel surya, baterai penyimpanan, dan lampu hemat energi di sekolah-sekolah yang paling membutuhkan. Guru dapat mengajar dengan lebih nyaman, dan siswa bisa belajar komputer tanpa menunggu aliran listrik desa.\n\nEnergi bersih membuat pendidikan tetap menyala, bahkan di tempat yang paling terpencil.',
      appeal: 'Bantu sekolah tetap terang setiap hari. Donasimu mendukung panel surya yang menerangi ruang belajar anak-anak Sumba.',
      image_url: 'assets/img/program-lingkungan2.jpg',
      target_amount: 60000000,
      raised_amount: 28200000,
      donor_count: 129,
      deadline: day(32),
      status: 'published',
      featured_order: 0,
      created_at: stamp(24),
      updated_at: stamp(6),
    },
  ];

  const donorNames = [
    'Hamba Allah', 'Rizky A.', 'Nur Hidayah', 'Bagas P.', 'Siti M.', 'Andre L.',
    'Yayasan lokal', 'Kelompok Pengajian Al-Ikhlas', 'Dewi K.', 'Fajar S.',
    'Hamba Allah', 'Muhammad Yusuf',
  ];

  const donationAmounts = [25000, 50000, 100000, 15000, 200000, 75000, 30000, 500000, 20000, 125000, 40000, 60000];

  const donationsByCampaign = {};
  campaigns.forEach((campaign, index) => {
    const items = [];
    for (let i = 0; i < 12; i += 1) {
      items.push({
        id: `demo-don-${campaign.id}-${i}`,
        campaign_id: campaign.id,
        donor_name: donorNames[(i + index) % donorNames.length],
        amount: donationAmounts[(i * 5 + index) % donationAmounts.length],
        note: i % 4 === 0 ? 'Semoga bermanfaat untuk adik-adik.' : '',
        is_anonymous: i % 6 === 5,
        created_at: stamp(i * 2 + 1, 8 + (i % 10)),
      });
    }
    donationsByCampaign[campaign.slug] = items;
  });

  const disbursementByCampaign = {
    'beasiswa-120-anak-yatim': [
      { id: 'demo-dis-1', amount: 25000000, purpose: 'Penyaluran paket sekolah 100 anak yatim', beneficiaries: 100, distributed_at: stamp(12, 10), evidence_url: '' },
      { id: 'demo-dis-2', amount: 18500000, purpose: 'Seragam dan buku 60 penerima beasiswa', beneficiaries: 60, distributed_at: stamp(30, 13), evidence_url: '' },
    ],
    'paket-sembako-500-keluarga': [
      { id: 'demo-dis-3', amount: 21000000, purpose: 'Paket sembako tahap 1 untuk 200 keluarga', beneficiaries: 200, distributed_at: stamp(9, 9), evidence_url: '' },
    ],
    'sumur-bersih-untuk-desa-kering': [
      { id: 'demo-dis-4', amount: 40000000, purpose: 'Pengeboran sumur pertama dan penampungan', beneficiaries: 150, distributed_at: stamp(18, 11), evidence_url: '' },
    ],
    'klinik-keliling-daerah-terpencil': [
      { id: 'demo-dis-5', amount: 46000000, purpose: 'Empat kunjungan klinik keliling ke 6 desa', beneficiaries: 820, distributed_at: stamp(21, 8), evidence_url: '' },
    ],
    'dapur-umum-tanggap-bencana': [
      { id: 'demo-dis-6', amount: 19500000, purpose: '1.500 piring makanan siap saji di posko pengungsian', beneficiaries: 1500, distributed_at: stamp(5, 16), evidence_url: '' },
    ],
  };

  const testimonials = [
    {
      id: 'demo-v1', name: 'Rani A.', role: 'Donatur rutin sejak 2024', image_url: '',
      quote: 'Awalnya saya hanya menyisihkan sedikit gaji tiap bulan. Setelah melihat laporan penyaluran yang rutin, saya yakin donasi saya benar-benar sampai.',
    },
    {
      id: 'demo-v2', name: 'Fajar S.', role: 'Relawan program pangan', image_url: '',
      quote: 'Sebagai relawan lapangan, saya melihat langsung bagaimana bantuan ini mengubah hari-hari keluarga penerima manfaat.',
    },
    {
      id: 'demo-v3', name: 'Yanti N.', role: 'Orang tua penerima manfaat', image_url: '',
      quote: 'Anak saya jadi semangat sekolah lagi setelah menerima perlengkapan belajar. Terima kasih untuk semua kebaikannya.',
    },
  ];

  const partners = [
    { id: 'demo-p1', name: 'Relawan Desa Kerta', logo_url: '', website: '', sort_order: 1 },
    { id: 'demo-p2', name: 'Komunitas Pengajian Al-Ikhlas', logo_url: '', website: '', sort_order: 2 },
    { id: 'demo-p3', name: 'Sekolah Alam Sumba', logo_url: '', website: '', sort_order: 3 },
    { id: 'demo-p4', name: 'Posko Bencana Aceh Besar', logo_url: '', website: '', sort_order: 4 },
  ];

  const totals = campaigns.reduce((acc, item) => {
    acc.raised += item.raised_amount;
    acc.donors += item.donor_count;
    return acc;
  }, { raised: 0, donors: 0 });

  const disbursements = Object.values(disbursementByCampaign).flat();
  const disbursed = disbursements.reduce((sum, item) => sum + item.amount, 0);

  const recap = {
    campaigns: campaigns.map((item) => ({
      slug: item.slug,
      title: item.title,
      category: item.category,
      location: item.location,
      image_url: item.image_url,
      target_amount: item.target_amount,
      raised_amount: item.raised_amount,
      donor_count: item.donor_count,
      deadline: item.deadline,
      disbursed: (disbursementByCampaign[item.slug] || []).reduce((sum, d) => sum + d.amount, 0),
    })),
    totals: {
      raised: totals.raised,
      disbursed,
      balance: totals.raised - disbursed,
      donors: totals.donors,
      programs: campaigns.length,
      recordedDonations: campaigns.length * 12,
    },
    recent: Object.values(donationsByCampaign).flat().sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 8),
    disbursements: disbursements.slice().sort((a, b) => new Date(b.distributed_at) - new Date(a.distributed_at)),
    topDonors: donorNames.slice(0, 5).map((name, i) => ({ name, total: [1250000, 900000, 640000, 480000, 350000][i], count: [12, 9, 7, 6, 5][i] })),
  };

  const stats = {
    donors: totals.donors,
    raised: totals.raised,
    programs: campaigns.length,
    regions: new Set(campaigns.map((item) => item.location.split(',').pop().trim())).size,
  };

  window.DKS_DEMO = {
    isDemo: true,
    campaigns,
    testimonials,
    partners,
    stats,
    recap,
    donationsByCampaign,
    disbursementByCampaign,
  };
})();
