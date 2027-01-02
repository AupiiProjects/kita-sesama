/* =========================================================
   DariKitaUntukSesama — logika dashboard admin
   ========================================================= */

(() => {
  'use strict';

  // Tolak tampilan dashboard di dalam iframe pihak lain (mitigasi clickjacking).
  if (window.top !== window.self) {
    try { window.top.location = window.self.location; } catch { document.documentElement.hidden = true; }
    return;
  }

  const DK = window.DK;
  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

  const state = {
    admin: null,
    view: 'dashboard',
    dashboard: null,
    campaigns: [],
    donations: [],
    donors: [],
    payouts: [],
    payments: [],
    paymentsReady: false,
    testimonials: [],
    banners: [],
    bannersReady: false,
    contacts: [],
    contactsReady: false,
    editingId: '',
    editingQuote: '',
    editingBanner: '',
    pendingImage: null,
  };

  const MESSAGES = {
    network_error: 'Tidak bisa terhubung ke server. Periksa koneksi internet lalu coba lagi.',
    unauthorized: 'Sesi kamu berakhir. Silakan masuk lagi.',
    invalid_credentials: 'Email atau kata sandi salah.',
    too_many_attempts: 'Terlalu banyak percobaan masuk. Coba lagi sekitar 15 menit.',
    already_initialized: 'Dashboard sudah diaktifkan. Silakan masuk.',
    invalid_input: 'Ada data yang belum benar. Periksa kembali isianmu.',
    payload_too_large: 'Ukuran gambar terlalu besar. Pilih gambar lain.',
    email_taken: 'Email itu sudah dipakai akun lain.',
    not_found: 'Data yang dicari tidak ditemukan.',
    over_disbursed: 'Jumlah penyaluran melebihi dana terkumpul program. Periksa kembali nominalnya.',
    too_many_featured: 'Campaign teratas maksimal 3. Lepas salah satu dulu.',
    http_413: 'Ukuran data terlalu besar.',
    confirm_email: 'Akun admin sudah dibuat, tapi Supabase masih minta konfirmasi email. '
      + 'Matikan "Confirm email" di Authentication → Providers → Email, lalu ulangi.',
    reauth_required: 'Supabase meminta verifikasi ulang untuk perubahan ini. '
      + 'Keluar dari dashboard, masuk lagi, lalu coba sekali lagi.',
    payment_not_settled: 'Midtrans belum melaporkan pembayaran ini lunas, jadi belum bisa disetujui.',
    payment_not_paid: 'Pembayaran ini belum lunas. Tunggu status Lunas dari Midtrans dulu.',
    payment_campaign_missing: 'Program untuk pembayaran ini sudah dihapus, jadi donasinya tidak bisa dibuat. Hapus barisnya saja.',
    payment_already_donated: 'Baris ini sudah menjadi donasi, tidak bisa dihapus. Lihat tab Donasi.',
    payment_not_configured: 'Payment gateway belum dikonfigurasi di server.',
    backend_unavailable: 'Dasbor data belum terhubung. Jalankan supabase/schema.sql di Supabase SQL Editor, lalu muat halaman ini.',
    schema_missing: 'Tabel data belum ada di Supabase. Jalankan supabase/schema.sql di SQL Editor, lalu muat halaman ini.',
    /* Bukan salah isian: kolomnya sendiri belum ada di database. */
    schema_outdated: 'Kolom baru belum ada di database Supabase, jadi data tidak bisa disimpan. '
      + 'Jalankan supabase/schema.sql di SQL Editor, lalu muat ulang halaman ini dan simpan lagi.',
  };

  const errorText = (error) => MESSAGES[error?.code] || 'Terjadi kesalahan. Silakan coba lagi.';

  /* Aturan ini harus sama persis dengan mediaOk() di js/api.js. Kalau tidak,
       simpan gagal dengan pesan umum dan pengguna tidak tahu kolom mana yang salah. */
  const mediaProblem = (raw) => {
    const url = String(raw || '').trim();
    if (!url) return '';
    if (/\s/.test(url)) return 'URL gambar tidak boleh mengandung spasi atau baris kosong.';
    if (url.startsWith('/api/media/') || url.startsWith('assets/') || url.startsWith('/')) return '';
    if (!/^https:\/\//i.test(url)) return 'URL gambar harus diawali https:// (atau /api/media/…).';
    if (url.length > 400) return `URL gambar terlalu panjang (${url.length} karakter, maksimal 400). Unggah fotonya saja.`;
    return '';
  };

  const STATUS_LABEL = { published: 'Dipublikasi', draft: 'Draft', archived: 'Diarsipkan' };
  const STATUS_CLASS = { published: 'is-published', draft: 'is-draft', archived: 'is-archived' };
  const METHOD_LABEL = { gopay: 'GoPay', transfer: 'Transfer bank', tunai: 'Tunai', midtrans: 'Midtrans', lainnya: 'Lainnya' };
  const WEEKDAY = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  const escape = DK.escapeHtml;
  const rupiah = DK.formatRupiah;
  const compact = DK.formatCompact;
  const numCount = (value) => Number(value || 0).toLocaleString('id-ID');

  /* ---------- toast ---------- */

  let toastTimer = null;
  const toastEl = $('#toast');

  function toast(message, type = 'ok') {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.toggle('is-error', type === 'error');
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 3200);
  }

  function showError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
  }

  function clearError(el) {
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
  }

  /* ---------- auth ---------- */

  const authScreen = $('#authScreen');
  const adminShell = $('#adminShell');
  const loginForm = $('#loginForm');
  const setupForm = $('#setupForm');
  const loginError = $('#loginError');
  const setupError = $('#setupError');

  function saveToPasswordManager(id, password, name = '') {
    try {
      const Credential = window.PasswordCredential;
      if (!Credential || !navigator.credentials || typeof navigator.credentials.store !== 'function') return;
      const pending = navigator.credentials.store(new Credential({ id, password, name: name || id }));
      if (pending && typeof pending.catch === 'function') pending.catch(() => {});
    } catch { /* browser password manager unavailable */ }
  }

  function showAuth(mode, message = '') {
    state.admin = null;
    adminShell.hidden = true;
    authScreen.hidden = false;
    const isSetup = mode === 'setup';
    loginForm.hidden = isSetup;
    setupForm.hidden = !isSetup;
    $('#authTitle').textContent = isSetup ? 'Aktifkan dashboard' : 'Masuk ke dashboard';
    $('#authLead').textContent = isSetup
      ? 'Buat akun admin sekali saja. Setelah aktif, dashboard bisa dibuka dengan email dan kata sandi ini.'
      : 'Kelola program donasi, catat donasi masuk, dan pantau statistik.';
    clearError(loginError);
    clearError(setupError);
    if (message) {
      if (isSetup) showError(setupError, message);
      else showError(loginError, message);
    }
    window.setTimeout(() => {
      if (isSetup) $('#setupName').focus();
      else $('#loginEmail').focus();
    }, 60);
  }

  /* Domain cermin tidak punya /functions, jadi login di sana mustahil berhasil. */
  function showMirrorNotice() {
    showAuth('login');
    loginForm.hidden = true;
    $('#authTitle').textContent = 'Dashboard tidak tersedia di domain ini';
    $('#authLead').textContent = 'Halaman ini hanya salinan tampilan tanpa server.';
    const notice = $('#mirrorNotice');
    if (!notice) return;
    const official = (window.DKS_CONFIG && window.DKS_CONFIG.backendUrl) || '';
    const link = $('#mirrorNoticeLink');
    if (official && link) {
      link.href = official.replace(/\/+$/, '') + '/admin';
      link.textContent = 'Buka dashboard di ' + link.hostname + ' →';
    }
    notice.hidden = false;
  }

  async function boot() {
    try {
      const data = await DK.request('/api/admin/me');
      enterApp(data.admin);
    } catch (error) {
      if (error.status === 401) {
        DK.setSessionToken('');
        try {
          const status = await DK.request('/api/admin/setup-status');
          showAuth(status?.needsSetup ? 'setup' : 'login');
        } catch {
          showAuth('login');
        }
      } else if (error.status === 404) {
        showMirrorNotice();
      } else {
        showAuth('login', errorText(error));
      }
    }
  }

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(loginError);
    const button = $('#loginSubmit');
    button.disabled = true;
    button.textContent = 'Memeriksa…';
    try {
      const email = $('#loginEmail').value.trim();
      const password = $('#loginPassword').value;
      const data = await DK.request('/api/admin/login', {
        method: 'POST',
        body: { email, password },
      });
      DK.setSessionToken(data.sessionToken);
      saveToPasswordManager(email, password, data.admin && data.admin.name);
      loginForm.reset();
      enterApp(data.admin);
    } catch (error) {
      showError(loginError, errorText(error));
    } finally {
      button.disabled = false;
      button.textContent = 'Masuk';
    }
  });

  setupForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(setupError);
    const button = $('#setupSubmit');
    button.disabled = true;
    button.textContent = 'Menyiapkan dashboard…';
    try {
      const data = await DK.request('/api/admin/setup', {
        method: 'POST',
        body: {
          name: $('#setupName').value.trim(),
          email: $('#setupEmail').value.trim(),
          password: $('#setupPassword').value,
        },
      });
      DK.setSessionToken(data.sessionToken);
      setupForm.reset();
      enterApp(data.admin);
      toast('Dashboard aktif. Data contoh program sudah dimuat.');
    } catch (error) {
      showError(setupError, errorText(error));
    } finally {
      button.disabled = false;
      button.textContent = 'Aktifkan dashboard';
    }
  });

  /* ---------- aplikasi ---------- */

  function enterApp(admin) {
    state.admin = admin;
    authScreen.hidden = true;
    adminShell.hidden = false;
    $('#sideName').textContent = admin.name || 'Admin';
    $('#sideEmail').textContent = admin.email || '';
    $('#sideAvatar').textContent = String(admin.name || 'AD')
      .split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || 'AD';
    $('#profileName').value = admin.name || '';
    $('#profileEmail').value = admin.email || '';
    navigate((location.hash || '#dashboard').slice(1), false);
    refreshAll();
  }

  /* Satu daftar yang gagal tidak boleh mengosongkan seluruh dashboard. */
  async function refreshAll() {
    const paths = [
      '/api/admin/dashboard',
      '/api/admin/campaigns',
      '/api/admin/donations',
      '/api/admin/donors',
      '/api/admin/disbursements',
      '/api/admin/testimonials',
      '/api/admin/payments',
      '/api/admin/banners',
      '/api/admin/contacts',
    ];
    const settled = await Promise.allSettled(paths.map((path) => DK.request(path)));
    const denied = settled.find((entry) => entry.status === 'rejected' && entry.reason?.status === 401);
    if (denied) {
      DK.setSessionToken('');
      return showAuth('login', MESSAGES.unauthorized);
    }
    const payload = (index) => (settled[index].status === 'fulfilled' ? settled[index].value : null);
    const items = (index) => payload(index)?.items || [];
    const overview = payload(0);
    if (overview) state.dashboard = overview;
    state.campaigns = items(1);
    state.donations = items(2);
    state.donors = items(3);
    state.payouts = items(4);
    state.testimonials = items(5);
    /* Pembayaran adalah jalur tambahan: kalau tablenya belum dibuat, panelnya
       cukup disembunyikan tanpa mengganggu sisa dashboard. */
    state.paymentsReady = settled[6].status === 'fulfilled';
    state.payments = items(6);
    /* Banner diperlakukan sama: kalau tabelnya belum dibuat, panel banner
       menampilkan cara membuatnya alih-alih error yang tidak jelas. */
    state.bannersReady = settled[7].status === 'fulfilled';
    state.banners = items(7);
    /* Kontak diperlakukan sama: tanpa tabelnya, panelnya menjelaskan cara
       membuatnya, bukan mengirim seluruh dashboard ke layar masuk ulang. */
    state.contactsReady = settled[8].status === 'fulfilled';
    state.contacts = items(8);
    renderAll();
    const failed = settled.slice(0, 6).find((entry) => entry.status === 'rejected');
    if (failed) toast(errorText(failed.reason), 'error');
  }

  function renderAll() {
    renderDashboard();
    renderPrograms();
    renderPins();
    renderDonations();
    renderPayments();
    renderPayouts();
    renderDonors();
    renderContacts();
    renderTestimonials();
    renderBanners();
  }

  /* ---------- navigasi ---------- */

  const VIEW_META = {
    dashboard: ['Dashboard', 'Ringkasan aktivitas galang dana'],
    programs: ['Program', 'Kelola program galang dana dan publikasinya'],
    donations: ['Donasi', 'Catat dan pantau donasi yang masuk'],
    payouts: ['Penyaluran', 'Catat dan pantau pencairan dana program'],
    donors: ['Donatur', 'Satu baris untuk satu donasi terverifikasi'],
    contacts: ['Hubungi Donatur', 'Nomor WhatsApp donatur untuk tindak lanjut'],
    banners: ['Banner Beranda', 'Atur slide besar di paling atas beranda'],
    voices: ['Suara Kebaikan', 'Atur kutipan yang tampil di beranda'],
    settings: ['Pengaturan', 'Profil admin dan keamanan akun'],
  };

  function navigate(view, pushHash = true) {
    if (!VIEW_META[view]) view = 'dashboard';
    state.view = view;
    $$('[data-panel]').forEach((panel) => { panel.hidden = panel.dataset.panel !== view; });
    $$('.side-link').forEach((link) => link.classList.toggle('is-active', link.dataset.view === view));
    const [title, sub] = VIEW_META[view];
    $('#pageTitle').textContent = title;
    $('#pageSub').textContent = sub;
    if (pushHash) history.replaceState(null, '', `#${view}`);
    $('#sidebar').classList.remove('is-open');
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (view === 'settings') {
      $('#profileName').value = state.admin?.name || '';
      $('#profileEmail').value = state.admin?.email || '';
    }
  }

  $$('.side-link').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      navigate(link.dataset.view);
    });
  });

  $$('[data-goto]').forEach((button) => {
    button.addEventListener('click', () => navigate(button.dataset.goto));
  });

  /* Baris antrian digambar ulang tiap data masuk, jadi pendengarnya dipasang di
     induknya sekali saja; tombol statis di atas tetap pakai listener lamanya. */
  $('#queueList').addEventListener('click', (event) => {
    const row = event.target.closest('[data-goto]');
    if (row) navigate(row.dataset.goto);
  });

  $('#sidebarToggle').addEventListener('click', () => $('#sidebar').classList.toggle('is-open'));

  $('#logoutBtn').addEventListener('click', async () => {
    try { await DK.request('/api/admin/logout', { method: 'POST' }); } catch { /* ignore */ }
    DK.setSessionToken('');
    location.reload();
  });

  /* Dashboard ini berisi nomor WhatsApp dan nama donatur. Laptop yang ditinggal
     tidak boleh tetap terbuka untuk orang lain, jadi sesi ditutup sendiri setelah
     20 menit tanpa klik, ketik, atau sentuhan. Batas waktunya sengaja longgar:
     yang mau dilindungi adalah data orang, bukan kenyamanan masuk ulang. */
  const IDLE_LIMIT = 20 * 60 * 1000;
  let lastActivity = Date.now();
  const markActivity = () => { lastActivity = Date.now(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach((type) => {
    document.addEventListener(type, markActivity, { passive: true });
  });
  async function closeIdleSession() {
    if (adminShell.hidden) return;
    if (Date.now() - lastActivity < IDLE_LIMIT) return;
    try { await DK.request('/api/admin/logout', { method: 'POST' }); } catch { /* ignore */ }
    DK.setSessionToken('');
    showAuth('login', 'Sesi ditutup otomatis karena 20 menit tidak ada aktivitas.');
  }
  window.setInterval(closeIdleSession, 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) closeIdleSession();
  });

  /* ---------- dashboard ---------- */

  function renderDashboard() {
    const data = state.dashboard;
    if (!data) {
      renderQueue({});
      return;
    }
    const t = data.totals || {};
    const series = Array.isArray(data.series) ? data.series : [];
    $('#statRaised').textContent = rupiah(t.raised);
    $('#statDisbursed').textContent = compact(t.disbursed);
    $('#statBalance').textContent = compact(t.balance);
    $('#statActive').textContent = numCount(t.active);
    $('#statCompleted').textContent = numCount(t.completed);
    $('#statDrafts').textContent = numCount(t.drafts);
    $('#statPrograms').textContent = numCount(t.programs);
    $('#statDonationsToday').textContent = numCount(t.donationsToday);
    $('#statDonorsToday').textContent = numCount(t.donorsToday);
    $('#statMonth').textContent = compact(t.raisedMonth);

    renderHeroMeter();
    renderChart(series);
    renderChartFoot(series);
    renderToday(series);
    renderTop(Array.isArray(data.top) ? data.top : []);
    renderRecent();
    renderQueue(t);
  }

  /* Satu garis untuk semua program berjalan: jawabannya bukan "program mana",
     tapi "secara keseluruhan kita sudah seberapa dekat dengan target". */
  function renderHeroMeter() {
    const fill = $('#heroMeterFill');
    const note = $('#heroMeterNote');
    if (!fill || !note) return;
    const running = state.campaigns.filter((item) => item.status === 'published');
    const target = running.reduce((sum, item) => sum + Math.max(0, Number(item.target_amount) || 0), 0);
    const raised = running.reduce((sum, item) => sum + Math.max(0, Number(item.raised_amount) || 0), 0);

    if (!running.length) {
      fill.style.width = '0%';
      note.textContent = 'Belum ada program yang diterbitkan.';
      return;
    }
    if (!target) {
      fill.style.width = '0%';
      note.textContent = 'Isi target uang pada program berjalan untuk melihat kemajuannya.';
      return;
    }

    const percent = Math.min(100, Math.round((raised / target) * 100));
    fill.style.width = `${percent}%`;
    const rest = Math.max(0, target - raised);
    note.innerHTML = rest
      ? `<b>${percent}%</b> dari target gabungan ${numCount(running.length)} program berjalan · sisa ${escape(compact(rest))}`
      : `<b>100%</b> — target gabungan ${numCount(running.length)} program berjalan sudah tercapai.`;
  }

  function renderChart(series) {
    const host = $('#donationChart');
    if (!host) return;
    if (!series.length) {
      host.innerHTML = '<p class="empty-note">Belum ada data donasi.</p>';
      return;
    }
    const max = Math.max(1, ...series.map((item) => Number(item.amount) || 0));
    const today = series[series.length - 1]?.date;
    host.innerHTML = series.map((item) => {
      const amount = Number(item.amount) || 0;
      const height = amount ? Math.max(10, Math.round((amount / max) * 100)) : 3;
      const date = new Date(`${item.date}T12:00:00+07:00`);
      const label = Number.isNaN(date.getTime()) ? item.date.slice(5) : WEEKDAY[date.getDay()];
      const value = amount ? compact(amount).replace('Rp ', '') : '0';
      return `
        <div class="chart-bar${item.date === today ? ' is-today' : ''}" title="${escape(item.date)} · ${escape(rupiah(amount))}">
          <span class="chart-value">${escape(value)}</span>
          <div class="chart-track"><span class="chart-fill" style="height:${height}%"></span></div>
          <span class="chart-label">${escape(label)}</span>
        </div>`;
    }).join('');
  }

  function renderChartFoot(series) {
    const host = $('#chartFoot');
    if (!host) return;
    if (!series.length) {
      host.textContent = '';
      return;
    }
    const total = series.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    if (!total) {
      host.textContent = 'Belum ada donasi tercatat dalam 7 hari terakhir.';
      return;
    }
    const best = series.reduce((a, b) => ((Number(b.amount) || 0) > (Number(a.amount) || 0) ? b : a));
    const bestDate = new Date(`${best.date}T12:00:00+07:00`);
    const day = Number.isNaN(bestDate.getTime()) ? best.date : WEEKDAY[bestDate.getDay()];
    host.innerHTML = `Total 7 hari <b>${escape(rupiah(total))}</b> · tertinggi hari ${escape(day)} <b>${escape(compact(best.amount))}</b>`;
  }

  function renderTop(top) {
    const host = $('#topPrograms');
    if (!host) return;
    if (!top.length) {
      host.innerHTML = '<li class="empty-note">Belum ada program.</li>';
      return;
    }
    host.innerHTML = top.map((item, index) => {
      const percent = DK.progressOf(item);
      return `
        <li class="rank-item">
          <span class="rank-num">${index + 1}</span>
          <div class="rank-body">
            <strong>${escape(item.title)}</strong>
            <span>${Number(item.donor_count || 0).toLocaleString('id-ID')} donatur · ${percent}% target</span>
          </div>
          <span class="rank-amount">${escape(compact(item.raised_amount))}</span>
        </li>`;
    }).join('');
  }

  const campaignTitle = (id) => state.campaigns.find((item) => item.id === id)?.title || 'Program';

  /* Nama bawaan donatur anonim. Data lama masih memakai "Hamba Allah" dan
     pembayaran Midtrans bisa mengirim nama kosong, jadi keduanya dirapikan
     di satu tempat supaya tabel mana pun menampilkan sebutan yang sama. */
  const ANON_LABEL = 'Teman Baik';
  const donorLabel = (value) => {
    const name = String(value || '').trim();
    return !name || /^hamba allah$/i.test(name) ? ANON_LABEL : name;
  };

  function renderRecent() {
    const host = $('#recentDonations');
    if (!host) return;
    const recent = state.donations.slice(0, 5);
    if (!recent.length) {
      host.innerHTML = '<li class="empty-note">Belum ada donasi tercatat.</li>';
      return;
    }
    host.innerHTML = recent.map((item) => `
      <li class="recent-item">
        <div class="recent-body">
          <strong>${escape(donorLabel(item.donor_name))}</strong>
          <span>${escape(campaignTitle(item.campaign_id))} · ${escape(DK.formatDate(item.donated_at))}</span>
        </div>
        <span class="recent-amount">${escape(rupiah(item.amount))}</span>
      </li>`).join('');
  }

  /* Nominal hari ini diambil dari entri terakhir seri grafik (hari yang sama),
     jadi ubin ini tidak perlu bertanya ulang ke server. */
  function renderToday(series) {
    const last = series[series.length - 1];
    const amount = Number(last?.amount) || 0;

    const amountEl = $('#statTodayAmount');
    if (amountEl) amountEl.textContent = compact(amount);

    const avgEl = $('#statAvgDay');
    if (avgEl) {
      const week = series.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
      avgEl.textContent = compact(series.length ? week / series.length : 0);
    }

    const stamp = $('#todayStamp');
    if (stamp) {
      const date = last ? new Date(`${last.date}T12:00:00+07:00`) : null;
      stamp.textContent = date && !Number.isNaN(date.getTime())
        ? date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })
        : '';
    }

    const host = $('#todayDelta');
    if (!host) return;
    host.className = 'delta';
    if (!series.length) {
      host.textContent = '';
      return;
    }
    const before = series.slice(0, -1).map((item) => Number(item.amount) || 0);
    const sum = before.reduce((a, b) => a + b, 0);
    if (!amount) {
      host.textContent = before.length ? 'Belum ada donasi tercatat hari ini.' : '';
      return;
    }
    if (!sum) {
      host.textContent = `Nominal ${numCount(before.length)} hari sebelumnya nol, belum ada pembanding.`;
      return;
    }
    const avg = sum / before.length;
    const diff = Math.round(((amount - avg) / avg) * 100);
    const label = `dari rata-rata ${numCount(before.length)} hari sebelumnya`;
    if (!diff) {
      host.textContent = `Sama dengan rata-rata ${numCount(before.length)} hari sebelumnya.`;
      return;
    }
    host.classList.add(diff > 0 ? 'is-up' : 'is-down');
    host.innerHTML = diff > 0
      ? `<b>+${numCount(diff)}%</b> ${escape(label)}.`
      : `<b>${numCount(Math.abs(diff))}% lebih rendah</b> ${escape(label)}.`;
  }

  /* Antrian dibangun dari data yang sudah ada di halaman ini: hanya hal yang
     benar-benar masih menunggu keputusan, bukan angka yang diulang. */
  function renderQueue(t) {
    const host = $('#queueList');
    const badge = $('#queueCount');
    if (!host || !badge) return;

    const items = [];
    const running = state.campaigns.filter((item) => item.status === 'published');

    if (state.paymentsReady) {
      const waiting = state.payments.filter((item) => item.paid_at && !item.donation_id).length;
      if (waiting) {
        items.push({
          icon: 'i-wallet', warn: true, view: 'donations', go: 'Setujui',
          title: `${numCount(waiting)} pembayaran menunggu`,
          note: 'Uangnya sudah masuk, belum tampil sebagai donasi.',
        });
      }
    }

    if (!state.bannersReady) {
      items.push({
        icon: 'i-image', warn: true, view: 'banners', go: 'Lihat',
        title: 'Tabel banner belum dibuat',
        note: 'Slide beranda belum bisa diatur dari dashboard.',
      });
    } else if (state.banners.length && state.banners.every((item) => !item.is_active)) {
      items.push({
        icon: 'i-image', warn: true, view: 'banners', go: 'Aktifkan',
        title: 'Belum ada banner aktif',
        note: 'Beranda masih memakai slide bawaan.',
      });
    }

    /* Antrian CRM dibaca dari data yang sudah dimuat, tanpa permintaan tambahan. */
    if (state.contactsReady) {
      const waiting = state.contacts.filter((item) => !item.followed_at).length;
      if (waiting) {
        items.push({
          icon: 'i-wa', view: 'contacts', go: 'Hubungi',
          title: `${numCount(waiting)} donatur menunggu dihubungi`,
          note: 'Nomornya masuk dari formulir donasi.',
        });
      }
    }

    if (Number(t.drafts) > 0) {
      items.push({
        icon: 'i-doc', view: 'programs', go: 'Kelola',
        title: `${numCount(t.drafts)} program masih draft`,
        note: 'Belum muncul di situs sampai diterbitkan.',
      });
    }

    const silent = running.filter((item) => !(Number(item.raised_amount) > 0)).length;
    if (silent) {
      items.push({
        icon: 'i-heart', view: 'programs', go: 'Periksa',
        title: `${numCount(silent)} program berjalan belum ada donasi`,
        note: 'Cek foto, judul, dan targetnya.',
      });
    }

    const near = running.filter((item) => {
      const percent = DK.progressOf(item);
      return percent >= 80 && percent < 100;
    }).length;
    if (near) {
      items.push({
        icon: 'i-chart', view: 'programs', go: 'Lihat',
        title: `${numCount(near)} program mendekati target`,
        note: 'Di atas 80% — paling mudah diselesaikan.',
      });
    }

    badge.textContent = String(items.length);
    badge.classList.toggle('has-work', items.length > 0);

    if (!items.length) {
      host.innerHTML = '<li><p class="queue-done">Tidak ada yang menunggu. Donasi sudah disetujui dan tidak ada draft yang mengendap.</p></li>';
      return;
    }

    host.innerHTML = items.map((item) => `
      <li>
        <button type="button" class="queue-row${item.warn ? ' is-warn' : ''}" data-goto="${item.view}">
          <span class="queue-icon"><svg class="icon"><use href="#${item.icon}"/></svg></span>
          <span class="queue-body"><strong>${escape(item.title)}</strong><span>${escape(item.note)}</span></span>
          <span class="queue-go">${escape(item.go)}</span>
        </button>
      </li>`).join('');
  }

  /* ---------- program ---------- */

  const programRows = $('#programRows');
  const programEmpty = $('#programEmpty');

  function filteredPrograms() {
    const query = $('#programSearch').value.trim().toLowerCase();
    const status = $('#programStatus').value;
    return state.campaigns.filter((item) => {
      if (status !== 'all' && item.status !== status) return false;
      if (!query) return true;
      return `${item.title} ${item.slug}`.toLowerCase().includes(query);
    });
  }

  function renderPrograms() {
    const items = filteredPrograms();
    $('#programCount').textContent = `${items.length} program`;
    if (!items.length) {
      programRows.innerHTML = '';
      programEmpty.hidden = state.campaigns.length !== 0;
      if (!state.campaigns.length) {
        programEmpty.innerHTML = 'Belum ada program. Klik <strong>Buat Program Baru</strong> untuk memulai.';
      } else {
        programEmpty.hidden = false;
        programEmpty.innerHTML = 'Tidak ada program yang cocok dengan pencarian atau filter.';
      }
      return;
    }
    programEmpty.hidden = true;
    programRows.innerHTML = items.map((item) => {
      const percent = DK.progressOf(item);
      const statusClass = STATUS_CLASS[item.status] || 'is-draft';
      const toggleAction = item.status === 'published' ? 'archive' : 'publish';
      const toggleTitle = toggleAction === 'publish' ? 'Terbitkan' : 'Arsipkan';
      const rank = Number(item.featured_order) || 0;
      return `
        <tr>
          <td>
            <div class="prog-cell">
              <img class="prog-thumb" src="${escape(DK.imageUrl(item.image_url))}" alt="" loading="lazy">
              <div>
                <strong>${escape(item.title)}</strong>
                <span>${escape(DK.categoryLabel(item.category))}${item.location ? ` · ${escape(item.location)}` : ''}</span>
              </div>
            </div>
          </td>
          <td><span class="slug-code">${escape(item.slug)}</span></td>
          <td class="raise-cell">
            <strong>${escape(compact(item.raised_amount))}</strong>
            <span>dari ${escape(compact(item.target_amount))}</span>
            <div class="mini-progress"><i style="width:${percent}%"></i></div>
          </td>
          <td>${Number(item.donor_count || 0).toLocaleString('id-ID')}</td>
          <td>${escape(DK.formatDate(item.created_at))}</td>
          <td><span class="status-pill ${statusClass}">${STATUS_LABEL[item.status] || item.status}</span></td>
          <td class="td-actions">
            <button type="button" class="row-btn${rank ? ' is-pinned' : ''}" data-action="pin" data-id="${item.id}" title="${rank ? `Campaign teratas urutan ${rank}, klik untuk melepas` : 'Jadikan campaign teratas'}" aria-label="${rank ? `Lepas dari campaign teratas urutan ${rank}` : 'Jadikan campaign teratas'}"${item.status === 'published' ? '' : ' disabled'}>
              <svg class="icon"><use href="#i-pin"/></svg>${rank ? `<i class="pin-rank">${rank}</i>` : ''}
            </button>
            <button type="button" class="row-btn" data-action="edit" data-id="${item.id}" title="Edit program" aria-label="Edit program">
              <svg class="icon"><use href="#i-edit"/></svg>
            </button>
            <a class="row-btn" href="program?slug=${encodeURIComponent(item.slug)}" target="_blank" rel="noopener" title="Lihat di situs" aria-label="Lihat program di situs">
              <svg class="icon"><use href="#i-eye"/></svg>
            </a>
            <button type="button" class="row-btn" data-action="${toggleAction}" data-id="${item.id}" title="${toggleTitle}" aria-label="${toggleTitle} program">
              <svg class="icon"><use href="${toggleAction === 'publish' ? '#i-check' : '#i-archive'}"/></svg>
            </button>
            <button type="button" class="row-btn" data-action="delete" data-id="${item.id}" title="Hapus program" aria-label="Hapus program">
              <svg class="icon"><use href="#i-trash"/></svg>
            </button>
          </td>
        </tr>`;
    }).join('');
  }

  $('#programSearch').addEventListener('input', renderPrograms);
  $('#programStatus').addEventListener('change', renderPrograms);

  /* ---------- 3 campaign teratas ---------- */

  const PIN_MAX = 3;
  const pinList = $('#pinList');
  const pinEmpty = $('#pinEmpty');

  function pinnedPrograms() {
    return state.campaigns
      .filter((item) => (Number(item.featured_order) || 0) > 0)
      .sort((a, b) => (Number(a.featured_order) || 0) - (Number(b.featured_order) || 0));
  }

  function renderPins() {
    if (!pinList) return;
    const pins = pinnedPrograms();
    $('#pinCount').textContent = `${pins.length} dari ${PIN_MAX}`;
    pinEmpty.hidden = pins.length !== 0;
    pinList.innerHTML = pins.map((item, index) => `
      <li class="pin-item">
        <span class="pin-rank-badge">${index + 1}</span>
        <span class="pin-name">${escape(item.title)}</span>
        <span class="pin-slug">${escape(item.slug)}</span>
        <span class="pin-move">
          <button type="button" class="row-btn" data-pin-move="up" data-id="${item.id}"${index === 0 ? ' disabled' : ''} title="Naikkan urutan" aria-label="Naikkan urutan ${escape(item.title)}">↑</button>
          <button type="button" class="row-btn" data-pin-move="down" data-id="${item.id}"${index === pins.length - 1 ? ' disabled' : ''} title="Turunkan urutan" aria-label="Turunkan urutan ${escape(item.title)}">↓</button>
        </span>
        <button type="button" class="row-btn" data-pin-remove data-id="${item.id}" title="Lepas dari campaign teratas" aria-label="Lepas ${escape(item.title)} dari campaign teratas">
          <svg class="icon"><use href="#i-close"/></svg>
        </button>
      </li>`).join('');
  }

  async function savePins(ids) {
    try {
      const data = await DK.request('/api/admin/campaigns/featured', { method: 'POST', body: { ids } });
      state.campaigns = data?.items || state.campaigns;
      renderPins();
      renderPrograms();
    } catch (error) {
      toast(errorText(error), 'error');
      await refreshAll();
    }
  }

  function togglePin(item) {
    const pins = pinnedPrograms();
    if ((Number(item.featured_order) || 0) > 0) {
      return savePins(pins.filter((pin) => pin.id !== item.id).map((pin) => pin.id));
    }
    if (pins.length >= PIN_MAX) {
      toast(`Maksimal ${PIN_MAX} campaign teratas. Lepas salah satu dulu.`, 'error');
      return;
    }
    if (item.status !== 'published') {
      toast('Hanya campaign berstatus terbit yang bisa dijadikan yang teratas.', 'error');
      return;
    }
    return savePins([...pins.map((pin) => pin.id), item.id]);
  }

  function movePin(id, direction) {
    const pins = pinnedPrograms();
    const index = pins.findIndex((item) => item.id === id);
    const target = direction === 'up' ? index - 1 : index + 1;
    if (index < 0 || target < 0 || target >= pins.length) return;
    const reordered = pins.slice();
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    savePins(reordered.map((item) => item.id));
  }

  if (pinList) {
    pinList.addEventListener('click', (event) => {
      const remove = event.target.closest('[data-pin-remove]');
      if (remove) {
        const item = state.campaigns.find((campaign) => campaign.id === remove.dataset.id);
        if (item) togglePin(item);
        return;
      }
      const mover = event.target.closest('[data-pin-move]');
      if (mover) movePin(mover.dataset.id, mover.dataset.pinMove);
    });
  }

  programRows.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const item = state.campaigns.find((campaign) => campaign.id === button.dataset.id);
    if (!item) return;
    if (button.dataset.action === 'edit') return openProgram(item.id);
    if (button.dataset.action === 'pin') return togglePin(item);
    button.disabled = true;
    if (button.dataset.action === 'delete') {
      const confirmed = window.confirm(`Hapus program "${item.title}"? Donasi yang tercatat untuk program ini ikut terhapus dan tidak bisa dikembalikan.`);
      if (!confirmed) {
        button.disabled = false;
        return;
      }
      try {
        await DK.request(`/api/admin/campaigns/${item.id}`, { method: 'DELETE' });
        toast('Program dihapus.');
        await refreshAll();
      } catch (error) {
        toast(errorText(error), 'error');
        button.disabled = false;
      }
      return;
    }
    const next = item.status === 'published' ? 'archived' : 'published';
    try {
      await DK.request(`/api/admin/campaigns/${item.id}/status`, { method: 'POST', body: { status: next } });
      toast(next === 'published' ? 'Program diterbitkan.' : 'Program diarsipkan.');
      await refreshAll();
    } catch (error) {
      toast(errorText(error), 'error');
      button.disabled = false;
    }
  });

  /* ---------- editor program ---------- */

  const programModal = $('#programModal');
  const programForm = $('#programForm');
  const programError = $('#programError');
  const imagePreview = $('#imagePreview');

  function setPreview(url) {
    if (!url) {
      imagePreview.classList.remove('has-image');
      imagePreview.style.backgroundImage = '';
      imagePreview.innerHTML = '<span>Belum ada gambar</span>';
      return;
    }
    imagePreview.classList.add('has-image');
    imagePreview.style.backgroundImage = `url("${DK.imageUrl(url).replace(/"/g, '%22')}")`;
    imagePreview.innerHTML = '';
  }

  function openModal(modal) {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!$('.admin-modal.is-open')) document.body.style.overflow = '';
  }

  async function openProgram(id = '') {
    state.editingId = id;
    state.pendingImage = null;
    programForm.reset();
    clearError(programError);
    $('#programId').value = id;
    $('#programModalTitle').textContent = id ? 'Edit program' : 'Buat program baru';
    $('#programModalSub').textContent = id
      ? 'Perbarui cerita, ajakan, dan data program.'
      : 'Lengkapi cerita dan ajakan agar donatur tergerak.';
    $('#programSubmit').textContent = id ? 'Simpan perubahan' : 'Simpan program';
    $('#fCategory').value = 'kemanusiaan';
    $('#fStatus').value = 'published';
    setPreview('');

    if (id) {
      try {
        const data = await DK.request(`/api/admin/campaigns/${id}`);
        const item = data.campaign || {};
        $('#fTitle').value = item.title || '';
        $('#fSlug').value = item.slug || '';
        $('#fCategory').value = item.category || 'kemanusiaan';
        $('#fLocation').value = item.location || '';
        $('#fStatus').value = item.status || 'draft';
        $('#fTarget').value = item.target_amount ?? 0;
        $('#fRaised').value = item.raised_amount ?? 0;
        $('#fDonors').value = item.donor_count ?? 0;
        $('#fDeadline').value = item.deadline || '';
        $('#fExcerpt').value = item.excerpt || '';
        $('#fStory').value = item.story || '';
        $('#fAppeal').value = item.appeal || '';
        $('#fImageUrl').value = item.image_url || '';
        setPreview(item.image_url);
      } catch (error) {
        toast(errorText(error), 'error');
        return;
      }
    }

    openModal(programModal);
    window.setTimeout(() => $('#fTitle').focus(), 80);
  }

  $('#newProgramBtn').addEventListener('click', () => openProgram());

  $$('[data-close-program]').forEach((el) => el.addEventListener('click', () => closeModal(programModal)));

  $('#fImageUrl').addEventListener('input', (event) => setPreview(event.target.value.trim()));

  $('#fImageFile').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      return toast('Format gambar harus JPG, PNG, atau WebP.', 'error');
    }
    try {
      toast('Mengunggah gambar…');
      const base64 = await compressImage(file);
      const data = await DK.request('/api/admin/media', {
        method: 'POST',
        body: { mime: 'image/jpeg', data_base64: base64 },
      });
      $('#fImageUrl').value = data.url;
      setPreview(data.url);
      toast('Gambar berhasil diunggah.');
    } catch (error) {
      toast(error.code === 'payload_too_large' ? MESSAGES.payload_too_large : 'Gagal mengunggah gambar.', 'error');
    }
  });

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image_load')); };
      image.src = url;
    });
  }

  async function compressImage(file) {
    const image = await loadImage(file);
    const maxWidth = 1400;
    const maxHeight = 1000;
    const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    let quality = 0.85;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length * 0.75 > 3200000 && quality > 0.45) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }
    if (dataUrl.length * 0.75 > 3300000) throw Object.assign(new Error('payload_too_large'), { code: 'payload_too_large' });
    return dataUrl.split(',')[1];
  }

  programForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(programError);
    const title = $('#fTitle').value.trim();
    if (title.length < 3) return showError(programError, 'Judul program minimal 3 karakter.');
    const slug = $('#fSlug').value.trim();
    if (slug.length < 3) return showError(programError, 'Isi Slug URL manual, minimal 3 karakter. Contoh: peternakan-lele');
    const coverProblem = mediaProblem($('#fImageUrl').value);
    if (coverProblem) return showError(programError, coverProblem);
    const button = $('#programSubmit');
    button.disabled = true;
    button.textContent = 'Menyimpan…';

    const payload = {
      title,
      slug,
      category: $('#fCategory').value,
      location: $('#fLocation').value.trim(),
      status: $('#fStatus').value,
      target_amount: Number($('#fTarget').value) || 0,
      raised_amount: Number($('#fRaised').value) || 0,
      donor_count: Number($('#fDonors').value) || 0,
      deadline: $('#fDeadline').value || '',
      excerpt: $('#fExcerpt').value.trim(),
      story: $('#fStory').value.trim(),
      appeal: $('#fAppeal').value.trim(),
      image_url: $('#fImageUrl').value.trim(),
    };

    try {
      if (state.editingId) {
        await DK.request(`/api/admin/campaigns/${state.editingId}`, { method: 'PUT', body: payload });
        toast('Perubahan program disimpan.');
      } else {
        await DK.request('/api/admin/campaigns', { method: 'POST', body: payload });
        toast('Program baru berhasil dibuat.');
      }
      closeModal(programModal);
      await refreshAll();
    } catch (error) {
      showError(programError, errorText(error));
    } finally {
      button.disabled = false;
      button.textContent = state.editingId ? 'Simpan perubahan' : 'Simpan program';
    }
  });

  /* ---------- donasi ---------- */

  function renderDonations() {
    const rows = state.donations;
    const body = $('#donationRows');
    $('#donationEmpty').hidden = rows.length !== 0;
    body.innerHTML = rows.map((item) => `
      <tr>
        <td>${escape(DK.formatDate(item.donated_at))}</td>
        <td>${escape(donorLabel(item.donor_name))}</td>
        <td>${escape(campaignTitle(item.campaign_id))}</td>
        <td>${escape(METHOD_LABEL[item.method] || 'Lainnya')}</td>
        <td><strong>${escape(rupiah(item.amount))}</strong></td>
        <td><span class="status-pill is-published">Terverifikasi</span></td>
      </tr>`).join('');
  }

  /* ---------- pembayaran Midtrans ---------- */

  const PAY_LABEL = {
    created: 'Baru dibuat',
    pending: 'Menunggu bayar',
    settle: 'Lunas',
    settlement: 'Lunas',
    capture: 'Lunas',
    in_white_settle: 'Lunas (tinjauan)',
    cancel: 'Dibatalkan',
    expire: 'Kedaluwarsa',
    deny: 'Ditolak bank',
    failure: 'Gagal',
    refund: 'Dikembalikan',
    amount_mismatch: 'Nominal beda',
    rejected_by_admin: 'Kamu tolak',
    unknown_status: 'Status asing',
  };
  const PAY_DEAD = ['cancel', 'expire', 'deny', 'failure', 'refund', 'amount_mismatch', 'rejected_by_admin'];
  const PAY_TYPE = {
    qris: 'QRIS', gopay: 'GoPay', shopeepay: 'ShopeePay', ovo: 'OVO', dana: 'DANA',
    bank: 'Transfer bank', bca_va: 'VA BCA', bni_va: 'VA BNI', bri_va: 'VA BRI',
    permata_va: 'VA Permata', other_va: 'VA lain', card: 'Kartu debit/kredit',
    bca_klikbca: 'KlikBCA', bca_klikpay: 'BCA KlikPay', cimb_clicks: 'CIMB Clicks',
    echannel: 'Alfamidi/Indomaret', bca_klikva: 'VA BCA',
  };

  function paymentPill(item) {
    const label = PAY_LABEL[item.txn_status] || item.txn_status || '-';
    const cls = item.donation_id ? 'is-published' : (item.paid_at ? 'is-published' : (PAY_DEAD.includes(item.txn_status) ? 'is-archived' : 'is-draft'));
    return `<span class="status-pill ${cls}">${escape(item.donation_id ? 'Jadi donasi' : label)}</span>`;
  }

  function renderPayments() {
    const card = $('#paymentsCard');
    if (!card) return;
    card.hidden = !state.paymentsReady;
    const rows = state.payments;
    const waitCount = rows.filter((item) => item.paid_at && !item.donation_id).length;
    const countEl = $('#paymentsWaiting');
    if (countEl) {
      countEl.textContent = waitCount ? `${waitCount} menunggu disetujui` : 'Tidak ada yang menunggu';
      countEl.classList.toggle('has-wait', waitCount > 0);
    }
    $('#paymentEmpty').hidden = rows.length !== 0;
    $('#paymentRows').innerHTML = rows.map((item) => {
      const done = Boolean(item.donation_id);
      const canAccept = Boolean(item.paid_at) && !done;
      return `
      <tr>
        <td>${escape(DK.formatDate(item.created_at))}</td>
        <td class="mono-cell">${escape(item.order_id)}</td>
        <td>${escape(item.campaign_title || campaignTitle(item.campaign_id))}</td>
        <td>${escape(donorLabel(item.donor_name))}</td>
        <td>${escape(PAY_TYPE[item.payment_type] || item.payment_type || '-')}</td>
        <td><strong>${escape(rupiah(item.amount))}</strong></td>
        <td>${paymentPill(item)}</td>
        <td class="row-actions">
          ${canAccept ? `<button type="button" class="btn btn-primary btn-sm" data-pay-action="accept" data-order="${escape(item.order_id)}">Setujui</button>` : ''}
          ${!done && !canAccept ? `<button type="button" class="btn btn-outline btn-sm" data-pay-action="reject" data-order="${escape(item.order_id)}">Tolak</button>` : ''}
          ${!done ? `<button type="button" class="btn btn-outline btn-sm" data-pay-action="delete" data-order="${escape(item.order_id)}">Hapus</button>` : '<span class="cell-note">Sudah masuk donasi</span>'}
        </td>
      </tr>`;
    }).join('');
  }

  $('#paymentRows').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-pay-action]');
    if (!button) return;
    const order = button.dataset.order;
    const action = button.dataset.payAction;
    const confirmText = action === 'accept'
      ? 'Setujui pembayaran ini jadi donasi terverifikasi? Nominalnya langsung ikut dihitung di halaman publik.'
      : action === 'reject' ? 'Tandai pembayaran ini sebagai ditolak?' : 'Hapus baris pembayaran ini?';
    if (!window.confirm(confirmText)) return;
    const buttons = Array.from($('#paymentRows').querySelectorAll('[data-pay-action]'));
    buttons.forEach((el) => { el.disabled = true; });
    try {
      await DK.request('/api/admin/payments', { method: 'POST', body: { action, order_id: order } });
      toast(action === 'accept' ? 'Donasi Midtrans diterima dan sudah tampil publik.'
        : action === 'reject' ? 'Pembayaran ditandai ditolak.' : 'Baris pembayaran dihapus.');
      await refreshAll();
    } catch (error) {
      toast(errorText(error), 'error');
      buttons.forEach((el) => { el.disabled = false; });
    }
  });

  const donationModal = $('#donationModal');
  const donationForm = $('#donationForm');
  const donationError = $('#donationError');

  function openDonation() {
    donationForm.reset();
    clearError(donationError);
    const select = $('#dCampaign');
    select.innerHTML = state.campaigns.length
      ? state.campaigns.map((item) => `<option value="${item.id}">${escape(item.title)}</option>`).join('')
      : '<option value="">Belum ada program</option>';
    const today = new Date();
    $('#dDate').value = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    openModal(donationModal);
    window.setTimeout(() => $('#dAmount').focus(), 80);
  }

  $('#newDonationBtn').addEventListener('click', () => {
    if (!state.campaigns.length) return toast('Buat program terlebih dahulu sebelum mencatat donasi.', 'error');
    openDonation();
  });

  $$('[data-close-donation]').forEach((el) => el.addEventListener('click', () => closeModal(donationModal)));

  donationForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(donationError);
    const campaignId = $('#dCampaign').value;
    const amount = Number($('#dAmount').value);
    if (!campaignId) return showError(donationError, 'Pilih program terlebih dahulu.');
    if (!amount || amount < 1) return showError(donationError, 'Nominal donasi harus lebih dari 0.');

    const button = $('#donationSubmit');
    button.disabled = true;
    button.textContent = 'Menyimpan…';
    try {
      await DK.request('/api/admin/donations', {
        method: 'POST',
        body: {
          campaign_id: campaignId,
          donor_name: $('#dName').value.trim() || ANON_LABEL,
          amount,
          method: $('#dMethod').value,
          donated_at: $('#dDate').value,
          note: $('#dNote').value.trim(),
        },
      });
      closeModal(donationModal);
      toast('Donasi tercatat dan total program diperbarui.');
      await refreshAll();
    } catch (error) {
      showError(donationError, errorText(error));
    } finally {
      button.disabled = false;
      button.textContent = 'Simpan donasi';
    }
  });

  /* ---------- penyaluran ---------- */

  const PAYOUT_STATUS = {
    distributed: { label: 'Tersalurkan', cls: 'is-published' },
    planned: { label: 'Rencana', cls: 'is-draft' },
  };

  const MAX_PROOFS = 6;
  const MAX_PDF_BYTES = 3300000;
  let payoutProofs = [];
  let payoutUploading = 0;
  let payoutProofSession = 0;

  function renderPayouts() {
    const rows = state.payouts;
    const body = $('#payoutRows');
    if (!body) return;
    $('#payoutEmpty').hidden = rows.length !== 0;
    body.innerHTML = rows.map((item) => {
      const status = PAYOUT_STATUS[item.status] || PAYOUT_STATUS.distributed;
      const proofs = Array.isArray(item.proofs) ? item.proofs : [];
      const docInfo = [];
      if (item.narrative) docInfo.push('Narasi');
      const photos = proofs.filter((proof) => proof.kind === 'image').length;
      const pdfs = proofs.filter((proof) => proof.kind === 'pdf').length;
      if (photos) docInfo.push(`${photos} foto`);
      if (pdfs) docInfo.push(`${pdfs} PDF`);
      const docNote = docInfo.length ? `<span class="payout-proof-note">${docInfo.join(' \u00B7 ')}</span>` : '';
      return `
      <tr>
        <td>${escape(DK.formatDate(item.distributed_at))}</td>
        <td>${escape(campaignTitle(item.campaign_id))}</td>
        <td>${escape(item.purpose || '-')}${docNote}</td>
        <td>${Number(item.beneficiaries || 0).toLocaleString('id-ID')}</td>
        <td><strong>${escape(rupiah(item.amount))}</strong></td>
        <td><span class="status-pill ${status.cls}">${status.label}</span></td>
        <td class="td-actions">
          <button type="button" class="row-btn" data-payout-delete="${item.id}" title="Hapus penyaluran" aria-label="Hapus penyaluran">
            <svg class="icon"><use href="#i-trash"/></svg>
          </button>
        </td>
      </tr>`;
    }).join('');
  }

  const payoutModal = $('#payoutModal');
  const payoutForm = $('#payoutForm');
  const payoutError = $('#payoutError');
  const proofListEl = $('#pProofList');
  const proofInput = $('#pProofInput');
  const proofCount = $('#pProofCount');

  function renderPayoutProofs() {
    if (!proofListEl) return;
    const uploading = payoutUploading > 0 ? '<div class="proof-uploading">Mengunggah dokumentasi…</div>' : '';
    proofListEl.innerHTML = payoutProofs.map((proof, index) => (proof.kind === 'pdf'
      ? `<div class="proof-item is-pdf">
          <span class="proof-item-tag"><svg class="icon"><use href="#i-doc"/></svg>PDF</span>
          <span class="proof-item-name">${escape(proof.label || 'Dokumen.pdf')}</span>
          <button type="button" class="proof-remove" data-proof-remove="${index}" aria-label="Hapus dokumen"><svg class="icon"><use href="#i-close"/></svg></button>
        </div>`
      : `<div class="proof-item is-image">
          <img src="${escape(DK.imageUrl(proof.url))}" alt="">
          <button type="button" class="proof-remove" data-proof-remove="${index}" aria-label="Hapus foto"><svg class="icon"><use href="#i-close"/></svg></button>
        </div>`)).join('') + uploading;
    proofListEl.hidden = payoutProofs.length === 0 && payoutUploading === 0;
    if (proofCount) proofCount.textContent = `${payoutProofs.length}/${MAX_PROOFS} file`;
  }

  function readFileBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
      reader.onerror = () => reject(new Error('read_error'));
      reader.readAsDataURL(file);
    });
  }

  function openPayout() {
    payoutForm.reset();
    clearError(payoutError);
    payoutProofSession += 1;
    payoutProofs = [];
    payoutUploading = 0;
    renderPayoutProofs();
    const select = $('#pCampaign');
    select.innerHTML = state.campaigns.length
      ? state.campaigns.map((item) => `<option value="${item.id}">${escape(item.title)}</option>`).join('')
      : '<option value="">Belum ada program</option>';
    const today = new Date();
    $('#pDate').value = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    $('#pStatus').value = 'distributed';
    openModal(payoutModal);
    window.setTimeout(() => $('#pAmount').focus(), 80);
  }

  $('#newPayoutBtn').addEventListener('click', () => {
    if (!state.campaigns.length) return toast('Buat program terlebih dahulu sebelum mencatat penyaluran.', 'error');
    openPayout();
  });

  $$('[data-close-payout]').forEach((el) => el.addEventListener('click', () => closeModal(payoutModal)));

  proofInput.addEventListener('change', async () => {
    const files = Array.from(proofInput.files || []);
    proofInput.value = '';
    if (!files.length) return;
    const room = MAX_PROOFS - payoutProofs.length - payoutUploading;
    if (room <= 0) return toast(`Maksimal ${MAX_PROOFS} file dokumentasi.`, 'error');
    if (files.length > room) toast(`Hanya ${room} file pertama yang diunggah (maks. ${MAX_PROOFS} file).`, 'error');
    const session = payoutProofSession;
    let uploaded = 0;
    for (const file of files.slice(0, room)) {
      const isImage = /^image\/(jpeg|png|webp)$/.test(file.type);
      const isPdf = file.type === 'application/pdf';
      if (!isImage && !isPdf) {
        toast(`Format ${file.name} tidak didukung. Gunakan JPG, PNG, WebP, atau PDF.`, 'error');
        continue;
      }
      if (isPdf && file.size > MAX_PDF_BYTES) {
        toast(`PDF ${file.name} melebihi 3 MB. Perkecil dulu lalu pilih lagi.`, 'error');
        continue;
      }
      payoutUploading += 1;
      renderPayoutProofs();
      try {
        let payload;
        if (isPdf) {
          const base64 = await readFileBase64(file);
          payload = { mime: 'application/pdf', data_base64: base64 };
        } else {
          const base64 = await compressImage(file);
          payload = { mime: 'image/jpeg', data_base64: base64 };
        }
        const data = await DK.request('/api/admin/media', { method: 'POST', body: payload });
        if (session !== payoutProofSession) continue;
        payoutProofs.push({ url: data.url, kind: isPdf ? 'pdf' : 'image', label: isPdf ? file.name.slice(0, 80) : '' });
        uploaded += 1;
      } catch (error) {
        if (session === payoutProofSession) {
          toast(error?.code === 'payload_too_large' ? `Ukuran ${file.name} terlalu besar. Pilih file lain.` : `Gagal mengunggah ${file.name}.`, 'error');
        }
      } finally {
        if (session === payoutProofSession) {
          payoutUploading -= 1;
          renderPayoutProofs();
        }
      }
    }
    if (uploaded && session === payoutProofSession) toast(`${uploaded} dokumentasi berhasil diunggah.`);
  });

  proofListEl.addEventListener('click', (event) => {
    const button = event.target.closest('[data-proof-remove]');
    if (!button) return;
    const index = Number(button.dataset.proofRemove);
    if (!Number.isInteger(index) || index < 0) return;
    payoutProofs.splice(index, 1);
    renderPayoutProofs();
  });

  payoutForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(payoutError);
    const campaignId = $('#pCampaign').value;
    const amount = Number($('#pAmount').value);
    const purpose = $('#pPurpose').value.trim();
    if (!campaignId) return showError(payoutError, 'Pilih program terlebih dahulu.');
    if (!amount || amount < 1) return showError(payoutError, 'Nominal penyaluran harus lebih dari 0.');
    if (purpose.length < 3) return showError(payoutError, 'Tujuan penyaluran minimal 3 karakter.');
    if (payoutUploading > 0) return showError(payoutError, 'Tunggu unggahan dokumentasi selesai terlebih dahulu.');

    const button = $('#payoutSubmit');
    button.disabled = true;
    button.textContent = 'Menyimpan…';
    try {
      await DK.request('/api/admin/disbursements', {
        method: 'POST',
        body: {
          campaign_id: campaignId,
          amount,
          purpose,
          narrative: $('#pNarrative').value.trim(),
          proofs: payoutProofs,
          beneficiaries: Number($('#pBeneficiaries').value) || 0,
          status: $('#pStatus').value,
          distributed_at: $('#pDate').value,
        },
      });
      closeModal(payoutModal);
      toast('Penyaluran tercatat dan rekap program diperbarui.');
      await refreshAll();
    } catch (error) {
      showError(payoutError, errorText(error));
    } finally {
      button.disabled = false;
      button.textContent = 'Simpan penyaluran';
    }
  });

  $('#payoutRows').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-payout-delete]');
    if (!button) return;
    const item = state.payouts.find((payout) => payout.id === button.dataset.payoutDelete);
    if (!item) return;
    const confirmed = window.confirm(`Hapus penyaluran "${item.purpose}" sebesar ${rupiah(item.amount)}?`);
    if (!confirmed) return;
    button.disabled = true;
    try {
      await DK.request(`/api/admin/disbursements/${item.id}`, { method: 'DELETE' });
      toast('Penyaluran dihapus.');
      await refreshAll();
    } catch (error) {
      toast(errorText(error), 'error');
      button.disabled = false;
    }
  });

  /* ---------- donatur ---------- */

  const donorTime = (iso) => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? ''
      : date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  /* Satu baris untuk satu donasi. Nama "Teman Baik" yang berulang tetap
     terbaca sebagai transaksi berbeda lewat kode referensi dan waktunya. */
  function renderDonors() {
    const rows = state.donors;
    const body = $('#donorRows');
    const empty = $('#donorEmpty');
    const picker = $('#donorCampaign');
    const query = $('#donorSearch').value.trim().toLowerCase();

    const names = Array.from(new Set(rows.map((item) => item.campaign_title))).sort();
    const signature = names.join('|');
    if (picker.dataset.set !== signature) {
      picker.dataset.set = signature;
      picker.innerHTML = `<option value="all">Semua program</option>${
        names.map((name) => `<option value="${escape(name)}">${escape(name)}</option>`).join('')}`;
    }
    const picked = picker.value === 'all' || names.includes(picker.value) ? picker.value : 'all';
    const waNumbers = matchContacts(rows);
    const paired = rows.map((item, index) => ({ item, wa: waNumbers[index] }));

    const shown = paired.filter((entry) => {
      const item = entry.item;
      if (picked !== 'all' && item.campaign_title !== picked) return false;
      if (!query) return true;
      return `#${item.ref} ${donorLabel(item.name)} ${item.campaign_title} ${item.note} ${entry.wa ? entry.wa.whatsapp : ''}`
        .toLowerCase().includes(query);
    });
    const total = shown.reduce((sum, entry) => sum + Number(entry.item.amount || 0), 0);
    const filtered = query || picked !== 'all';
    $('#donorSummary').textContent = rows.length
      ? `${shown.length} dari ${rows.length} donasi · ${rupiah(total)}`
      : 'Belum ada donasi terverifikasi.';
    empty.hidden = shown.length !== 0;
    if (!rows.length) empty.textContent = 'Data donatur muncul otomatis setelah donasi dicatat.';
    else if (filtered) empty.textContent = 'Tidak ada donasi yang cocok. Coba kata lain atau pilih "Semua program".';
    else empty.textContent = 'Belum ada donasi yang sudah diverifikasi.';
    body.innerHTML = shown.map((entry) => {
      const item = entry.item;
      const name = donorLabel(item.name);
      const digits = entry.wa ? waDigits(entry.wa.whatsapp) : '';
      return `
      <tr>
        <td>
          <div class="prog-cell">
            <span class="avatar">${escape(initials(name))}</span>
            <div>
              <strong>${escape(name)}</strong>
              <span>#${escape(item.ref)} · ${escape(METHOD_LABEL[item.method] || 'Lainnya')}</span>
            </div>
          </div>
        </td>
        <td class="donor-wa">${digits
          ? `<a class="wa-link" href="https://wa.me/${digits}" target="_blank" rel="noopener" title="Buka WhatsApp untuk ${escape(name)}">${escape(DK.formatWa(digits))}</a>`
          : '<span class="wa-missing">—</span>'}</td>
        <td class="donor-campaign">${escape(item.campaign_title)}</td>
        <td class="donor-amount"><strong>${escape(rupiah(item.amount))}</strong></td>
        <td class="donor-when">${escape(DK.formatDate(item.donated_at))}<span>${escape(donorTime(item.donated_at))}</span></td>
        <td class="cell-note"><div class="donor-note" title="${escape(item.note)}">${escape(item.note || '—')}</div></td>
      </tr>`;
    }).join('');
  }

  $('#donorSearch').addEventListener('input', renderDonors);
  $('#donorCampaign').addEventListener('change', renderDonors);

  /* ---------- hubungi donatur (CRM) ---------- */

  const CONTACT_SOURCE = { donasi: 'Formulir donasi', akun: 'Disimpan di menu Akun' };
  const waDigits = (value) => String(value || '').replace(/\D/g, '');
  const normText = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const waKey = (title, amount) => `${normText(title)}|${Math.round(Number(amount) || 0)}`;

  /* Panel Donatur juga menampilkan nomornya, tapi nomor sengaja tidak disimpan
     di tabel donasi: donasi ikut dibaca halaman publik. Jadi angkanya digabung
     dari daftar kontak yang sudah dimuat — program dan nominal harus sama,
     yang paling dekat waktunya dipakai lebih dulu, dan satu kontak hanya boleh
     dipakai satu donasi. Donasi lama (sebelum kolom nomor ada) tetap "—". */
  function matchContacts(rows) {
    const pool = new Map();
    state.contacts.forEach((item) => {
      if (!waDigits(item.whatsapp)) return;
      const key = waKey(item.campaign_title, item.amount);
      if (!pool.has(key)) pool.set(key, []);
      pool.get(key).push(item);
    });
    return rows.map((item) => {
      const list = pool.get(waKey(item.campaign_title, item.amount));
      if (!list || !list.length) return null;
      const when = Date.parse(item.donated_at) || 0;
      const note = normText(item.note);
      let best = 0;
      let bestScore = Infinity;
      list.forEach((contact, index) => {
        const sameNote = note && note === normText(contact.note) ? 0 : 1;
        const score = sameNote * 1e15 + Math.abs((Date.parse(contact.created_at) || 0) - when);
        if (score < bestScore) {
          bestScore = score;
          best = index;
        }
      });
      return list.splice(best, 1)[0];
    });
  }

  function renderContacts() {
    const body = $('#contactRows');
    if (!body) return;
    const rows = state.contacts;
    const query = $('#contactSearch').value.trim().toLowerCase();
    const filter = $('#contactFilter').value;

    const shown = rows.filter((item) => {
      if (filter === 'todo' && item.followed_at) return false;
      if (filter === 'done' && !item.followed_at) return false;
      if (!query) return true;
      return `${item.name} ${item.whatsapp} ${item.email} ${item.campaign_title} ${item.note}`
        .toLowerCase().includes(query);
    });
    const waiting = rows.filter((item) => !item.followed_at).length;

    $('#contactNotice').hidden = state.contactsReady;
    $('#contactSummary').textContent = rows.length
      ? `${shown.length} dari ${rows.length} kontak · ${numCount(waiting)} belum dihubungi`
      : 'Belum ada nomor yang masuk.';

    const empty = $('#contactEmpty');
    empty.hidden = shown.length !== 0;
    if (!rows.length) {
      empty.textContent = 'Belum ada nomor WhatsApp. Setiap donatur yang mengisi formulir donasi akan muncul di sini.';
    } else if (query || filter !== 'all') {
      empty.textContent = 'Tidak ada kontak yang cocok. Coba kata lain atau pilih "Semua kontak".';
    } else {
      empty.textContent = 'Semua kontak sudah ditandai selesai. Pilih "Semua kontak" untuk melihat daftarnya.';
    }

    body.innerHTML = shown.map((item) => {
      const digits = waDigits(item.whatsapp);
      const name = item.name || 'Teman Baik';
      const done = Boolean(item.followed_at);
      return `
      <tr>
        <td>
          <div class="prog-cell">
            <span class="avatar">${escape(initials(name))}</span>
            <div>
              <strong>${escape(name)}</strong>
              <span>${escape(CONTACT_SOURCE[item.source] || 'Formulir donasi')}${item.email ? ` · ${escape(item.email)}` : ''}</span>
            </div>
          </div>
        </td>
        <td>
          <a class="wa-link" href="https://wa.me/${digits}" target="_blank" rel="noopener"
             title="Buka WhatsApp untuk ${escape(name)}">${escape(DK.formatWa(digits))}</a>
          ${item.note ? `<span class="wa-note" title="${escape(item.note)}">${escape(item.note)}</span>` : ''}
        </td>
        <td class="contact-campaign">${escape(item.campaign_title || 'Belum pilih program')}<span>${escape(rupiah(item.amount))}</span></td>
        <td class="contact-when">
          ${escape(DK.formatDate(item.created_at))}
          <span>${escape(donorTime(item.created_at))}</span>
          <span class="status-pill ${done ? 'is-published' : 'is-draft'}">${done ? 'Sudah dihubungi' : 'Menunggu'}</span>
        </td>
        <td class="td-actions">
          <button type="button" class="row-btn" data-contact-copy="${item.id}" title="Salin nomor" aria-label="Salin nomor ${escape(name)}">
            <svg class="icon"><use href="#i-doc"/></svg>
          </button>
          <button type="button" class="row-btn${done ? ' is-done' : ''}" data-contact-follow="${item.id}" data-done="${done ? '1' : ''}"
                  title="${done ? 'Batalkan tanda sudah dihubungi' : 'Tandai sudah dihubungi'}"
                  aria-label="${done ? 'Batalkan tanda sudah dihubungi untuk' : 'Tandai sudah dihubungi untuk'} ${escape(name)}">
            <svg class="icon"><use href="#i-check"/></svg>
          </button>
          <button type="button" class="row-btn" data-contact-delete="${item.id}" title="Hapus kontak" aria-label="Hapus kontak ${escape(name)}">
            <svg class="icon"><use href="#i-trash"/></svg>
          </button>
        </td>
      </tr>`;
    }).join('');
  }

  $('#contactSearch').addEventListener('input', renderContacts);
  $('#contactFilter').addEventListener('change', renderContacts);

  $('#contactRows').addEventListener('click', async (event) => {
    const copy = event.target.closest('[data-contact-copy]');
    if (copy) {
      const hit = state.contacts.find((item) => item.id === copy.dataset.contactCopy);
      const number = hit ? waDigits(hit.whatsapp) : '';
      if (!number) return toast('Nomornya kosong, tidak ada yang bisa disalin.', 'error');
      try {
        await navigator.clipboard.writeText(`+${number}`);
        toast('Nomor disalin: +' + number);
      } catch {
        toast('Browser memblokir papan klip. Buka tautan WhatsApp di baris itu.', 'error');
      }
      return;
    }

    const follow = event.target.closest('[data-contact-follow]');
    if (follow) {
      const action = follow.dataset.done === '1' ? 'unfollow' : 'follow';
      follow.disabled = true;
      try {
        await DK.request('/api/admin/contacts', { method: 'POST', body: { action, id: follow.dataset.contactFollow } });
        toast(action === 'follow' ? 'Ditandai sudah dihubungi.' : 'Tanda sudah dihubungi dilepas.');
        await refreshAll();
      } catch (error) {
        toast(errorText(error), 'error');
        follow.disabled = false;
      }
      return;
    }

    const remove = event.target.closest('[data-contact-delete]');
    if (remove) {
      if (!window.confirm('Hapus kontak ini dari daftar tindak lanjut? Nomor donatur hilang permanen.')) return;
      remove.disabled = true;
      try {
        await DK.request('/api/admin/contacts', { method: 'POST', body: { action: 'delete', id: remove.dataset.contactDelete } });
        toast('Kontak dihapus.');
        await refreshAll();
      } catch (error) {
        toast(errorText(error), 'error');
        remove.disabled = false;
      }
    }
  });

  /* ---------- suara kebaikan ---------- */

  const initials = (value) => String(value || '')
    .split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || '?';

  const visiblePill = (isActive) => (isActive
    ? '<span class="status-pill is-published">Tampil</span>'
    : '<span class="status-pill is-draft">Disembunyikan</span>');

  function setFieldPreview(el, url, emptyText) {
    if (!url) {
      el.classList.remove('has-image');
      el.style.backgroundImage = '';
      el.innerHTML = `<span>${emptyText}</span>`;
      return;
    }
    el.classList.add('has-image');
    el.style.backgroundImage = `url("${DK.imageUrl(url).replace(/"/g, '%22')}")`;
    el.innerHTML = '';
  }

  function renderTestimonials() {
    const rows = state.testimonials;
    $('#quoteEmpty').hidden = rows.length !== 0;
    $('#quoteRows').innerHTML = rows.map((item) => `
      <tr>
        <td>${item.image_url
          ? `<img class="thumb-round" src="${escape(DK.imageUrl(item.image_url))}" alt="" loading="lazy">`
          : `<span class="thumb-none">${escape(initials(item.name))}</span>`}</td>
        <td><div class="prog-cell"><div><strong>${escape(item.name)}</strong><span>${escape(item.role || 'Tanpa jabatan')}</span></div></div></td>
        <td class="quote-cell">&ldquo;${escape(item.quote)}&rdquo;${item.detail ? `<span class="quote-detail">${escape(item.detail)}</span>` : ''}</td>
        <td class="order-cell">${Number(item.sort_order || 0)}</td>
        <td>${visiblePill(item.is_active)}</td>
        <td class="td-actions">
          <button type="button" class="row-btn" data-quote-edit="${item.id}" title="Edit kutipan" aria-label="Edit kutipan ${escape(item.name)}">
            <svg class="icon"><use href="#i-edit"/></svg>
          </button>
          <button type="button" class="row-btn" data-quote-toggle="${item.id}" title="${item.is_active ? 'Sembunyikan' : 'Tampilkan'}" aria-label="${item.is_active ? 'Sembunyikan' : 'Tampilkan'} kutipan ${escape(item.name)}">
            <svg class="icon"><use href="${item.is_active ? '#i-eye' : '#i-check'}"/></svg>
          </button>
          <button type="button" class="row-btn" data-quote-delete="${item.id}" title="Hapus kutipan" aria-label="Hapus kutipan ${escape(item.name)}">
            <svg class="icon"><use href="#i-trash"/></svg>
          </button>
        </td>
      </tr>`).join('');
  }

  const quoteModal = $('#quoteModal');
  const quoteForm = $('#quoteForm');
  const quoteError = $('#quoteError');

  function openQuote(item) {
    quoteForm.reset();
    clearError(quoteError);
    state.editingQuote = item?.id || '';
    $('#qOrder').value = Number(item?.sort_order || 0);
    $('#qActive').value = item && !item.is_active ? '0' : '1';
    $('#qImageUrl').value = item?.image_url || '';
    $('#qName').value = item?.name || '';
    $('#qRole').value = item?.role || '';
    $('#qQuote').value = item?.quote || '';
    $('#qDetail').value = item?.detail || '';
    $('#quoteModalTitle').textContent = item ? 'Edit kutipan' : 'Tambah kutipan';
    $('#quoteSubmit').textContent = item ? 'Simpan perubahan' : 'Simpan kutipan';
    setFieldPreview($('#qImagePreview'), item?.image_url || '', 'Belum ada foto');
    openModal(quoteModal);
    window.setTimeout(() => $('#qName').focus(), 60);
  }

  $('#newQuoteBtn').addEventListener('click', () => openQuote(null));
  $$('[data-close-quote]').forEach((el) => el.addEventListener('click', () => closeModal(quoteModal)));

  $('#qImageUrl').addEventListener('input', (event) => setFieldPreview($('#qImagePreview'), event.target.value.trim(), 'Belum ada foto'));
  $('#qImageClear').addEventListener('click', () => {
    $('#qImageUrl').value = '';
    setFieldPreview($('#qImagePreview'), '', 'Belum ada foto');
  });

  $('#qImageFile').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast('Format foto harus JPG, PNG, atau WebP.', 'error');
    try {
      toast('Mengunggah foto…');
      const data = await DK.request('/api/admin/media', {
        method: 'POST',
        body: { mime: 'image/jpeg', data_base64: await compressImage(file) },
      });
      $('#qImageUrl').value = data.url;
      setFieldPreview($('#qImagePreview'), data.url, 'Belum ada foto');
      toast('Foto berhasil diunggah.');
    } catch {
      toast('Gagal mengunggah foto. Coba gambar lain.', 'error');
    }
  });

  quoteForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(quoteError);
    const name = $('#qName').value.trim();
    const quote = $('#qQuote').value.trim();
    if (name.length < 2) return showError(quoteError, 'Nama narasumber minimal 2 karakter.');
    if (quote.length < 10) return showError(quoteError, 'Isi kutipan minimal 10 karakter.');
    const photoProblem = mediaProblem($('#qImageUrl').value);
    if (photoProblem) return showError(quoteError, photoProblem);
    const payload = {
      name,
      role: $('#qRole').value.trim(),
      quote,
      detail: $('#qDetail').value.trim(),
      image_url: $('#qImageUrl').value.trim(),
      sort_order: Number($('#qOrder').value) || 0,
      is_active: $('#qActive').value === '1',
    };
    const button = $('#quoteSubmit');
    button.disabled = true;
    button.textContent = 'Menyimpan…';
    try {
      if (state.editingQuote) {
        await DK.request(`/api/admin/testimonials/${state.editingQuote}`, { method: 'PUT', body: payload });
        toast('Kutipan diperbarui.');
      } else {
        await DK.request('/api/admin/testimonials', { method: 'POST', body: payload });
        toast('Kutipan baru ditambahkan.');
      }
      closeModal(quoteModal);
      await refreshAll();
    } catch (error) {
      showError(quoteError, errorText(error));
    } finally {
      button.disabled = false;
      button.textContent = state.editingQuote ? 'Simpan perubahan' : 'Simpan kutipan';
    }
  });

  $('#quoteRows').addEventListener('click', async (event) => {
    const edit = event.target.closest('[data-quote-edit]');
    if (edit) {
      const item = state.testimonials.find((row) => row.id === edit.dataset.quoteEdit);
      if (item) openQuote(item);
      return;
    }
    const toggle = event.target.closest('[data-quote-toggle]');
    if (toggle) {
      const item = state.testimonials.find((row) => row.id === toggle.dataset.quoteToggle);
      if (!item) return;
      toggle.disabled = true;
      try {
        await DK.request(`/api/admin/testimonials/${item.id}`, {
          method: 'PUT',
          body: {
            name: item.name, role: item.role, quote: item.quote, detail: item.detail,
            image_url: item.image_url, sort_order: item.sort_order, is_active: !item.is_active,
          },
        });
        toast(item.is_active ? 'Kutipan disembunyikan dari beranda.' : 'Kutipan ditampilkan di beranda.');
        await refreshAll();
      } catch (error) {
        toast(errorText(error), 'error');
        toggle.disabled = false;
      }
      return;
    }
    const remove = event.target.closest('[data-quote-delete]');
    if (!remove) return;
    const item = state.testimonials.find((row) => row.id === remove.dataset.quoteDelete);
    if (!item) return;
    if (!window.confirm(`Hapus kutipan dari "${item.name}"?`)) return;
    remove.disabled = true;
    try {
      await DK.request(`/api/admin/testimonials/${item.id}`, { method: 'DELETE' });
      toast('Kutipan dihapus.');
      await refreshAll();
    } catch (error) {
      toast(errorText(error), 'error');
      remove.disabled = false;
    }
  });

  /* ---------- banner beranda ---------- */

  /* Samakan aturannya dengan linkOk() di js/api.js: kesalahan harus terlihat di
     form, bukan muncul sebagai pesan umum saat menyimpan. */
  const linkProblem = (raw) => {
    const value = String(raw || '').trim();
    if (!value) return '';
    if (value.length > 300) return 'Alamat link terlalu panjang (maksimal 300 karakter).';
    if (/^https?:\/\/[^\s"'<>`]+$/i.test(value)) return '';
    if (value.startsWith('//')) return 'Alamat tidak boleh dimulai dengan //.';
    if (/^[a-z0-9][a-z0-9._~/?#=&%+-]*$/i.test(value)) return '';
    return 'Alamat harus halaman situs (contoh: program?slug=nama-program atau laporan) atau diawali https://.';
  };

  const syncTargetSelect = () => {
    const select = $('#bTarget');
    const link = $('#bLink').value.trim();
    const known = Array.from(select.options).some((opt) => opt.value && opt.value === link);
    select.value = !link ? '' : (known ? link : '__custom');
  };

  /* Kolom tujuan menampilkan nama program atau domainnya, bukan alamat mentah:
     alamat panjang membuat barisnya tinggi dan sulit dibaca. Alamat asli tetap
     ada di tooltip dan di tautannya. */
  function bannerTargetCell(item) {
    const link = String(item.link || '').trim();
    if (!link) return 'Tanpa tujuan';
    const slug = (link.match(/^program\?slug=(.+)$/i) || [])[1];
    let label = link;
    if (slug) {
      let value = slug;
      try {
        value = decodeURIComponent(slug);
      } catch {
        value = slug;
      }
      label = state.campaigns.find((row) => row.slug === value)?.title || 'Program di situs ini';
    } else if (/^https?:\/\//i.test(link)) {
      try {
        label = new URL(link).hostname;
      } catch {
        label = link;
      }
    }
    return `<a href="${escape(link)}" target="_blank" rel="noopener" title="${escape(link)}">${escape(label)}</a>`;
  }

  function renderBanners() {
    const rows = state.banners;
    const addBtn = $('#newBannerBtn');
    $('#bannerNotice').hidden = state.bannersReady;
    $('#bannerEmpty').hidden = rows.length !== 0 || !state.bannersReady;
    /* Tanpa tabelnya, menyimpan pasti gagal. Tombolnya dimatikan supaya pesan
       di atas yang dibaca, bukan error yang bikin bingung. */
    addBtn.disabled = !state.bannersReady;
    addBtn.title = state.bannersReady ? '' : 'Buat tabel banners dulu di Supabase';
    $('#bannerRows').innerHTML = rows.map((item) => `
      <tr>
        <td>${item.image_url
          ? `<img class="thumb-square" src="${escape(DK.imageUrl(item.image_url))}" alt="" loading="lazy">`
          : '<span class="thumb-none is-blank">–</span>'}</td>
        <td><div class="prog-cell"><div><strong>${escape(item.title)}</strong><span>${escape(item.badge || 'Tanpa label')}</span></div></div></td>
        <td class="cell-note">${bannerTargetCell(item)}</td>
        <td class="order-cell">${Number(item.sort_order || 0)}</td>
        <td>${visiblePill(item.is_active)}</td>
        <td class="td-actions">
          <button type="button" class="row-btn" data-banner-edit="${item.id}" title="Edit banner" aria-label="Edit banner ${escape(item.title)}">
            <svg class="icon"><use href="#i-edit"/></svg>
          </button>
          <button type="button" class="row-btn" data-banner-toggle="${item.id}" title="${item.is_active ? 'Sembunyikan' : 'Tampilkan'}" aria-label="${item.is_active ? 'Sembunyikan' : 'Tampilkan'} banner ${escape(item.title)}">
            <svg class="icon"><use href="${item.is_active ? '#i-eye' : '#i-check'}"/></svg>
          </button>
          <button type="button" class="row-btn" data-banner-delete="${item.id}" title="Hapus banner" aria-label="Hapus banner ${escape(item.title)}">
            <svg class="icon"><use href="#i-trash"/></svg>
          </button>
        </td>
      </tr>`).join('');
  }

  const bannerModal = $('#bannerModal');
  const bannerForm = $('#bannerForm');
  const bannerError = $('#bannerError');

  function openBanner(item) {
    bannerForm.reset();
    clearError(bannerError);
    state.editingBanner = item?.id || '';
    $('#bBadge').value = item?.badge || '';
    $('#bTitle').value = item?.title || '';
    $('#bBody').value = item?.body || '';
    $('#bImageUrl').value = item?.image_url || '';
    $('#bLink').value = item?.link || '';
    $('#bOrder').value = Number(item?.sort_order || 0);
    $('#bActive').value = item && !item.is_active ? '0' : '1';
    $('#bTarget').innerHTML = `<option value="">— Pilih program —</option>${programTargetOptions()}<option value="__custom">Link lain (ketik sendiri)</option>`;
    syncTargetSelect();
    $('#bannerModalTitle').textContent = item ? 'Edit banner' : 'Tambah banner';
    $('#bannerSubmit').textContent = item ? 'Simpan perubahan' : 'Simpan banner';
    setFieldPreview($('#bImagePreview'), item?.image_url || '', 'Belum ada gambar');
    openModal(bannerModal);
    window.setTimeout(() => $('#bTitle').focus(), 60);
  }

  /* Hanya program yang belum diarsip: banner menuju program arsip membingungkan donatur. */
  function programTargetOptions() {
    return state.campaigns
      .filter((item) => item.status !== 'archived' && item.slug)
      .map((item) => `<option value="program?slug=${encodeURIComponent(item.slug)}">${escape(item.title)}</option>`)
      .join('') || '<option value="" disabled>Belum ada program</option>';
  }

  $('#newBannerBtn').addEventListener('click', () => openBanner(null));
  $$('[data-close-banner]').forEach((el) => el.addEventListener('click', () => closeModal(bannerModal)));

  $('#bImageUrl').addEventListener('input', (event) => setFieldPreview($('#bImagePreview'), event.target.value.trim(), 'Belum ada gambar'));
  $('#bImageClear').addEventListener('click', () => {
    $('#bImageUrl').value = '';
    setFieldPreview($('#bImagePreview'), '', 'Belum ada gambar');
  });

  $('#bImageFile').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast('Format gambar harus JPG, PNG, atau WebP.', 'error');
    try {
      toast('Mengunggah gambar…');
      const data = await DK.request('/api/admin/media', {
        method: 'POST',
        body: { mime: 'image/jpeg', data_base64: await compressImage(file) },
      });
      $('#bImageUrl').value = data.url;
      setFieldPreview($('#bImagePreview'), data.url, 'Belum ada gambar');
      toast('Gambar berhasil diunggah.');
    } catch {
      toast('Gagal mengunggah gambar. Coba file lain.', 'error');
    }
  });

  $('#bTarget').addEventListener('change', (event) => {
    const value = event.target.value;
    if (value === '__custom') { $('#bLink').focus(); return; }
    $('#bLink').value = value;
  });

  $('#bLink').addEventListener('input', syncTargetSelect);

  bannerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(bannerError);
    const title = $('#bTitle').value.trim();
    const image = $('#bImageUrl').value.trim();
    const link = $('#bLink').value.trim();
    if (title.replace(/\*/g, '').length < 4) return showError(bannerError, 'Judul banner minimal 4 karakter.');
    if (!image) return showError(bannerError, 'Unggah gambar atau tempel URL gambar lebih dulu.');
    const imageProblem = mediaProblem(image);
    if (imageProblem) return showError(bannerError, imageProblem);
    const addressProblem = linkProblem(link);
    if (addressProblem) return showError(bannerError, addressProblem);
    const payload = {
      badge: $('#bBadge').value.trim(),
      title,
      body: $('#bBody').value.trim(),
      image_url: image,
      link,
      sort_order: Number($('#bOrder').value) || 0,
      is_active: $('#bActive').value === '1',
    };
    const button = $('#bannerSubmit');
    button.disabled = true;
    button.textContent = 'Menyimpan…';
    try {
      if (state.editingBanner) {
        await DK.request(`/api/admin/banners/${state.editingBanner}`, { method: 'PUT', body: payload });
        toast('Banner diperbarui.');
      } else {
        await DK.request('/api/admin/banners', { method: 'POST', body: payload });
        toast('Banner baru ditambahkan.');
      }
      closeModal(bannerModal);
      await refreshAll();
    } catch (error) {
      showError(bannerError, errorText(error));
    } finally {
      button.disabled = false;
      button.textContent = state.editingBanner ? 'Simpan perubahan' : 'Simpan banner';
    }
  });

  $('#bannerRows').addEventListener('click', async (event) => {
    const edit = event.target.closest('[data-banner-edit]');
    if (edit) {
      const item = state.banners.find((row) => row.id === edit.dataset.bannerEdit);
      if (item) openBanner(item);
      return;
    }
    const toggle = event.target.closest('[data-banner-toggle]');
    if (toggle) {
      const item = state.banners.find((row) => row.id === toggle.dataset.bannerToggle);
      if (!item) return;
      toggle.disabled = true;
      try {
        await DK.request(`/api/admin/banners/${item.id}`, {
          method: 'PUT',
          body: {
            badge: item.badge, title: item.title, body: item.body, image_url: item.image_url,
            link: item.link, cta_label: item.cta_label, sort_order: item.sort_order, is_active: !item.is_active,
          },
        });
        toast(item.is_active ? 'Banner disembunyikan dari beranda.' : 'Banner ditampilkan di beranda.');
        await refreshAll();
      } catch (error) {
        toast(errorText(error), 'error');
        toggle.disabled = false;
      }
      return;
    }
    const remove = event.target.closest('[data-banner-delete]');
    if (!remove) return;
    const item = state.banners.find((row) => row.id === remove.dataset.bannerDelete);
    if (!item) return;
    if (!window.confirm(`Hapus banner "${item.title}"?`)) return;
    remove.disabled = true;
    try {
      await DK.request(`/api/admin/banners/${item.id}`, { method: 'DELETE' });
      toast('Banner dihapus.');
      await refreshAll();
    } catch (error) {
      toast(errorText(error), 'error');
      remove.disabled = false;
    }
  });

  /* ---------- pengaturan ---------- */

  $('#profileForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError($('#profileError'));
    const button = event.target.querySelector('button');
    button.disabled = true;
    try {
      const data = await DK.request('/api/admin/profile', {
        method: 'PUT',
        body: { name: $('#profileName').value.trim(), email: $('#profileEmail').value.trim() },
      });
      state.admin = data.admin;
      $('#sideName').textContent = state.admin.name;
      $('#sideEmail').textContent = state.admin.email;
      $('#sideAvatar').textContent = String(state.admin.name)
        .split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || 'AD';
      toast('Profil diperbarui.');
    } catch (error) {
      showError($('#profileError'), errorText(error));
    } finally {
      button.disabled = false;
    }
  });

  $('#passwordForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError($('#passwordError'));
    const button = event.target.querySelector('button');
    button.disabled = true;
    try {
      const next = $('#passwordNext').value;
      await DK.request('/api/admin/password', {
        method: 'POST',
        body: { current: $('#passwordCurrent').value, next },
      });
      if (state.admin && state.admin.email) saveToPasswordManager(state.admin.email, next, state.admin.name);
      event.target.reset();
      toast('Kata sandi diperbarui. Sesi lain sudah dikeluarkan.');
    } catch (error) {
      showError($('#passwordError'), errorText(error.code === 'invalid_credentials' ? 'Kata sandi saat ini salah.' : error.code));
    } finally {
      button.disabled = false;
    }
  });

  $('#revokeSessionsBtn').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const res = await DK.request('/api/admin/sessions/revoke-others', { method: 'POST' });
      toast(res.revoked === null ? 'Sesi lain sudah dikeluarkan.'
        : (res.revoked ? `${res.revoked} sesi lain berhasil dikeluarkan.` : 'Tidak ada sesi lain yang aktif.'));
    } catch (error) {
      toast(errorText(error));
    } finally {
      button.disabled = false;
    }
  });

  /* ---------- util ---------- */

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const open = $('.admin-modal.is-open');
    if (open) closeModal(open);
    $('#sidebar').classList.remove('is-open');
  });

  document.addEventListener('click', (event) => {
    if (window.innerWidth > 980) return;
    const sidebar = $('#sidebar');
    if (!sidebar.classList.contains('is-open')) return;
    if (sidebar.contains(event.target) || event.target.closest('#sidebarToggle')) return;
    sidebar.classList.remove('is-open');
  });

  boot();
})();
