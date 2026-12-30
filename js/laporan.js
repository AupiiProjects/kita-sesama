/* Public funding report page. */

(() => {
  'use strict';

  const DK = window.DK;
  const $ = (selector) => document.querySelector(selector);
  const t = (key, vars) => (window.DKI18n ? window.DKI18n.t(key, vars) : key);
  const isEn = () => Boolean(window.DKI18n && window.DKI18n.lang === 'en');
  const locale = () => (isEn() ? 'en-US' : 'id-ID');
  const catLabel = (value) => (window.DKI18n && window.DKI18n.category(value)) || DK.categoryLabel(value);
  const slugParam = new URLSearchParams(window.location.search).get('slug') || '';

  const listEl = $('#reportList');
  const noteEl = $('#reportNote');
  const filterEl = $('#reportFilter');
  const moreEl = $('#reportMoreBtn');
  const PREVIEW = 4;
  let recap = null;
  let items = null;
  let activeCat = 'all';
  let showAll = false;
  let highlighted = false;

  const fmtNumber = (value) => Number(value || 0).toLocaleString(locale());

  const formatDate = (iso) => {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString(isEn() ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const initial = (name) => (String(name || '?').trim().charAt(0) || '?').toUpperCase();

  const programUrl = (slug) => `program.html?slug=${encodeURIComponent(slug || '')}`;

  const isFinished = (deadline) => {
    if (!deadline) return false;
    const end = new Date(`${deadline}T23:59:59+07:00`).getTime();
    return !Number.isNaN(end) && end <= Date.now();
  };

  const cardMarkup = (item) => {
    const progress = DK.progressOf(item);
    const finished = isFinished(item.deadline);
    const aria = window.DKI18n ? t('progressAria', { title: item.title }) : '';
    return `
      <article class="report-card" data-report-slug="${DK.escapeHtml(item.slug)}">
        <div class="report-card-head">
          <span class="chip">${DK.escapeHtml(catLabel(item.category))}</span>
          <span class="report-status">${DK.escapeHtml(finished ? t('reportDone') : t('reportActive'))}</span>
        </div>
        <h3><a href="${programUrl(item.slug)}">${DK.escapeHtml(item.title)}</a></h3>
        <p class="report-card-meta">${DK.escapeHtml(item.location || 'Indonesia')} &bull; ${DK.escapeHtml(t('donors', { n: fmtNumber(item.donor_count) }))}</p>
        <div class="progress" role="progressbar" aria-label="${DK.escapeHtml(aria)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
          <span style="width:${progress}%"></span>
        </div>
        <div class="report-sum">
          <div>
            <strong>${DK.escapeHtml(DK.formatRupiah(item.raised_amount))}</strong>
            <span>${DK.escapeHtml(t('collected'))} &middot; ${DK.escapeHtml(t('fundedFrom', { n: progress, target: DK.formatRupiah(item.target_amount) }))}</span>
          </div>
          <div class="is-orange">
            <strong>${DK.escapeHtml(DK.formatRupiah(item.disbursed_amount))}</strong>
            <span>${DK.escapeHtml(t('recapDisbursed'))}</span>
          </div>
        </div>
        <div class="report-card-foot">
          <a href="${programUrl(item.slug)}">${DK.escapeHtml(t('reportView'))} &rarr;</a>
        </div>
      </article>`;
  };

  const donationMarkup = (item) => `
    <li class="recap-row">
      <span class="recap-badge" aria-hidden="true">${DK.escapeHtml(initial(item.donor_name))}</span>
      <div class="recap-main">
        <strong>${DK.escapeHtml(item.donor_name || '')}</strong>
        <span><a href="${programUrl(item.campaign_slug)}">${DK.escapeHtml(item.campaign_title || '')}</a> &middot; ${DK.escapeHtml(formatDate(item.donated_at))}</span>
      </div>
      <span class="recap-amount">${DK.escapeHtml(DK.formatRupiah(item.amount))}</span>
    </li>`;

  const topDonorMarkup = (item, rank) => `
    <li class="recap-row is-orange">
      <span class="recap-badge" aria-hidden="true">${rank}</span>
      <div class="recap-main">
        <strong>${DK.escapeHtml(item.name || '')}</strong>
        <span>${DK.escapeHtml(t('recapDonorMeta', { count: fmtNumber(item.count) }))}</span>
      </div>
      <span class="recap-amount">${DK.escapeHtml(DK.formatRupiah(item.total))}</span>
    </li>`;

  const payoutProofsMarkup = (proofs) => {
    if (!Array.isArray(proofs) || !proofs.length) return '';
    const items = proofs.map((proof) => {
      const url = DK.imageUrl(proof.url || '');
      if (proof.kind === 'pdf') {
        return `<a class="recap-proof is-pdf" href="${DK.escapeHtml(url)}" target="_blank" rel="noopener">
          <svg class="icon" aria-hidden="true"><use href="#icon-doc"/></svg>
          <span>${DK.escapeHtml(proof.label || t('payoutDocPdf'))}</span>
        </a>`;
      }
      return `<a class="recap-proof is-image" href="${DK.escapeHtml(url)}" target="_blank" rel="noopener">
        <img src="${DK.escapeHtml(url)}" alt="${DK.escapeHtml(proof.label || t('payoutDocPhotoAlt'))}" loading="lazy">
      </a>`;
    }).join('');
    return `<div class="recap-proofs">${items}</div>`;
  };

  const payoutMarkup = (item) => {
    const meta = [formatDate(item.distributed_at)];
    if (Number(item.beneficiaries) > 0) meta.push(t('beneficiaries', { n: fmtNumber(item.beneficiaries) }));
    const narrative = String(item.narrative || '').trim();
    return `
    <div class="recap-payout">
      <div class="recap-row is-orange">
        <span class="recap-badge" aria-hidden="true"><svg class="icon"><use href="#icon-wallet"/></svg></span>
        <div class="recap-main">
          <strong>${DK.escapeHtml(item.purpose || t('payoutItemFallback'))}</strong>
          <span><a href="${programUrl(item.campaign_slug)}">${DK.escapeHtml(item.campaign_title || '')}</a> &middot; ${DK.escapeHtml(meta.filter(Boolean).join(' \u00B7 '))}</span>
        </div>
        <span class="recap-amount">${DK.escapeHtml(DK.formatRupiah(item.amount))}</span>
      </div>
      ${narrative ? `<p class="recap-narrative">${DK.escapeHtml(narrative)}</p>` : ''}
      ${payoutProofsMarkup(item.proofs)}
    </div>`;
  };

  const renderFilter = (list) => {
    if (!filterEl) return;
    const present = Object.keys(DK.CATEGORY_LABELS).filter((key) => list.some((item) => item.category === key));
    if (present.length < 2) {
      filterEl.hidden = true;
      filterEl.innerHTML = '';
      return;
    }
    filterEl.hidden = false;
    filterEl.innerHTML = [`<button type="button" class="rf-chip${activeCat === 'all' ? ' is-on' : ''}" data-report-filter="all">Semua</button>`]
      .concat(present.map((key) => `<button type="button" class="rf-chip${activeCat === key ? ' is-on' : ''}" data-report-filter="${DK.escapeHtml(key)}">${DK.escapeHtml(catLabel(key))}</button>`))
      .join('');
  };

  const render = () => {
    if (!items) return;
    const active = items.filter((item) => !isFinished(item.deadline));
    const totalRaised = recap ? Number(recap.totals?.raised || 0) : items.reduce((sum, item) => sum + (Number(item.raised_amount) || 0), 0);
    const totalDisbursed = recap ? Number(recap.totals?.disbursed || 0) : items.reduce((sum, item) => sum + (Number(item.disbursed_amount) || 0), 0);
    const totalDonors = recap ? Number(recap.totals?.donors || 0) : items.reduce((sum, item) => sum + (Number(item.donor_count) || 0), 0);

    $('#statRaised').textContent = DK.formatRupiah(totalRaised);
    $('#statDisbursed').textContent = DK.formatRupiah(totalDisbursed);
    $('#statDonors').textContent = fmtNumber(totalDonors);
    $('#statPrograms').textContent = fmtNumber(active.length);
    $('#reportUpdated').textContent = t('reportUpdated', {
      date: new Date().toLocaleDateString(isEn() ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    });

    const matches = activeCat === 'all' ? items : items.filter((item) => item.category === activeCat);
    if (slugParam && !showAll) {
      const index = matches.findIndex((item) => item.slug === slugParam);
      if (index >= PREVIEW) showAll = true;
    }
    const shown = showAll ? matches : matches.slice(0, PREVIEW);

    renderFilter(items);
    listEl.innerHTML = shown.map(cardMarkup).join('');

    if (moreEl) {
      moreEl.hidden = matches.length <= PREVIEW;
      moreEl.textContent = t(showAll ? 'showFewerPrograms' : 'showAllPrograms');
    }

    if (!items.length) {
      noteEl.hidden = false;
      noteEl.textContent = t('reportEmpty');
    } else {
      noteEl.hidden = matches.length !== 0;
      noteEl.textContent = matches.length ? '' : t('reportEmpty');
    }

    if (slugParam) {
      const target = Array.from(listEl.querySelectorAll('.report-card'))
        .find((card) => card.dataset.reportSlug === slugParam);
      if (target) {
        target.classList.add('is-highlight');
        if (!highlighted) {
          highlighted = true;
          window.setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
        }
      }
    }
  };

  if (filterEl) {
    filterEl.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-report-filter]');
      if (!chip) return;
      activeCat = chip.dataset.reportFilter;
      showAll = false;
      render();
    });
  }

  if (moreEl) moreEl.addEventListener('click', () => { showAll = !showAll; render(); });

  const renderRecap = () => {
    if (!recap) return;
    const recent = Array.isArray(recap.recent) ? recap.recent : [];
    const donors = Array.isArray(recap.topDonors) ? recap.topDonors : [];
    const disbursements = Array.isArray(recap.disbursements) ? recap.disbursements : [];

    const donationsEl = $('#recapDonations');
    if (donationsEl) donationsEl.innerHTML = recent.map(donationMarkup).join('');
    const donationsEmpty = $('#recapDonationsEmpty');
    if (donationsEmpty) donationsEmpty.hidden = recent.length > 0;

    const donorsEl = $('#recapDonors');
    if (donorsEl) donorsEl.innerHTML = donors.map((item, index) => topDonorMarkup(item, index + 1)).join('');
    const donorsEmpty = $('#recapDonorsEmpty');
    if (donorsEmpty) donorsEmpty.hidden = donors.length > 0;

    const payoutsEl = $('#recapPayouts');
    if (payoutsEl) payoutsEl.innerHTML = disbursements.map(payoutMarkup).join('');
    const payoutsEmpty = $('#recapPayoutsEmpty');
    if (payoutsEmpty) payoutsEmpty.hidden = disbursements.length > 0;
  };

  const load = async () => {
    try {
      recap = await DK.request('/api/recap');
      items = Array.isArray(recap?.campaigns) ? recap.campaigns : [];
      render();
      renderRecap();
    } catch {
      try {
        const data = await DK.request('/api/campaigns');
        recap = null;
        items = Array.isArray(data?.items) ? data.items : [];
        render();
      } catch {
        noteEl.hidden = false;
        noteEl.textContent = t('reportError');
      }
    }
  };

  document.addEventListener('dks:langchange', () => { render(); renderRecap(); });
  load();
})();