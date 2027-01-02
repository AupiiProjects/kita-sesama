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
  const waInput = $('#donorWa');
  const messageInput = $('#donorMessage');
  const successText = $('#successText');
  const confirmWa = $('#confirmWa');
  const copyGopay = $('[data-copy-gopay]', modal);
  const amountButtons = $$('.amount[data-amount]', modal);
  const rupiah = new Intl.NumberFormat('id-ID');
  const gopayRaw = copyGopay.dataset.raw;
  const gopayWa = '6287720546507';
  const isEn = () => Boolean(window.DKI18n && window.DKI18n.lang === 'en');
  const tr = (key, vars) => (window.DKI18n ? window.DKI18n.t(key, vars) : key);

  /* Bayar online lewat Midtrans Snap. Yang boleh ada di browser cuma Client Key
     (identitas tampilan); pembuatan token dan pemeriksaan status dilakukan
     api/midtrans/charge.js dan api/midtrans/status.js di server. Selama
     midtransClientKey masih kosong, blok ini tidak pernah tampil dan situs
     berperilaku persis seperti sebelumnya: GoPay + konfirmasi WhatsApp. */
  const CFG = window.DKS_CONFIG || {};
  const clientKey = String(CFG.midtransClientKey || '').trim();
  const snapSandbox = clientKey.startsWith('SB-Mid-client-');
  const SNAP_SRC = (snapSandbox ? 'https://app.sandbox.midtrans.com' : 'https://app.midtrans.com') + '/snap/snap.js';
  const SNAP_MIN = 10000; // kanal Midtrans menolak nominal di bawah ini
  const payOnline = $('#payOnline', modal);
  const snapBtn = $('#snapPayBtn', modal);
  const snapNote = $('#snapNote', modal);
  const snapStatus = $('#snapStatus', modal);
  const formPayNote = $('#formPayNote');
  const payboxEl = $('.paybox', modal);
  const manualEls = [payboxEl, confirmWa].filter(Boolean);

  /* QRIS dinamis sementara: qris.js hanya menyalakan dirinya kalau payload
     yayasan diisi dan cocok dengan NMID-nya. Selama mati, tampilannya persis
     seperti sebelumnya — nomor GoPay. Saat QRIS tampil, kotak GoPay disimpan
     supaya donatur tidak melihat dua cara bayar sekaligus; tombol WhatsApp
     tetap ada karena QRIS ini tidak punya rekonsiliasi otomatis. */
  const QR = window.DKQRIS;
  const qrisBox = $('#qrisBox', modal);
  const qrisQr = $('#qrisQr', modal);
  const qrisAmount = $('#qrisAmount', modal);
  const qrisFor = $('#qrisFor', modal);
  const qrisMerchant = $('#qrisMerchant', modal);
  const qrisNmid = $('#qrisNmid', modal);

  const setQris = (amount, online) => {
    if (!qrisBox || !QR || !QR.ready) return false;
    const payload = QR.build(amount);
    const picture = payload ? QR.svg(payload) : '';
    if (!picture) {
      qrisBox.hidden = true;
      qrisQr.innerHTML = '';
      return false;
    }
    qrisQr.innerHTML = picture;
    qrisAmount.textContent = `Rp ${rupiah.format(amount)}`;
    /* Nama program cuma teks di situs. Di dalam QR, penerima tetap nama merchant
       asli dari payload (tag 59) — mengirim QR atas nama orang lain bukan hal
       yang mau kita lakukan, jadi label ini tidak pernah ikut ke bank. */
    if (qrisFor) {
      const campaign = String(activeCampaign || '').trim();
      qrisFor.textContent = campaign ? tr('qrisFor', { campaign }) : '';
      qrisFor.hidden = !campaign;
    }
    qrisMerchant.textContent = QR.merchant;
    qrisNmid.textContent = `NMID ${QR.nmid}`;
    qrisBox.hidden = false;
    if (payboxEl) payboxEl.hidden = !online;
    return true;
  };

  const clearQris = () => {
    if (!qrisBox) return;
    qrisBox.hidden = true;
    qrisQr.innerHTML = '';
    if (payboxEl) payboxEl.hidden = false;
  };

  const payNoteKey = () => (clientKey ? 'payNoteBoth' : (QR && QR.ready ? 'payNoteQris' : 'payNoteManual'));

  let snapAmount = 0;
  let snapSlug = '';
  let snapBusy = false;
  let campaignCache = null;
  let snapLoading = null;

  const setManualVisible = (visible) => {
    manualEls.forEach((el) => el.classList.toggle('pay-hidden', !visible));
  };

  /* Saat jalur online tampil, tombol WhatsApp turun jadi opsi kedua supaya
     donatur tidak melihat dua tombol besar yang sama-sama memanggil. */
  const setOnlineVisible = (visible) => {
    if (!payOnline) return;
    payOnline.hidden = !visible;
    confirmWa.classList.toggle('btn-outline', Boolean(visible));
    confirmWa.classList.toggle('btn-accent', !visible);
  };

  const setStatus = (kind, text) => {
    if (!snapStatus) return;
    if (!text) {
      snapStatus.hidden = true;
      snapStatus.textContent = '';
      snapStatus.className = 'pay-status';
      return;
    }
    snapStatus.hidden = false;
    snapStatus.textContent = text;
    snapStatus.className = `pay-status is-${kind}`;
  };

  const setSnapLabel = (busy) => {
    if (!snapBtn) return;
    snapBtn.disabled = busy;
    snapBtn.textContent = busy ? tr('snapPaying') : tr('snapPay');
  };

  const campaignList = async () => {
    if (campaignCache) return campaignCache;
    try {
      const res = await window.DK.request('/api/campaigns');
      campaignCache = (res.items || []).filter((item) => item && item.slug);
    } catch {
      campaignCache = [];
    }
    return campaignCache;
  };

  /* Program mendesak paling atas: aturan yang sama dengan rail "Mendesak" di
     beranda (urgent atau dibintang), diambil pertama dari urutan server. */
  let urgentCampaign = null;
  let urgentSolved = false;
  const topUrgent = async () => {
    if (urgentSolved) return urgentCampaign;
    const list = await campaignList();
    urgentCampaign = list.find((item) => item.urgent || Number(item.featured_order) > 0) || null;
    urgentSolved = true;
    return urgentCampaign;
  };

  /* Nomor hanya boleh masuk kalau judulnya benar-benar program yang terbit
     (kebijakan donor_contacts_add di Supabase). Label cadangan "Program pilihan"
     bukan judul nyata, jadi ditukar lebih dulu dengan program mendesak teratas:
     tanpa ini database menolak nomor donatur diam-diam. /api/campaigns sudah
     menyaring status=published, jadi semua judul di daftar itu pasti diterima. */
  const ensureRealCampaign = async () => {
    const list = await campaignList();
    const wanted = String(activeCampaign || '').trim().toLowerCase();
    if (list.some((item) => String(item.title || '').trim().toLowerCase() === wanted)) return;
    const pick = (await topUrgent()) || list[0];
    if (!pick || !pick.title) return;
    activeCampaign = String(pick.title);
    if (modalCampaign) modalCampaign.textContent = activeCampaign;
  };

  /* Nomor memakai aturan yang sama dengan dashboard: 62…, dan nomor rumah
     ditolak. Panjang/pendek angka sudah dicek di js/api.js. */
  const normalizeWa = window.DK.normalizeWa;
  const waDisplay = (value) => window.DK.formatWa(value);

  const accountWa = () => {
    const acc = window.DKAccount;
    return acc && acc.whatsapp ? String(acc.whatsapp() || '') : '';
  };

  const accountEmail = () => {
    const profile = window.DKAccount && window.DKAccount.profile ? window.DKAccount.profile() : null;
    return String((profile && profile.email) || '').slice(0, 160);
  };

  /* Nomor dikirim ke tabel donor_contacts. Yang boleh membacanya hanya akun
     admin (Row Level Security), dan kegagalan kirim tidak pernah menghambat
     donasi: nomornya tetap ikut tertulis di pesan WhatsApp donatur. */
  const saveContact = (whatsapp, amount, name, message) => {
    if (!whatsapp) return;
    window.DK.request('/api/contacts', {
      method: 'POST',
      body: {
        whatsapp,
        name,
        email: accountEmail(),
        source: 'donasi',
        amount,
        campaign_title: activeCampaign,
        note: message,
      },
    }).catch(() => { /* pencatatan bukan syarat sahnya donasi */ });
  };

  async function resolveSlug() {
    const fromUrl = String(new URLSearchParams(window.location.search).get('slug') || '').trim().slice(0, 120);
    if (fromUrl) return fromUrl;
    const list = await campaignList();
    if (!list.length) return '';
    const wanted = String(activeCampaign || '').trim().toLowerCase();
    const hit = list.find((item) => String(item.title || '').trim().toLowerCase() === wanted);
    const picked = hit || (await topUrgent()) || list[0];
    if (!hit && modalCampaign && picked.title) modalCampaign.textContent = picked.title;
    return String(picked.slug || '');
  }

  const loadSnap = () => {
    if (window.snap) return Promise.resolve(true);
    if (snapLoading) return snapLoading;
    snapLoading = new Promise((resolve) => {
      const el = document.createElement('script');
      el.src = SNAP_SRC;
      el.async = true;
      el.onload = () => resolve(Boolean(window.snap));
      el.onerror = () => {
        snapLoading = null;
        resolve(false);
      };
      document.head.appendChild(el);
    });
    return snapLoading;
  };

  /* Webhook yang menilai lunas, bukan browser. Halaman cuma menanyakan
     statusnya beberapa kali supaya donatur melihat kepastian. */
  async function waitSettled(orderId) {
    for (let round = 0; round < 8; round += 1) {
      try {
        const res = await fetch(`/api/midtrans/status?order=${encodeURIComponent(orderId)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.paid) return true;
          if (['expire', 'cancel', 'deny', 'failure', 'amount_mismatch'].includes(data.status)) return false;
        }
      } catch {
        /* server belum sempat mencatat, coba lagi */
      }
      await new Promise((done) => window.setTimeout(done, 3000));
    }
    return false;
  }

  /* Setelah popup selesai, tombol dikunci supaya donatur tidak membuat order
     kedua untuk nominal yang sama. */
  const setSnapDone = () => {
    snapBusy = true;
    if (snapBtn) {
      snapBtn.disabled = true;
      snapBtn.textContent = tr('snapDone');
    }
    if (snapNote) snapNote.hidden = true;
  };

  async function finishPayment(orderId) {
    setSnapDone();
    setStatus('wait', tr('snapChecking'));
    const settled = await waitSettled(orderId);
    setManualVisible(settled);
    setStatus(settled ? 'ok' : 'wait', settled ? tr('snapPaid') : tr('snapPending'));
    if (settled && window.DKTrack) {
      window.DKTrack('donation_completed', { campaign: activeCampaign, value: snapAmount, currency: 'IDR' });
    }
  }

  async function startSnap() {
    if (snapBusy) return;
    if (!snapSlug || snapAmount < SNAP_MIN) {
      setStatus('warn', tr('snapNoChannel'));
      return;
    }
    snapBusy = true;
    setSnapLabel(true);
    setStatus('', '');
    try {
      const res = await fetch('/api/midtrans/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: snapAmount,
          campaign_slug: snapSlug,
          donor_name: nameInput.value.trim(),
          note: messageInput.value.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        setStatus('warn', data.error === 'invalid_amount' ? tr('minAmount') : tr('snapFailed'));
        return;
      }
      const ok = await loadSnap();
      if (!ok || !window.snap) {
        setStatus('warn', tr('snapFailed'));
        return;
      }
      window.snap.pay(data.token, {
        onSuccess: () => { finishPayment(data.order_id); },
        onPending: () => { setStatus('wait', tr('snapPending')); },
        onError: () => { setStatus('warn', tr('snapFailed')); },
        onClose: () => { setStatus('', ''); },
      });
    } catch {
      setStatus('warn', tr('snapFailed'));
    } finally {
      snapBusy = false;
      setSnapLabel(false);
    }
  }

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
    waInput.value = accountWa();
    messageInput.value = '';
    errorBox.hidden = true;
    errorBox.textContent = '';
    formStep.classList.remove('is-hidden');
    successStep.classList.add('is-hidden');
    copyGopay.textContent = tr('copyGopay');
    copyGopay.classList.remove('is-copied');
    snapAmount = 0;
    snapSlug = '';
    snapBusy = false;
    if (snapNote) snapNote.hidden = false;
    setOnlineVisible(false);
    if (snapBtn) setSnapLabel(false);
    setStatus('', '');
    setManualVisible(true);
    clearQris();
    if (formPayNote) {
      formPayNote.textContent = tr(payNoteKey());
    }
    modalPanel.scrollTop = 0;
  };

  const openModal = (campaign, presetAmount = 0, focusCustom = false) => {
    lastFocused = document.activeElement;
    const onPage = (document.getElementById('detailTitle') || {}).textContent || '';
    activeCampaign = campaign || onPage.trim() || tr('defaultCampaign');
    modalCampaign.textContent = activeCampaign;
    resetForm();
    if (presetAmount >= 1000) {
      customInput.value = String(presetAmount);
      const match = amountButtons.find((btn) => Number(btn.dataset.amount) === presetAmount);
      if (match) {
        match.classList.add('is-selected');
        selectedAmount = presetAmount;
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

  /* Tombol donasi yang tidak menyebut program — termasuk tombol Donasi di tengah
     menu bawah — selalu membuka formulir untuk program mendesak paling atas. */
  document.addEventListener('click', async (event) => {
    const trigger = event.target.closest('[data-open-donate]');
    if (!trigger) return;
    event.preventDefault();
    const preset = Number(trigger.dataset.amount) || 0;
    const focusCustom = trigger.hasAttribute('data-custom-amount');
    if (trigger.dataset.campaign) {
      openModal(trigger.dataset.campaign, preset, focusCustom);
      return;
    }
    /* Di halaman program, donatur sedang membaca program itu: formulir mengikuti
       judul halaman. Program mendesak paling atas hanya jadi tujuan di halaman
       yang tidak punya program sendiri (beranda dan kartu unggulan). */
    const onPage = String((document.getElementById('detailTitle') || {}).textContent || '').trim();
    if (onPage) {
      openModal('', preset, focusCustom);
      return;
    }
    const pick = await topUrgent();
    openModal(pick ? pick.title : '', preset, focusCustom);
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

  waInput.addEventListener('input', () => { errorBox.hidden = true; });

  amountButtons.forEach(btn => btn.addEventListener('click', () => {
    clearAmountSelection();
    btn.classList.add('is-selected');
    selectedAmount = Number(btn.dataset.amount);
    /* Kotak nominal ikut terisi supaya donatur melihat angka yang sama
       di dua tempat. Kalau kotaknya dia ubah sendiri, seleksi lepas. */
    customInput.value = String(selectedAmount);
    errorBox.hidden = true;
  }));

  customInput.addEventListener('input', () => {
    /* Kotak nominal jadi angka terakhir yang berlaku; tombol preset hanya
       ikut tersorot selama isinya masih persis sama dengan salah satunya. */
    const typed = Math.floor(Number(customInput.value));
    const match = amountButtons.find((btn) => Number(btn.dataset.amount) === typed);
    amountButtons.forEach((btn) => btn.classList.toggle('is-selected', btn === match));
    selectedAmount = match ? typed : 0;
    errorBox.hidden = true;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const customValue = Math.floor(Number(customInput.value));
    const amount = selectedAmount || customValue;

    if (!Number.isFinite(amount) || amount < 1000) {
      errorBox.textContent = tr('minAmount');
      errorBox.hidden = false;
      return;
    }

    const whatsapp = normalizeWa(waInput.value);
    if (!whatsapp) {
      errorBox.textContent = waInput.value.trim() ? tr('waInvalid') : tr('waRequired');
      errorBox.hidden = false;
      waInput.focus();
      return;
    }

    snapAmount = amount;
    snapSlug = '';
    errorBox.hidden = true;
    errorBox.textContent = '';
    await ensureRealCampaign();
    setManualVisible(true);
    setStatus('', '');
    if (snapBtn) setSnapLabel(false);
    setOnlineVisible(false);
    if (clientKey && amount >= SNAP_MIN) {
      try {
        snapSlug = await resolveSlug();
      } catch {
        snapSlug = '';
      }
      setOnlineVisible(Boolean(snapSlug));
    }
    const online = Boolean(snapSlug);
    const qrisShown = setQris(amount, online);

    const name = nameInput.value.trim();
    const message = messageInput.value.trim();
    saveContact(whatsapp, amount, name, message);
    const donor = name
      ? (isEn() ? ` on behalf of <strong>${escapeHtml(name)}</strong>` : ` a.n. <strong>${escapeHtml(name)}</strong>`)
      : '';
    const lead = isEn()
      ? `A donation of <strong>Rp ${rupiah.format(amount)}</strong> for <strong>${escapeHtml(activeCampaign)}</strong>${donor} `
      : `Donasi <strong>Rp ${rupiah.format(amount)}</strong> untuk <strong>${escapeHtml(activeCampaign)}</strong>${donor} `;
    let tail;
    if (online) {
      tail = isEn()
        ? 'is ready. Pay below with QRIS, e-wallet, virtual account, or card.'
        : 'siap dibayar. Selesaikan di bawah lewat QRIS, e-wallet, virtual account, atau kartu.';
    } else if (qrisShown) {
      tail = isEn()
        ? 'is ready to process. Scan the QRIS below, the amount is already filled in, then send your proof via WhatsApp.'
        : 'siap diproses. Pindai QRIS di bawah, nominalnya sudah terisi, lalu kirim bukti melalui WhatsApp.';
    } else {
      tail = isEn()
        ? 'is ready to process. Please transfer the exact amount, then send your proof via WhatsApp.'
        : 'siap diproses. Silakan transfer sesuai nominal, lalu kirim bukti melalui WhatsApp.';
    }
    successText.innerHTML = lead + tail;

    const blessing = message
      ? (isEn() ? `\nMy message or prayer: ${message}` : `\nPesan atau doa: ${message}`)
      : '';
    const waLine = isEn() ? `\nMy WhatsApp number: ${waDisplay(whatsapp)}` : `\nNomor WhatsApp saya: ${waDisplay(whatsapp)}`;
    const waText = isEn()
      ? `Hello, my name is ${name || 'a donor'} and I would like to confirm a donation ` +
        `of Rp ${rupiah.format(amount)} for the program ${activeCampaign}.${blessing}${waLine}\nHere is my transfer proof:`
      : `Halo, saya ${name || 'donatur'} ingin konfirmasi donasi ` +
        `Rp ${rupiah.format(amount)} untuk program ${activeCampaign}.${blessing}${waLine}\nBerikut bukti transfer saya:`;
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
    if (snapBtn && !snapBtn.disabled) snapBtn.textContent = tr('snapPay');
    if (snapNote) snapNote.textContent = tr('snapNote');
    if (formPayNote) formPayNote.textContent = tr(payNoteKey());
  });

  if (snapBtn) snapBtn.addEventListener('click', startSnap);
  if (snapNote) snapNote.textContent = tr('snapNote');
  if (formPayNote) formPayNote.textContent = tr(payNoteKey());
})();
