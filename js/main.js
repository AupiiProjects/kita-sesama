/* =========================================================
   DariKitaUntukSesama — interaksi halaman utama (mobile)
   ========================================================= */

(() => {
  'use strict';

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DK = window.DK;
  const t = (key, vars) => (window.DKI18n ? window.DKI18n.t(key, vars) : key);
  const catLabel = (value) => (window.DKI18n && window.DKI18n.category(value)) || DK.categoryLabel(value);
  const daysText = (deadline) => (window.DKI18n ? window.DKI18n.daysLeft(deadline) : DK.daysLeft(deadline));

  /* ---------- Sorotan: rail + dots ---------- */

  const rail = $('#heroRail');
  const dotsWrap = $('#heroDots');
  let bannerItems = [];
  let heroTimer = null;
  let heroPaused = false;

  const heroDots = () => (dotsWrap ? Array.from(dotsWrap.children) : []);

  const syncHeroDots = () => {
    if (!rail) return;
    const dots = heroDots();
    const width = rail.clientWidth || 1;
    const index = Math.min(dots.length - 1, Math.round(rail.scrollLeft / width));
    dots.forEach((dot, i) => dot.classList.toggle('is-on', i === index));
  };

  const stopHeroTimer = () => {
    if (heroTimer) {
      window.clearInterval(heroTimer);
      heroTimer = null;
    }
  };

  const startHeroTimer = () => {
    stopHeroTimer();
    if (!rail || reducedMotion) return;
    heroTimer = window.setInterval(() => {
      const count = heroDots().length;
      if (heroPaused || document.hidden || count < 2) return;
      const width = rail.clientWidth || 1;
      const next = (Math.round(rail.scrollLeft / width) + 1) % count;
      rail.scrollTo({ left: next * width, behavior: 'smooth' });
    }, 6000);
  };

  if (rail) {
    let ticking = false;
    rail.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => { ticking = false; syncHeroDots(); });
    }, { passive: true });
    rail.addEventListener('touchstart', () => { heroPaused = true; }, { passive: true });
    rail.addEventListener('pointerdown', () => { heroPaused = true; }, { passive: true });
    window.addEventListener('pagehide', stopHeroTimer);
    syncHeroDots();
    startHeroTimer();
  }

  /* ---------- Banner dari dashboard ---------- */

  /* Tujuan banner boleh program (program?slug=…) supaya tombol Donasi ikut nama
     programnya, atau tautan situs lain. Kalau daftarnya kosong — tabel belum ada
     atau semua banner dimatikan — slide cadangan di bawah ini yang dipakai.
     Dulu ketiga slide itu ditulis di index.html sehingga foto lama sempat
     berkedip sebelum banner dashboard tiba; sekarang rail mulai dari kerangka. */

  const FALLBACK_BANNERS = [
    {
      badge: 'Kebaikan Kecil, Perubahan Besar',
      title: 'Untuk Mereka yang *Sedang Berjuang*',
      body: 'Donasimu disalurkan ke program pendidikan, kesehatan, air bersih, dan kemanusiaan — dengan laporan yang bisa kamu cek.',
      image_url: 'assets/img/hero-anak.jpg',
      link: '#program',
    },
    {
      badge: 'Program Kemanusiaan',
      title: 'Satu Uluran Tangan, *Seribu Harapan*',
      body: 'Hadirkan rasa aman bagi anak-anak dan keluarga yang sedang melewati masa sulit.',
      image_url: 'assets/img/slide-kemanusiaan.jpg',
      link: 'laporan',
    },
    {
      badge: 'Bersama Relawan',
      title: 'Bersama, Kita Bisa *Berbuat Lebih*',
      body: 'Dari dapur umum sampai pelosok desa, kebaikan bergerak lebih jauh saat kita bergandengan tangan.',
      image_url: 'assets/img/slide-relawan.jpg',
      link: 'about',
    },
  ];

  const campaignOfLink = (link) => {
    const match = /^program\?slug=(.+)$/i.exec(String(link || '').trim());
    if (!match) return null;
    let slug = '';
    try {
      slug = decodeURIComponent(match[1]);
    } catch {
      return null;
    }
    return items.find((item) => item.slug === slug) || null;
  };

  /* Seluruh slide jadi area klik menuju tujuan banner. Tautannya dibuat lapisan
     di atas gambar dan teks, sedangkan tombol Donasi berada satu level di atasnya
     supaya tetap membuka formulir, bukan berpindah halaman. */
  const bannerMarkup = (item, index) => {
    const campaign = campaignOfLink(item.link);
    const link = String(item.link || '').trim();
    const external = /^https?:\/\//i.test(link);
    const plain = String(item.title || '').replace(/\*/g, '');
    const heading = DK.escapeHtml(item.title || '').replace(/\*([^*]+)\*/g, '<em>$1</em>');
    const target = link
      ? `<a class="m-slide-go" href="${DK.escapeHtml(link)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''} aria-label="${DK.escapeHtml(plain)}"></a>`
      : '';
    return `
      <article class="m-slide">
        <img src="${DK.escapeHtml(DK.imageUrl(item.image_url))}" alt="${DK.escapeHtml(plain)}"${index ? ' loading="lazy"' : ' fetchpriority="high"'}>
        <div class="m-slide-shade"></div>
        ${target}
        <div class="m-slide-body">
          ${item.badge ? `<span class="badge">${DK.escapeHtml(item.badge)}</span>` : ''}
          <h2>${heading}</h2>
          ${item.body ? `<p>${DK.escapeHtml(item.body)}</p>` : ''}
          <div class="m-slide-actions">
            <button type="button" class="btn btn-accent" data-open-donate${campaign ? ` data-campaign="${DK.escapeHtml(campaign.title)}"` : ''}>Donasi Sekarang</button>
          </div>
        </div>
      </article>`;
  };

  /* Kerangka digambar sebelum data tiba supaya tinggi hero tidak berubah;
     slide asli baru masuk setelah banner DAN program sama-sama siap, karena
     tombol Donasi di dalam slide butuh tahu program mana yang dituju. */
  let bannersReady = false;
  let campaignsReady = false;

  const paintSkeleton = () => {
    if (!rail) return;
    rail.setAttribute('aria-busy', 'true');
    rail.innerHTML = '<div class="m-slide-skeleton" aria-hidden="true"></div>';
  };

  const paintHero = () => {
    if (!rail || !bannersReady || !campaignsReady) return;
    const source = bannerItems.length ? bannerItems : FALLBACK_BANNERS;
    rail.removeAttribute('aria-busy');
    rail.innerHTML = source.map(bannerMarkup).join('');
    rail.scrollTo({ left: 0 });
    if (dotsWrap) {
      dotsWrap.innerHTML = source.map((_, i) => `<i${i ? '' : ' class="is-on"'}></i>`).join('');
    }
    heroPaused = false;
    syncHeroDots();
    startHeroTimer();
  };

  const loadBanners = async () => {
    try {
      const data = await DK.request('/api/banners');
      bannerItems = (Array.isArray(data?.items) ? data.items : []).filter((item) => item.title && item.image_url);
    } catch {
      bannerItems = [];
    }
    bannersReady = true;
    paintHero();
  };

  /* ---------- Kartu program ---------- */

  const cardMarkup = (item, urgentFlag = false) => {
    const progress = DK.progressOf(item);
    const href = `program?slug=${encodeURIComponent(item.slug)}`;
    const days = daysText(item.deadline);
    const meta = [catLabel(item.category), item.location].filter(Boolean).join(' · ');
    const foot = [`${item.donor_count || 0} ${t('donatur')}`, days].filter(Boolean).join(' · ');
    return `
      <article class="m-card${urgentFlag || item.urgent ? ' is-urgent' : ''}" data-category="${DK.escapeHtml(item.category)}">
        <a class="m-card-media" href="${href}" tabindex="-1" aria-hidden="true">
          <img src="${DK.escapeHtml(DK.imageUrl(item.image_url))}" alt="" loading="lazy">
        </a>
        <div class="m-card-body">
          ${urgentFlag ? `<span class="m-card-flag">${DK.escapeHtml(t('urgentFlag'))}</span>` : ''}
          <h3><a href="${href}">${DK.escapeHtml(item.title)}</a></h3>
          <p class="m-card-meta">${DK.escapeHtml(meta)}</p>
          <div class="m-progress" role="progressbar" aria-label="${DK.escapeHtml(t('progressAria', { title: item.title }))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
            <i style="width:${progress}%"></i>
          </div>
          <div class="m-card-foot">
            <div class="m-card-sum">
              <span class="m-card-raised">${DK.formatRupiah(item.raised_amount)}</span>
              <span class="m-card-sub">${DK.escapeHtml(t('collected'))} · ${DK.escapeHtml(foot)}</span>
            </div>
          </div>
        </div>
      </article>`;
  };

  const grid = $('#campaignGrid');
  const emptyState = $('#campaignEmpty');
  const noteEl = $('#campaignNote');
  const moreBtn = $('#campaignMoreBtn');
  const urgentWrap = $('#urgentWrap');
  const urgentRail = $('#urgentRail');
  const PREVIEW = 3;

  let items = [];
  let activeCategory = 'all';

  const renderPrograms = () => {
    if (!grid) return;
    const urgent = items.filter((item) => item.urgent || Number(item.featured_order) > 0).slice(0, 3);
    const showUrgent = activeCategory === 'all' && urgent.length > 0;
    const pool = showUrgent ? items.filter((item) => !urgent.includes(item)) : items;
    const matches = activeCategory === 'all' ? pool : pool.filter((item) => item.category === activeCategory);
    const shown = activeCategory === 'all' ? matches.slice(0, PREVIEW) : matches;

    grid.innerHTML = shown.map((item) => cardMarkup(item)).join('');
    if (emptyState) emptyState.hidden = (activeCategory === 'all' ? items : matches).length !== 0;

    if (moreBtn) {
      moreBtn.hidden = !(activeCategory === 'all' && matches.length > PREVIEW);
      moreBtn.textContent = t('showAllPrograms');
    }

    if (noteEl) {
      noteEl.hidden = activeCategory === 'all';
      noteEl.innerHTML = activeCategory === 'all' ? ''
        : `${DK.escapeHtml(t('categoryShowing', { cat: catLabel(activeCategory) }))} `
          + `<button type="button" class="link-btn" data-clear-category>${DK.escapeHtml(t('clearCategory'))}</button>`;
    }

    if (urgentWrap && urgentRail) {
      urgentWrap.hidden = !showUrgent;
      urgentRail.innerHTML = urgent.map((item) => cardMarkup(item, true)).join('');
    }
  };

  const setCategory = (value) => {
    activeCategory = value;
    $$('#categoryRail .m-chip').forEach((chip) => chip.classList.toggle('is-on', chip.dataset.filterLink === value));
    renderPrograms();
    if (value !== 'all') $('#program')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  $$('#categoryRail [data-filter-link]').forEach((chip) => {
    chip.addEventListener('click', () => setCategory(chip.dataset.filterLink));
  });

  if (noteEl) {
    noteEl.addEventListener('click', (event) => {
      if (event.target.closest('[data-clear-category]')) setCategory('all');
    });
  }

  const loadCampaigns = async () => {
    try {
      const data = await DK.request('/api/campaigns');
      items = Array.isArray(data?.items) ? data.items : [];
    } catch {
      items = [];
    }
    renderPrograms();
    campaignsReady = true;
    paintHero();
  };

  paintSkeleton();
  loadCampaigns();
  loadBanners();

  /* ---------- Suara kebaikan (di bawah tombol Donasi Sekarang) ---------- */

  const voicesSection = $('#voicesSection');
  const voicesHead = $('#voicesHead');
  const voiceList = $('#voiceList');
  const VOICE_LIMIT = 3;

  const initials = (name) => DK.escapeHtml(
    String(name || '?').trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '?',
  );

  const voiceMarkup = (item) => {
    const photo = item.image_url
      ? `<img class="m-voice-photo" src="${DK.escapeHtml(DK.imageUrl(item.image_url))}" alt="" loading="lazy">`
      : `<span class="m-voice-photo is-mark">${initials(item.name)}</span>`;
    const detail = String(item.detail || '').trim();
    return `
      <figure class="m-voice">
        ${photo}
        <div class="m-voice-body">
          <blockquote>${DK.escapeHtml(item.quote || '')}</blockquote>
          ${detail ? `<p>${DK.escapeHtml(detail)}</p>` : ''}
          <figcaption>
            <strong>${DK.escapeHtml(item.name || 'Teman Baik')}</strong>
            ${item.role ? `<span>${DK.escapeHtml(item.role)}</span>` : ''}
          </figcaption>
        </div>
      </figure>`;
  };

  const loadVoices = async () => {
    if (!voicesSection) return;
    const quotes = await DK.request('/api/testimonials').catch(() => null);
    const voices = quotes?.items || [];
    const hasVoices = voices.length > 0;
    voicesSection.hidden = !hasVoices;
    voicesHead.hidden = !hasVoices;
    voiceList.hidden = !hasVoices;
    voiceList.innerHTML = hasVoices ? voices.slice(0, VOICE_LIMIT).map(voiceMarkup).join('') : '';
  };

  loadVoices();

  document.addEventListener('dks:langchange', () => {
    loadCampaigns();
    loadVoices();
  });
})();
