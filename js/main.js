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

  if (rail) {
    const dots = $$('#heroDots i');
    const syncDots = () => {
      const width = rail.clientWidth || 1;
      const index = Math.min(dots.length - 1, Math.round(rail.scrollLeft / width));
      dots.forEach((dot, i) => dot.classList.toggle('is-on', i === index));
    };
    let ticking = false;
    rail.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => { ticking = false; syncDots(); });
    }, { passive: true });
    syncDots();

    if (!reducedMotion) {
      let paused = false;
      let timer = window.setInterval(() => {
        if (paused || document.hidden) return;
        const next = (Math.round(rail.scrollLeft / rail.clientWidth) + 1) % dots.length;
        rail.scrollTo({ left: next * rail.clientWidth, behavior: 'smooth' });
      }, 6000);
      rail.addEventListener('touchstart', () => { paused = true; }, { passive: true });
      rail.addEventListener('pointerdown', () => { paused = true; }, { passive: true });
      window.addEventListener('pagehide', () => window.clearInterval(timer));
      timer = null;
    }
  }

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
  };

  loadCampaigns();

  /* ---------- Suara kebaikan + mitra (di bawah tombol Donasi Sekarang) ---------- */

  const voicesSection = $('#voicesSection');
  const voicesHead = $('#voicesHead');
  const voiceList = $('#voiceList');
  const partnerStrip = $('#partnerStrip');
  const partnerRow = $('#partnerRow');
  const VOICE_LIMIT = 3;
  const PARTNER_LIMIT = 8;

  const initials = (name) => DK.escapeHtml(
    String(name || '?').trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '?',
  );

  /* Nama tidak lagi ditulis di ubin, jadi logo yang URL-nya mati akan tampak
     sebagai kotak putih kosong. error() tidak gelembung, jadi didengar lewat
     capture di wadahnya. */
  if (partnerRow) partnerRow.addEventListener('error', (event) => {
    const img = event.target;
    if (!img || img.tagName !== 'IMG') return;
    const tile = img.closest('.m-partner');
    if (!tile) return;
    const name = tile.getAttribute('aria-label') || img.alt || 'Mitra';
    img.outerHTML = `<span class="m-partner-mark" aria-hidden="true">${initials(name)}</span>`;
    if (!tile.hasAttribute('href')) tile.setAttribute('aria-label', name);
  }, true);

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
            <strong>${DK.escapeHtml(item.name || 'Sahabat Kita')}</strong>
            ${item.role ? `<span>${DK.escapeHtml(item.role)}</span>` : ''}
          </figcaption>
        </div>
      </figure>`;
  };

  /* Set kedua hanya hiasan untuk jalur berjalan, jadi tautannya tidak bisa
     difokuskan lagi supaya pembaca layar dan tab tidak mendengarnya dua kali. */
  const partnerMarkup = (item, cloned) => {
    const name = DK.escapeHtml(item.name || 'Mitra');
    /* Nama tidak ditampilkan lagi, jadi alt yang membawanya supaya pembaca
       layar tetap bisa menyebut logonya. */
    /* Tanpa loading="lazy": ubin yang belum masuk ke jendela tampil dianggap
       browser masih di luar layar (pergeseran animasi tidak dihitung), jadi
       logonya tidak pernah dimuat dan kotaknya kosong. */
    const mark = item.image_url
      ? `<img src="${DK.escapeHtml(DK.imageUrl(item.image_url))}" alt="${name}">`
      : `<span class="m-partner-mark" aria-hidden="true">${initials(item.name)}</span>`;
    /* Tanpa foto, inisial bukan teks yang bermakna: label dipasang di wadahnya. */
    const label = item.image_url ? '' : ` aria-label="${name}"`;
    const skip = cloned ? ' tabindex="-1"' : '';
    return /^https:\/\/[^\s"'<>]+$/i.test(item.website || '')
      ? `<a class="m-partner"${label} href="${DK.escapeHtml(item.website)}" target="_blank" rel="noopener nofollow"${skip} title="${name}">${mark}</a>`
      : `<span class="m-partner"${label} title="${name}">${mark}</span>`;
  };

  const PARTNER_SPEED = 26; // piksel per detik, sengaja pelan supaya terasa halus

  const runPartnerMarquee = (mitras) => {
    const first = mitras.map((item) => partnerMarkup(item, false)).join('');
    partnerRow.innerHTML = first;
    /* Diukur lewat lebar baris itu sendiri karena .m-partner-row memakai
       width: max-content. scrollWidth tidak selalu mengembalikan lebar isi
       pada elemen yang overflow-nya visible. */
    const setWidth = partnerRow.offsetWidth || partnerRow.scrollWidth || 0;
    const viewWidth = partnerRow.parentElement?.clientWidth
      || document.documentElement.clientWidth - 44 || 402;
    /* Kalau section-nya masih tersembunyi saat diukur, semua lebar bernilai 0.
       Perkiraan konservatif dipakai supaya kecepatannya tidak melompat. */
    const estimate = mitras.length * 68; // ubin 58px + jarak 10px
    const realSet = setWidth || estimate;
    /* Satu set harus lebih lebar dari jendela tampil, kalau tidak ada celah
       kosong saat animasi menyambung. */
    const repeat = Math.max(1, Math.ceil((viewWidth * 1.25) / realSet));
    const half = first.repeat(repeat);
    const echo = mitras.map((item) => partnerMarkup(item, true)).join('').repeat(repeat);
    partnerRow.innerHTML = half + echo;
    const halfWidth = (partnerRow.offsetWidth || partnerRow.scrollWidth || realSet * repeat * 2) / 2;
    partnerRow.style.setProperty('--m-dur', `${Math.min(90, Math.max(14, halfWidth / PARTNER_SPEED)).toFixed(1)}s`);
  };

  const loadVoices = async () => {
    if (!voicesSection) return;
    const [quotes, partners] = await Promise.all([
      DK.request('/api/testimonials').catch(() => null),
      DK.request('/api/partners').catch(() => null),
    ]);
    const voices = quotes?.items || [];
    const mitras = partners?.items || [];
    const hasVoices = voices.length > 0;
    /* Section ditampilkan dulu sebelum jalur mitra diukur: selama elemennya
       masih display: none, semua lebar terbaca 0 dan kecepatannya salah. */
    voicesSection.hidden = !hasVoices && mitras.length === 0;
    voicesHead.hidden = !hasVoices;
    voiceList.hidden = !hasVoices;
    voiceList.innerHTML = hasVoices ? voices.slice(0, VOICE_LIMIT).map(voiceMarkup).join('') : '';
    partnerStrip.hidden = mitras.length === 0;
    if (mitras.length) runPartnerMarquee(mitras.slice(0, PARTNER_LIMIT));
    else partnerRow.innerHTML = '';
  };

  loadVoices();

  document.addEventListener('dks:langchange', () => {
    loadCampaigns();
    loadVoices();
  });
})();
