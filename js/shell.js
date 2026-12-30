/* =========================================================
   DariKitaUntukSesama — app shell (top bar, tab bawah, sheet)
   Dipakai di semua halaman publik. Tidak butuh build step.
   ========================================================= */

(() => {
  'use strict';

  const DK = window.DK;
  const t = (key, vars) => (window.DKI18n ? window.DKI18n.t(key, vars) : key);
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const catLabel = (value) => (window.DKI18n && window.DKI18n.category(value)) || DK.categoryLabel(value);

  const ICONS = `
<svg class="svg-sprite" aria-hidden="true" focusable="false">
  <symbol id="sh-home" viewBox="0 0 24 24"><path d="M4 10.6 12 4l8 6.6V20a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-9.4Z"/></symbol>
  <symbol id="sh-grid" viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></symbol>
  <symbol id="sh-chart" viewBox="0 0 24 24"><path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/></symbol>
  <symbol id="sh-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></symbol>
  <symbol id="sh-heart" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.7-9.8-9.2C.8 8.7 2.7 5 6.4 5c2.2 0 3.7 1.3 4.6 2.6.9-1.3 2.4-2.6 4.6-2.6 3.7 0 5.6 3.7 4.2 6.8C19.5 16.3 12 21 12 21z"/></symbol>
  <symbol id="sh-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.4"/><path d="m16 16 4 4"/></symbol>
  <symbol id="sh-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
  <symbol id="sh-chevron" viewBox="0 0 24 24"><path d="m9.5 6 6 6-6 6"/></symbol>
  <symbol id="sh-user" viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20c1-3.6 3.8-5.4 7.2-5.4S18.2 16.4 19.2 20"/></symbol>
  <symbol id="sh-wa" viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8.7 19.4L4 20Z"/><path d="M9 10.5c.6 2.6 2.6 4.6 5.2 5.2l1-1.6 1.8.8v1.4c-3.9.6-8.6-4-8-8l1.4-.1.8 1.8-1.2.5Z" fill="currentColor" stroke="none"/></symbol>
  <symbol id="sh-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.2"/><path d="M3.8 12h16.4M12 3.8c2.4 2.6 2.4 13.8 0 16.4-2.4-2.6-2.4-13.8 0-16.4Z"/></symbol>
  <symbol id="sh-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7.5 8.5 6 8.5-6"/></symbol>
  <symbol id="sh-hand" viewBox="0 0 24 24"><path d="M7 11V5.6a1.6 1.6 0 0 1 3.2 0V11m0-1.2V4.4a1.6 1.6 0 0 1 3.2 0V11m0-1.4V6.4a1.6 1.6 0 0 1 3.2 0V14a6 6 0 0 1-6 6h-1a5 5 0 0 1-4.3-2.5L4 14.6a1.7 1.7 0 0 1 2.7-2l1.4 1.8"/></symbol>
  <symbol id="sh-pin" viewBox="0 0 24 24"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></symbol>
</svg>`;

  const NAV = [
    { id: 'beranda', href: './', label: 'Beranda', icon: 'sh-home' },
    { id: 'program', href: 'program', label: 'Program', icon: 'sh-grid' },
    { id: 'laporan', href: 'laporan', label: 'Laporan', icon: 'sh-chart' },
  ];

  /* Tautan halaman lain sudah ada di footer setiap halaman, jadi sheet Menu
     hanya menyimpan akun dan kanal kontak langsung. */
  const MENU = [
    { group: 'Hubungi', items: [
      { href: 'https://wa.me/6287720546507', label: 'WhatsApp: +62 877 2054 6507', icon: 'sh-wa', ext: true },
      { href: 'mailto:aupii.projects@gmail.com', label: 'Email kami', icon: 'sh-mail' },
    ] },
  ];

  /* ---------- Mount ---------- */

  function wrapContent() {
    if ($('.app-frame')) return;
    const frame = document.createElement('div');
    frame.className = 'app-frame';
    const keep = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE']);
    while (document.body.firstChild) {
      const node = document.body.firstChild;
      if (node.nodeType === 1 && keep.has(node.tagName)) { document.body.appendChild(node); break; }
      frame.appendChild(node);
    }
    document.body.appendChild(frame);
    return frame;
  }

  function build(frame) {
    document.body.insertAdjacentHTML('beforeend', ICONS);

    const page = document.body.dataset.page || 'beranda';

    frame.insertAdjacentHTML('afterbegin', `
      <header class="app-top">
        <div class="app-top-row">
          <a class="app-brand" href="./" aria-label="${t('DariKitaUntukSesama — kembali ke beranda')}">
            <span class="app-brand-mark" aria-hidden="true">DK</span>
          </a>
          <div class="app-top-actions">
            <button type="button" class="app-icon-btn" id="appSearchBtn" aria-expanded="false" aria-controls="appSearchPop" aria-label="Cari program">
              <svg class="icon"><use href="#sh-search"/></svg>
            </button>
            <div class="app-lang" role="group" aria-label="${t('Pilih bahasa')}">
              <button type="button" class="app-lang-opt" data-lang-set="id">ID</button>
              <button type="button" class="app-lang-opt" data-lang-set="en">EN</button>
            </div>
          </div>
        </div>
        <div class="app-search-pop" id="appSearchPop" hidden>
          <div class="app-search-pop-field">
            <svg class="icon"><use href="#sh-search"/></svg>
            <input type="search" id="appSearchInput" placeholder="Ketik nama program, bidang, atau kota" autocomplete="off" aria-label="Cari program">
            <button type="button" class="app-search-pop-x" id="appSearchClose" aria-label="Tutup"><svg class="icon"><use href="#sh-close"/></svg></button>
          </div>
          <div class="m-list" id="appSearchResults"></div>
        </div>
      </header>
    `);

    document.body.insertAdjacentHTML('beforeend', `
      <a class="app-home-fab" href="./" id="homeFab" aria-label="${t('DariKitaUntukSesama — kembali ke beranda')}">
        <span class="app-brand-mark" aria-hidden="true">DK</span>
      </a>
      <nav class="app-tabs" aria-label="Navigasi utama">
        <button type="button" class="app-tab${page === NAV[0].id ? ' is-active' : ''}" data-go="${NAV[0].href}">
          <svg class="icon"><use href="#${NAV[0].icon}"/></svg>${t(NAV[0].label)}
        </button>
        <button type="button" class="app-tab${page === NAV[1].id ? ' is-active' : ''}" data-go="${NAV[1].href}">
          <svg class="icon"><use href="#${NAV[1].icon}"/></svg>${t(NAV[1].label)}
        </button>
        <button type="button" class="app-tab-cta" data-open-donate>
          <span><svg class="icon"><use href="#sh-heart"/></svg></span>${t('Donasi')}
        </button>
        <button type="button" class="app-tab${page === NAV[2].id ? ' is-active' : ''}" data-go="${NAV[2].href}">
          <svg class="icon"><use href="#${NAV[2].icon}"/></svg>${t(NAV[2].label)}
        </button>
        <button type="button" class="app-tab" data-open-sheet="menu">
          <svg class="icon"><use href="#sh-menu"/></svg>${t('Menu')}
        </button>
      </nav>
      ${menuSheet()}
      ${accountSheet()}
    `);
  }

  function menuSheet() {
    const groups = MENU.map((section) => `
      <div class="menu-group">
        <h3>${t(section.group)}</h3>
        <div class="menu-list">
          ${section.items.map((item) => `
            <a class="menu-item" href="${item.href}"${item.ext ? ' target="_blank" rel="noopener"' : ''}>
              <svg class="icon"><use href="#${item.icon}"/></svg>${t(item.label)}
              ${item.ext ? '' : '<svg class="icon menu-tail"><use href="#sh-chevron"/></svg>'}
            </a>`).join('')}
        </div>
      </div>`).join('');

    return `
      <div class="sheet" id="sheetMenu" role="dialog" aria-modal="true" aria-labelledby="sheetMenuTitle">
        <div class="sheet-backdrop" data-close-sheet></div>
        <div class="sheet-panel">
          <div class="sheet-grip"></div>
          <div class="sheet-head">
            <h2 id="sheetMenuTitle">${t('Menu')}</h2>
            <button type="button" class="sheet-close" data-close-sheet aria-label="${t('Tutup')}"><svg class="icon"><use href="#sh-close"/></svg></button>
          </div>
          <div class="menu-lead">
            <button type="button" class="menu-item" data-open-sheet="account">
              <svg class="icon"><use href="#sh-user"/></svg>${t('Akun donatur')}
              <svg class="icon menu-tail"><use href="#sh-chevron"/></svg>
            </button>
          </div>
          ${groups}
        </div>
      </div>`;
  }

  function accountSheet() {
    return `
      <div class="sheet" id="sheetAccount" role="dialog" aria-modal="true" aria-labelledby="sheetAccountTitle">
        <div class="sheet-backdrop" data-close-sheet></div>
        <div class="sheet-panel">
          <div class="sheet-grip"></div>
          <div class="sheet-head">
            <h2 id="sheetAccountTitle">${t('Akun donatur')}</h2>
            <button type="button" class="sheet-close" data-close-sheet aria-label="${t('Tutup')}"><svg class="icon"><use href="#sh-close"/></svg></button>
          </div>
          <div id="accountBody"></div>
        </div>
      </div>`;
  }

  /* ---------- Sheet kontrol ---------- */

  let openName = '';

  function openSheet(name) {
    const sheet = document.getElementById(`sheet${name.charAt(0).toUpperCase()}${name.slice(1)}`);
    if (!sheet) return;
    closeSheet();
    sheet.classList.add('is-open');
    openName = name;
    document.body.classList.add('modal-open');
    if (name === 'account') renderAccount();
  }

  function closeSheet() {
    document.querySelectorAll('.sheet.is-open').forEach((sheet) => sheet.classList.remove('is-open'));
    openName = '';
    if (!document.querySelector('.modal.is-open')) document.body.classList.remove('modal-open');
  }

  function syncLangButtons() {
    const lang = (window.DKI18n && window.DKI18n.lang) || 'id';
    document.querySelectorAll('.app-lang [data-lang-set]').forEach((btn) => {
      const on = btn.dataset.langSet === lang;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------- Pencarian ---------- */

  let campaignCache = null;

  async function campaigns() {
    if (campaignCache) return campaignCache;
    try {
      const data = await DK.request('/api/campaigns');
      campaignCache = data.items || [];
    } catch {
      campaignCache = [];
    }
    return campaignCache;
  }

  function resultCard(item) {
    const pct = DK.progressOf(item);
    const href = `program?slug=${encodeURIComponent(item.slug)}`;
    return `
      <article class="m-card">
        <a class="m-card-media" href="${href}" tabindex="-1" aria-hidden="true">
          <img src="${DK.escapeHtml(DK.imageUrl(item.image_url))}" alt="" loading="lazy">
        </a>
        <div class="m-card-body">
          <h3><a href="${href}">${DK.escapeHtml(item.title)}</a></h3>
          <p class="m-card-meta">${DK.escapeHtml(`${catLabel(item.category)}${item.location ? ` · ${item.location}` : ''}`)}</p>
          <div class="m-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
            <i style="width:${pct}%"></i>
          </div>
          <div class="m-card-foot">
            <div class="m-card-sum">
              <span class="m-card-raised">${DK.formatRupiah(item.raised_amount)}</span>
              <span class="m-card-sub">${item.donor_count || 0} ${t('donatur')}</span>
            </div>
          </div>
        </div>
      </article>`;
  }

  /* Salah ketik tetap diarahkan ke program terdekat: tiap kata dibandingkan
     satu per satu, dan kalau terlalu jauh yang tampil program prioritas. */
  const clean = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  /* Satu huruf cukup untuk kata pendek; dua-tiga hanya untuk kata panjang. */
  const tolerance = (word) => (word.length <= 6 ? 1 : word.length <= 9 ? 2 : 3);

  function editDistance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
      const row = [i];
      let best = i;
      for (let j = 1; j <= b.length; j += 1) {
        row[j] = Math.min(row[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (row[j] < best) best = row[j];
      }
      if (best > limit) return limit + 1;
      prev = row;
    }
    return prev[b.length];
  }

  function closestWord(term, words) {
    let found = null;
    let foundScore = Infinity;
    words.forEach((word) => {
      if (word.length < 3) return;
      const score = word.startsWith(term) || term.startsWith(word)
        ? 0
        : editDistance(term, word, tolerance(term));
      if (score <= tolerance(term) && score < foundScore) {
        foundScore = score;
        found = word;
      }
    });
    return found;
  }

  function searchItems(query, items) {
    const rows = items.map((item) => ({
      item,
      text: clean(`${item.title} ${item.location} ${item.excerpt} ${DK.categoryLabel(item.category)} ${catLabel(item.category)}`),
    }));
    rows.forEach((row) => { row.words = row.text.split(' '); });

    const direct = rows.filter((row) => row.text.includes(query));
    if (direct.length) return { list: direct.map((row) => row.item) };

    const terms = query.split(' ').filter(Boolean);
    const fixes = new Set();
    const fuzzy = rows.filter((row) => terms.every((term) => {
      const hit = closestWord(term, row.words);
      if (!hit) return false;
      if (hit !== term) fixes.add(hit);
      return true;
    })).map((row) => row.item);
    if (fuzzy.length) return { list: fuzzy, fixed: Array.from(fixes).join(', ') };

    const priority = items.filter((item) => item.urgent || Number(item.featured_order) > 0);
    return priority.length ? { list: priority.slice(0, 4), fallback: true } : { list: [] };
  }

  async function runSearch(term) {
    const box = $('#appSearchResults');
    if (!box) return;
    const items = await campaigns();
    const query = clean(term);
    const result = query ? searchItems(query, items) : { list: items.slice(0, 4) };
    const note = result.fixed ? t('searchFixed', { word: DK.escapeHtml(result.fixed) })
      : result.fallback ? t('searchFallback') : '';
    const cards = result.list.map(resultCard).join('');
    box.innerHTML = cards
      ? `${note ? `<p class="m-hint">${note}</p>` : ''}${cards}`
      : `<p class="m-card-meta">${t('Program tidak ketemu. Coba kata lain, misalnya “air” atau “beasiswa”.')}</p>`;
  }

  /* ---------- Popup pencarian (muncul di kiri, bukan dari bawah) ---------- */

  function searchOpen() {
    const pop = $('#appSearchPop');
    if (!pop) return;
    closeSheet();
    pop.hidden = false;
    document.body.classList.add('search-open');
    void pop.offsetWidth; /* flush gaya dulu supaya transisi mulai dari posisi tertutup */
    pop.classList.add('is-open');
    const btn = $('#appSearchBtn');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    runSearch($('#appSearchInput')?.value || '');
    window.setTimeout(() => $('#appSearchInput')?.focus(), 40);
  }

  function searchClose() {
    const pop = $('#appSearchPop');
    if (!pop || pop.hidden) return;
    pop.classList.remove('is-open');
    document.body.classList.remove('search-open');
    const btn = $('#appSearchBtn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    window.setTimeout(() => { if (!pop.classList.contains('is-open')) pop.hidden = true; }, 220);
  }

  /* ---------- Akun ---------- */

  function renderAccount() {
    const body = $('#accountBody');
    if (!body) return;
    const acc = window.DKAccount;
    if (!acc) {
      body.innerHTML = `<p class="acc-hint">${t('Masuk dengan Google belum diaktifkan pada salinan ini.')}</p>`;
      return;
    }
    body.innerHTML = acc.renderSheet();
    acc.bind(body);
  }

  /* ---------- Events ---------- */

  document.addEventListener('click', (event) => {
    if (event.target.closest('#appSearchBtn')) {
      const pop = $('#appSearchPop');
      if (pop && pop.hidden) searchOpen(); else searchClose();
      return;
    }
    if (event.target.closest('#appSearchPop')) {
      if (event.target.closest('#appSearchClose')) searchClose();
      return;
    }
    searchClose();

    if (!document.getElementById('donateModal') && event.target.closest('[data-open-donate]')) {
      event.preventDefault();
      window.location.href = 'program';
      return;
    }

    const sheetBtn = event.target.closest('[data-open-sheet]');
    if (sheetBtn) { event.preventDefault(); openSheet(sheetBtn.dataset.openSheet); return; }

    if (event.target.closest('[data-close-sheet]')) { closeSheet(); return; }

    const go = event.target.closest('[data-go]');
    if (go) { window.location.href = go.dataset.go; return; }

    if (event.target.closest('[data-lang-set]')) window.setTimeout(syncLangButtons, 10);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    searchClose();
    if (openName) closeSheet();
  });

  document.addEventListener('input', (event) => {
    if (event.target.id === 'appSearchInput') runSearch(event.target.value);
  });

  document.addEventListener('dks:account', () => { if (openName === 'account') renderAccount(); });
  document.addEventListener('dks:langchange', () => {
    syncLangButtons();
    if (openName === 'account') renderAccount();
    const pop = $('#appSearchPop');
    if (pop && !pop.hidden) runSearch($('#appSearchInput')?.value || '');
  });

  /* Hanya logo yang ikut melayang sebagai jalan pulang; pencarian dan pilihan
     bahasa tetap tergulung bersama halaman. Muncul setelah digulir cukup dalam. */
  function watchHomeFab() {
    const fab = $('#homeFab');
    if (!fab) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sync = () => fab.classList.toggle('is-show', window.scrollY > 200);
    window.addEventListener('scroll', sync, { passive: true });
    fab.addEventListener('click', (event) => {
      if (document.body.dataset.page !== 'beranda') return;
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
    sync();
  }

  /* ---------- Dokumen FAQ / privasi / syarat ---------- */

  function openFromHash() {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const box = document.getElementById(id);
    if (!box || box.tagName !== 'DETAILS') return;
    box.open = true;
    window.setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  }

  window.addEventListener('hashchange', openFromHash);

  function boot() {
    const frame = wrapContent();
    build(frame);
    syncLangButtons();
    openFromHash();
    watchHomeFab();
    window.DKShell = { openSheet, closeSheet, renderAccount };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
