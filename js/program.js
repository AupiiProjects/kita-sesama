/* Campaign detail page. */

(() => {
  'use strict';

  const DK = window.DK;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const slug = new URLSearchParams(window.location.search).get('slug') || '';
  const t = (key, vars) => (window.DKI18n ? window.DKI18n.t(key, vars) : key);
  const catLabel = (value) => (window.DKI18n && window.DKI18n.category(value)) || DK.categoryLabel(value);
  const daysText = (deadline) => (window.DKI18n ? window.DKI18n.daysLeft(deadline) : DK.daysLeft(deadline));
  const isEn = () => Boolean(window.DKI18n && window.DKI18n.lang === 'en');
  let currentItem = null;
  let tracked = false;
  let donorItems = [];
  let donorTotal = 0;
  let donorBusy = false;
  let payouts = [];

  const goToPrograms = () => window.location.replace('index.html#program');

  /* ---------- Daftar semua program (halaman tanpa ?slug=) ---------- */

  const listCard = (item) => {
    const progress = DK.progressOf(item);
    const href = `program.html?slug=${encodeURIComponent(item.slug)}`;
    const meta = [catLabel(item.category), item.location].filter(Boolean).join(' · ');
    const foot = [`${item.donor_count || 0} ${t('donatur')}`, daysText(item.deadline)].filter(Boolean).join(' · ');
    return `
      <article class="m-card${item.urgent ? ' is-urgent' : ''}">
        <a class="m-card-media" href="${href}" tabindex="-1" aria-hidden="true">
          <img src="${DK.escapeHtml(DK.imageUrl(item.image_url))}" alt="" loading="lazy">
        </a>
        <div class="m-card-body">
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
            <a class="btn btn-primary btn-sm" href="${href}#donasi">${DK.escapeHtml(t('Donasi'))}</a>
          </div>
        </div>
      </article>`;
  };

  let listItems = [];

  const renderList = () => {
    const box = $('#plList');
    if (!box) return;
    box.innerHTML = listItems.map(listCard).join('');
    const empty = $('#plEmpty');
    if (empty) empty.hidden = listItems.length !== 0;
  };

  const loadList = async () => {
    const wrap = $('#programList');
    if (!wrap) { goToPrograms(); return; }
    wrap.hidden = false;
    try {
      const data = await DK.request('/api/campaigns');
      listItems = Array.isArray(data?.items) ? data.items : [];
    } catch {
      listItems = [];
    }
    renderList();
  };

  if (!slug) {
    document.addEventListener('dks:langchange', renderList);
    loadList();
    return;
  }

  const paragraphs = (text) => String(text || '')
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => `<p>${DK.escapeHtml(part)}</p>`)
    .join('');

  const formatDate = (iso) => {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString(isEn() ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const fmtNumber = (value) => Number(value || 0).toLocaleString(isEn() ? 'en-US' : 'id-ID');

  const compactRupiah = (value) => {
    const n = Number(value || 0);
    const trim = (num) => num.toLocaleString(isEn() ? 'en-US' : 'id-ID', { maximumFractionDigits: 1 });
    if (n >= 1e9) return `Rp ${trim(n / 1e9)} ${isEn() ? 'B' : 'M'}`;
    if (n >= 1e6) return `Rp ${trim(n / 1e6)} ${isEn() ? 'M' : 'jt'}`;
    if (n >= 1e3) return `Rp ${trim(n / 1e3)} ${isEn() ? 'K' : 'rb'}`;
    return `Rp ${fmtNumber(n)}`;
  };

  const donorInitial = (name) => (String(name || '?').trim().charAt(0) || '?').toUpperCase();

  const renderDonors = () => {
    const wall = $('#donorWall');
    const list = $('#donorList');
    const empty = $('#donorEmpty');
    const meta = $('#donorWallMeta');
    const more = $('#donorMore');
    if (!wall || !list) return;
    wall.hidden = donorItems.length === 0;
    if (empty) empty.hidden = donorItems.length > 0;
    if (meta) meta.textContent = donorItems.length ? t('donorWallMeta', { total: fmtNumber(donorTotal) }) : '';
    list.innerHTML = donorItems.map((item) => `
      <li class="donor-row">
        <span class="donor-avatar" aria-hidden="true">${DK.escapeHtml(donorInitial(item.donor_name))}</span>
        <div class="donor-body">
          <strong>${DK.escapeHtml(item.donor_name || '')}</strong>
          <span>${DK.escapeHtml(formatDate(item.donated_at))}</span>
        </div>
        <span class="donor-amount">${DK.escapeHtml(DK.formatRupiah(item.amount))}</span>
      </li>`).join('');
    if (more) {
      more.hidden = donorItems.length >= donorTotal;
      more.disabled = donorBusy;
      more.textContent = t('donorMore');
    }
  };

  const disbursedTotal = () => {
    if (currentItem && Number.isFinite(Number(currentItem.disbursed_amount))) return Number(currentItem.disbursed_amount);
    return payouts.reduce((sum, item) => sum + (item.status === 'distributed' ? Number(item.amount || 0) : 0), 0);
  };

  const renderPayoutProofs = (proofs) => {
    if (!Array.isArray(proofs) || !proofs.length) return '';
    const items = proofs.map((proof) => {
      const url = DK.imageUrl(proof.url || '');
      if (proof.kind === 'pdf') {
        return `<a class="payout-proof is-pdf" href="${DK.escapeHtml(url)}" target="_blank" rel="noopener">
          <svg class="icon" aria-hidden="true"><use href="#icon-doc"/></svg>
          <span>${DK.escapeHtml(proof.label || t('payoutDocPdf'))}</span>
        </a>`;
      }
      return `<a class="payout-proof is-image" href="${DK.escapeHtml(url)}" target="_blank" rel="noopener">
        <img src="${DK.escapeHtml(url)}" alt="${DK.escapeHtml(proof.label || t('payoutDocPhotoAlt'))}" loading="lazy">
      </a>`;
    }).join('');
    return `<div class="payout-docs">
      <span class="payout-docs-title">${DK.escapeHtml(t('payoutDocTitle'))}</span>
      <div class="payout-proofs">${items}</div>
    </div>`;
  };

  const renderPayouts = () => {
    const raised = Number(currentItem?.raised_amount || 0);
    const disbursed = disbursedTotal();
    const balance = Math.max(0, raised - disbursed);
    const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    setText('payoutRaised', DK.formatRupiah(raised));
    setText('payoutDisbursed', DK.formatRupiah(disbursed));
    setText('payoutBalance', DK.formatRupiah(balance));
    setText('menuPayout', disbursed > 0 ? compactRupiah(disbursed) : '0');

    const list = $('#payoutList');
    const empty = $('#payoutEmpty');
    if (list) {
      list.innerHTML = payouts.map((item) => {
        const parts = [formatDate(item.distributed_at)];
        if (Number(item.beneficiaries) > 0) parts.push(t('beneficiaries', { n: fmtNumber(item.beneficiaries) }));
        if (item.status === 'planned') parts.push(t('payoutPlanned'));
        const narrative = String(item.narrative || '').trim();
        return `
        <article class="payout-item">
          <div class="payout-top">
            <span class="payout-icon" aria-hidden="true"><svg class="icon"><use href="#icon-wallet"/></svg></span>
            <div class="payout-body">
              <strong>${DK.escapeHtml(item.purpose || t('payoutItemFallback'))}</strong>
              <span class="payout-meta">${DK.escapeHtml(parts.filter(Boolean).join(' \u00B7 '))}</span>
            </div>
            <span class="payout-amount">${DK.escapeHtml(DK.formatRupiah(item.amount))}</span>
          </div>
          ${narrative ? `<p class="payout-narrative">${DK.escapeHtml(narrative)}</p>` : ''}
          ${renderPayoutProofs(item.proofs)}
        </article>`;
      }).join('');
    }
    if (empty) empty.hidden = payouts.length > 0;
  };

  const loadDonations = async (more) => {
    if (donorBusy) return;
    donorBusy = true;
    if (!more) { donorItems = []; donorTotal = 0; }
    renderDonors();
    try {
      const offset = more ? donorItems.length : 0;
      const data = await DK.request(`/api/campaigns/${encodeURIComponent(slug)}/donations?limit=12&offset=${offset}`);
      const items = Array.isArray(data?.items) ? data.items : [];
      donorItems = more ? donorItems.concat(items) : items;
      donorTotal = Number(data?.total || donorItems.length);
    } catch {
      /* donor wall keeps its current state */
    } finally {
      donorBusy = false;
      renderDonors();
    }
  };

  const loadPayouts = async () => {
    try {
      const data = await DK.request(`/api/campaigns/${encodeURIComponent(slug)}/disbursements`);
      payouts = Array.isArray(data?.items) ? data.items : [];
    } catch {
      payouts = [];
    }
    renderPayouts();
  };

  const buildUpdates = (item, progress) => {
    const updates = [
      {
        title: t('updateOpened'),
        date: formatDate(item.created_at),
        text: t('updateOpenedText', {
          target: DK.formatRupiah(item.target_amount),
          excerpt: item.excerpt || item.title,
        }),
      },
      {
        title: t('updateSummary'),
        date: t('updateAuto'),
        text: t('updateSummaryText', {
          donors: Number(item.donor_count || 0).toLocaleString(isEn() ? 'en-US' : 'id-ID'),
          raised: DK.formatRupiah(item.raised_amount),
          percent: progress,
        }),
      },
    ];

    return updates.map((update) => `
      <li class="update-item">
        <div class="update-head">
          <h3>${DK.escapeHtml(update.title)}</h3>
          ${update.date ? `<span class="update-date">${DK.escapeHtml(update.date)}</span>` : ''}
        </div>
        <p>${DK.escapeHtml(update.text)}</p>
      </li>`).join('');
  };

  const setShareLabel = (button, label) => {
    if (!button) return;
    button.innerHTML = `<svg class="icon"><use href="#icon-share"/></svg> ${DK.escapeHtml(label)}`;
  };

  const render = (item) => {
    currentItem = item;
    const progress = DK.progressOf(item);
    document.title = `${item.title} — DariKitaUntukSesama`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', item.excerpt || item.title);

    $('#detailImage').src = DK.imageUrl(item.image_url);
    $('#detailImage').alt = item.title;
    $('#detailChip').textContent = catLabel(item.category);
    $('#detailTitle').textContent = item.title;
    $('#crumbTitle').textContent = item.title;
    $('#detailLocation').textContent = item.location || 'Indonesia';
    $('#detailDeadline').textContent = daysText(item.deadline) || t('noDeadline');

    $('#detailRaised').textContent = DK.formatRupiah(item.raised_amount);
    $('#detailTarget').textContent = DK.formatRupiah(item.target_amount);
    $('#detailDonors').textContent = t('donors', { n: Number(item.donor_count || 0).toLocaleString(isEn() ? 'en-US' : 'id-ID') });
    $('#detailPercent').textContent = t('funded', { n: progress });
    const bar = $('#detailProgress');
    bar.setAttribute('aria-valuenow', String(progress));
    bar.querySelector('span').style.width = `${progress}%`;

    $('#sideTarget').textContent = DK.formatRupiah(item.target_amount);
    $('#sideRaised').textContent = DK.formatRupiah(item.raised_amount);
    $('#sidePercent').textContent = t('funded', { n: progress });
    $('#sideProgress').style.width = `${progress}%`;

    $('#menuUpdates').textContent = '2';
    $('#menuDonors').textContent = Number(item.donor_count || 0).toLocaleString(isEn() ? 'en-US' : 'id-ID');

    $('#donorBig').textContent = Number(item.donor_count || 0).toLocaleString(isEn() ? 'en-US' : 'id-ID');
    $('#donorRaisedInline').textContent = DK.formatRupiah(item.raised_amount);
    $('#donorTargetInline').textContent = DK.formatRupiah(item.target_amount);
    $('#barRaised').textContent = DK.formatRupiah(item.raised_amount);

    $('#detailStory').innerHTML = paragraphs(item.story) || `<p>${DK.escapeHtml(item.excerpt || '')}</p>`;
    $('#detailUpdates').innerHTML = buildUpdates(item, progress);
    $('#detailAppeal').textContent = item.appeal || 'Mari bergerak bersama. Setiap donasi, sekecil apa pun, berarti bagi mereka yang menunggu.';

    $$('[data-open-donate]').forEach((button) => {
      button.dataset.campaign = item.title;
    });

    $$('#detailShare, #detailShareAlt').forEach((button) => {
      button.dataset.title = item.title;
      setShareLabel(button, t('share'));
    });
    const waShare = $('#detailShareWa');
    if (waShare) waShare.href = `https://wa.me/?text=${encodeURIComponent(`${item.title} — ${window.location.href}`)}`;

    const reportUrl = `laporan.html?slug=${encodeURIComponent(item.slug)}`;
    $$('[data-report-link]').forEach((link) => { link.href = reportUrl; });

    $('#detailContent').hidden = false;
    renderDonors();
    renderPayouts();

    /* Tautan #donasi dari beranda baru bisa dilompati setelah konten detail muncul. */
    const anchor = document.getElementById(location.hash.slice(1));
    if (anchor) window.setTimeout(() => anchor.scrollIntoView({ behavior: 'smooth', block: 'start' }), 140);
    if (window.DKTrack && !tracked) {
      tracked = true;
      window.DKTrack('view_campaign', { campaign: item.title, category: item.category });
    }
  };

  const load = async () => {
    try {
      const data = await DK.request(`/api/campaigns/${encodeURIComponent(slug)}`);
      if (!data || !data.campaign) { goToPrograms(); return; }
      render(data.campaign);
      loadDonations(false);
      loadPayouts();
    } catch {
      goToPrograms();
    }
  };

  const share = async (event) => {
    const button = event.currentTarget;
    const title = button.dataset.title || document.title;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        if (window.DKTrack) window.DKTrack('share_campaign', { campaign: title });
        return;
      }
      await navigator.clipboard.writeText(url);
      if (window.DKTrack) window.DKTrack('share_campaign', { campaign: title, method: 'clipboard' });
      setShareLabel(button, t('shareCopied'));
      window.setTimeout(() => setShareLabel(button, t('share')), 2000);
    } catch {
      /* user cancelled or clipboard unavailable */
    }
  };

  $$('#detailShare, #detailShareAlt').forEach((button) => button.addEventListener('click', share));
  const donorMore = $('#donorMore');
  if (donorMore) donorMore.addEventListener('click', () => loadDonations(true));
  document.addEventListener('dks:langchange', () => { if (currentItem) render(currentItem); });
  load();
})();
