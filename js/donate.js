/* Donation modal shared by the home page and campaign detail page. */

(() => {
  'use strict';

  const modal = document.getElementById('donateModal');
  if (!modal) return;

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const escapeHtml = window.DK.escapeHtml;

  const modalPanel = $('.modal-panel', modal);
  const formStep = $('[data-step="form"]', modal);
  const successStep = $('[data-step="success"]', modal);
  const modalCampaign = $('#modalCampaign');
  const form = $('#donateForm');
  const errorBox = $('#formError');
  const customInput = $('#customAmount');
  const nameInput = $('#donorName');
  const messageInput = $('#donorMessage');
  const successText = $('#successText');
  const confirmWa = $('#confirmWa');
  const copyGopay = $('[data-copy-gopay]', modal);
  const amountButtons = $$('.amount[data-amount]', modal);
  const rupiah = new Intl.NumberFormat('id-ID');
  const gopayRaw = copyGopay.dataset.raw;
  const gopayWa = '6287720546507';
  const isEn = () => Boolean(window.DKI18n && window.DKI18n.lang === 'en');
  const tr = (key) => (window.DKI18n ? window.DKI18n.t(key) : key);

  let selectedAmount = 0;
  let activeCampaign = 'Program pilihan';
  let lastFocused = null;

  const clearAmountSelection = () => {
    amountButtons.forEach(btn => btn.classList.remove('is-selected'));
    selectedAmount = 0;
  };

  const accountName = () => (window.DKAccount ? String(window.DKAccount.name() || '') : '');

  const resetForm = () => {
    clearAmountSelection();
    customInput.value = '';
    nameInput.value = accountName();
    messageInput.value = '';
    errorBox.hidden = true;
    errorBox.textContent = '';
    formStep.classList.remove('is-hidden');
    successStep.classList.add('is-hidden');
    copyGopay.textContent = tr('copyGopay');
    copyGopay.classList.remove('is-copied');
    modalPanel.scrollTop = 0;
  };

  const openModal = (campaign, presetAmount = 0, focusCustom = false) => {
    lastFocused = document.activeElement;
    const onPage = (document.getElementById('detailTitle') || {}).textContent || '';
    activeCampaign = campaign || onPage.trim() || tr('defaultCampaign');
    modalCampaign.textContent = activeCampaign;
    resetForm();
    if (presetAmount >= 1000) {
      const match = amountButtons.find((btn) => Number(btn.dataset.amount) === presetAmount);
      if (match) {
        match.classList.add('is-selected');
        selectedAmount = presetAmount;
      } else {
        customInput.value = String(presetAmount);
      }
    }
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    window.setTimeout(() => (focusCustom ? customInput : modalPanel).focus(), 30);
    if (window.DKTrack) window.DKTrack('begin_donation', { campaign: activeCampaign });
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  };

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-open-donate]');
    if (!trigger) return;
    event.preventDefault();
    openModal(
      trigger.dataset.campaign,
      Number(trigger.dataset.amount) || 0,
      trigger.hasAttribute('data-custom-amount')
    );
  });

  $$('[data-close-modal]', modal).forEach(el => el.addEventListener('click', closeModal));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });

  modal.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = $$('button, input, a[href]', modal)
      .filter(el => !el.disabled && el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  amountButtons.forEach(btn => btn.addEventListener('click', () => {
    clearAmountSelection();
    btn.classList.add('is-selected');
    selectedAmount = Number(btn.dataset.amount);
    customInput.value = '';
    errorBox.hidden = true;
  }));

  customInput.addEventListener('input', () => {
    clearAmountSelection();
    errorBox.hidden = true;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const customValue = Math.floor(Number(customInput.value));
    const amount = selectedAmount || customValue;

    if (!Number.isFinite(amount) || amount < 1000) {
      errorBox.textContent = tr('minAmount');
      errorBox.hidden = false;
      return;
    }

    const name = nameInput.value.trim();
    const message = messageInput.value.trim();
    if (isEn()) {
      const donor = name ? ` on behalf of <strong>${escapeHtml(name)}</strong>` : '';
      successText.innerHTML =
        `A donation of <strong>Rp ${rupiah.format(amount)}</strong> for ` +
        `<strong>${escapeHtml(activeCampaign)}</strong>${donor} is ready to process. ` +
        'Please transfer the exact amount, then send your proof via WhatsApp.';
    } else {
      const donor = name ? ` a.n. <strong>${escapeHtml(name)}</strong>` : '';
      successText.innerHTML =
        `Donasi <strong>Rp ${rupiah.format(amount)}</strong> untuk ` +
        `<strong>${escapeHtml(activeCampaign)}</strong>${donor} siap diproses. ` +
        'Silakan transfer sesuai nominal, lalu kirim bukti melalui WhatsApp.';
    }

    const blessing = message
      ? (isEn() ? `\nMy message or prayer: ${message}` : `\nPesan atau doa: ${message}`)
      : '';
    const waText = isEn()
      ? `Hello, my name is ${name || 'a donor'} and I would like to confirm a donation ` +
        `of Rp ${rupiah.format(amount)} for the program ${activeCampaign}.${blessing}\nHere is my transfer proof:`
      : `Halo, saya ${name || 'donatur'} ingin konfirmasi donasi ` +
        `Rp ${rupiah.format(amount)} untuk program ${activeCampaign}.${blessing}\nBerikut bukti transfer saya:`;
    confirmWa.href = `https://wa.me/${gopayWa}?text=${encodeURIComponent(waText)}`;

    formStep.classList.add('is-hidden');
    successStep.classList.remove('is-hidden');
    modalPanel.scrollTop = 0;
    if (window.DKTrack) {
      window.DKTrack('donation_intent', { campaign: activeCampaign, value: amount, currency: 'IDR' });
    }
    if (window.DKAccount) {
      window.DKAccount.record({
        amount,
        campaign: activeCampaign,
        name: name || accountName(),
        slug: new URLSearchParams(window.location.search).get('slug') || '',
      });
    }
  });

  copyGopay.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(gopayRaw);
    } catch {
      const helper = document.createElement('textarea');
      helper.value = gopayRaw;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      document.execCommand('copy');
      helper.remove();
    }
    copyGopay.textContent = tr('copied');
    copyGopay.classList.add('is-copied');
    window.setTimeout(() => {
      copyGopay.textContent = tr('copyGopay');
      copyGopay.classList.remove('is-copied');
    }, 2000);
  });

  document.addEventListener('dks:langchange', () => {
    if (!copyGopay.classList.contains('is-copied')) copyGopay.textContent = tr('copyGopay');
  });
})();
