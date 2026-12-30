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

  /* ---------- Ringkasan dampak ---------- */

  const loadImpact = async () => {
    try {
      const data = await DK.request('/api/stats');
      const raised = $('#impactRaised');
      if (raised) raised.textContent = DK.formatRupiah(data.raised);
      const donors = $('#impactDonors');
      if (donors) donors.textContent = Number(data.donors || 0).toLocaleString('id-ID');
      const programs = $('#impactPrograms');
      if (programs) programs.textContent = Number(data.programs || 0).toLocaleString('id-ID');
      const regions = $('#impactRegions');
      if (regions) regions.textContent = Number(data.regions || 0).toLocaleString('id-ID');
    } catch {
      /* biarkan nol sampai data benar-benar terbaca */
    }
  };

  /* ---------- Kartu program ---------- */

  const initials = (value) => String(value || '?')
    .split(/\s+/).filter(Boolean).slice(0, 2)
    .map((part) => part.charAt(0)).join('').toUpperCase() || '?';

  const facesMarkup = (item) => {
    const demo = DK.demoData();
    const list = (demo && demo.donationsByCampaign[item.slug]) || [];
    const picks = list.slice(0, 3).map((donation) => initials(donation.donor_name));
    const rest = Math.max(0, Number(item.donor_count || 0) - picks.length);
    const circles = picks.map((letter) => `<b>${DK.escapeHtml(letter)}</b>`).join('');
    const more = rest > 0 ? `<b class="m-faces-more">${rest > 999 ? '999+' : `${Math.round(rest / 10) * 10}+`}</b>` : '';
    return `<span class="m-faces" aria-hidden="true">${circles}${more}</span>`;
  };

  const cardMarkup = (item) => {
    const progress = DK.progressOf(item);
    const href = `program.html?slug=${encodeURIComponent(item.slug)}`;
    const days = daysText(item.deadline);
    return `
      <article class="m-card" data-category="${DK.escapeHtml(item.category)}">
        <a class="m-card-media" href="${href}">
          <img src="${DK.escapeHtml(DK.imageUrl(item.image_url))}" alt="${DK.escapeHtml(item.title)}" loading="lazy">
          <span class="m-card-tag${item.urgent ? ' is-urgent' : ''}">${DK.escapeHtml(catLabel(item.category))}</span>
          ${days ? `<span class="m-card-days">${DK.escapeHtml(days)}</span>` : ''}
        </a>
        <div class="m-card-body">
          <h3><a href="${href}">${DK.escapeHtml(item.title)}</a></h3>
          <p class="m-card-loc"><svg class="icon"><use href="#icon-pin"/></svg>${DK.escapeHtml(item.location || '')}</p>
          <div class="m-progress" role="progressbar" aria-label="${DK.escapeHtml(t('progressAria', { title: item.title }))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
            <i style="width:${progress}%"></i>
          </div>
          <div class="m-card-foot">
            <div>
              <span class="m-card-raised">${DK.formatCompact(item.raised_amount)}</span>
              <span class="m-card-meta">${DK.escapeHtml(t('collected'))} · ${item.donor_count || 0} ${t('donatur')}</span>
            </div>
            ${facesMarkup(item)}
          </div>
          <div style="display:flex;gap:8px;margin-top:14px">
            <a class="btn btn-primary" style="flex:1;padding:12px;font-size:.88rem" href="${href}#donasi">Donasi Sekarang</a>
            <a class="btn btn-outline" style="padding:12px 16px;font-size:.88rem" href="${href}">Cerita</a>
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
  let expanded = false;

  const renderPrograms = () => {
    if (!grid) return;
    const matches = activeCategory === 'all' ? items : items.filter((item) => item.category === activeCategory);
    const shown = expanded || activeCategory !== 'all' ? matches : matches.slice(0, PREVIEW);

    grid.innerHTML = shown.map(cardMarkup).join('');
    if (emptyState) emptyState.hidden = matches.length !== 0;

    const collapsible = activeCategory === 'all' && matches.length > PREVIEW;
    if (moreBtn) {
      moreBtn.hidden = !collapsible;
      moreBtn.textContent = t(expanded ? 'showFewerPrograms' : 'showAllPrograms');
    }

    if (noteEl) {
      noteEl.hidden = activeCategory === 'all';
      noteEl.innerHTML = activeCategory === 'all' ? ''
        : `${DK.escapeHtml(t('categoryShowing', { cat: catLabel(activeCategory) }))} `
          + `<button type="button" class="link-btn" data-clear-category>${DK.escapeHtml(t('clearCategory'))}</button>`;
    }

    const urgent = items.filter((item) => item.urgent || Number(item.featured_order) > 0).slice(0, 4);
    if (urgentWrap && urgentRail) {
      urgentWrap.hidden = urgent.length === 0 || activeCategory !== 'all';
      urgentRail.innerHTML = urgent.map(cardMarkup).join('');
    }
  };

  const setCategory = (value) => {
    activeCategory = value;
    expanded = value !== 'all';
    $$('#categoryRail .m-chip').forEach((chip) => chip.classList.toggle('is-on', chip.dataset.filterLink === value));
    renderPrograms();
    if (value !== 'all') $('#program')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  $$('#categoryRail [data-filter-link]').forEach((chip) => {
    chip.addEventListener('click', () => setCategory(chip.dataset.filterLink));
  });

  if (moreBtn) moreBtn.addEventListener('click', () => { expanded = !expanded; renderPrograms(); });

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

  /* ---------- Kutipan ---------- */

  const voiceGrid = $('#voiceGrid');
  const voiceSection = $('#voicesWrap');

  const voiceMarkup = (item) => `
    <figure class="m-voice">
      <blockquote>&ldquo;${DK.escapeHtml(item.quote)}&rdquo;</blockquote>
      <figcaption>
        ${item.image_url
          ? `<img src="${DK.escapeHtml(DK.imageUrl(item.image_url))}" alt="" loading="lazy" width="38" height="38">`
          : `<span class="m-faces"><b>${DK.escapeHtml(initials(item.name))}</b></span>`}
        <span>
          <span class="m-voice-name">${DK.escapeHtml(item.name)}</span><br>
          ${item.role ? `<span class="m-voice-role">${DK.escapeHtml(item.role)}</span>` : ''}
        </span>
      </figcaption>
    </figure>`;

  const loadVoices = async () => {
    if (!voiceGrid) return;
    try {
      const data = await DK.request('/api/testimonials');
      const list = Array.isArray(data?.items) ? data.items : [];
      voiceGrid.innerHTML = list.map(voiceMarkup).join('');
      if (voiceSection) voiceSection.hidden = list.length === 0;
    } catch {
      if (voiceSection) voiceSection.hidden = true;
    }
  };

  /* ---------- Mitra ---------- */

  const partnerSection = $('#mitra');
  const partnerGrid = $('#partnerGrid');

  const loadPartners = async () => {
    if (!partnerGrid) return;
    try {
      const data = await DK.request('/api/partners');
      const list = Array.isArray(data?.items) ? data.items : [];
      if (!list.length) return;
      partnerGrid.innerHTML = list.map((item) => {
        const inner = `${item.logo_url
          ? `<img class="partner-logo" src="${DK.escapeHtml(item.logo_url)}" alt="${DK.escapeHtml(item.name)}" loading="lazy" width="44" height="44">`
          : `<span class="partner-mark" aria-hidden="true">${DK.escapeHtml(initials(item.name))}</span>`}<span class="partner-name">${DK.escapeHtml(item.name)}</span>`;
        return item.website
          ? `<a class="partner" href="${DK.escapeHtml(item.website)}" target="_blank" rel="noopener nofollow">${inner}</a>`
          : `<div class="partner">${inner}</div>`;
      }).join('');
      if (partnerSection) partnerSection.hidden = false;
    } catch {
      /* tanpa mitra, bagian ini tetap tersembunyi */
    }
  };

  loadImpact();
  loadCampaigns();
  loadVoices();
  loadPartners();

  document.addEventListener('dks:langchange', () => {
    loadImpact();
    loadCampaigns();
    loadVoices();
    loadPartners();
  });
})();
