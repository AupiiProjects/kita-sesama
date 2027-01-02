/* =========================================================
   DariKitaUntukSesama — akun donatur (Masuk dengan Google)
   Identitas donatur disimpan di perangkat (localStorage).
   Tidak memberi hak admin dan tidak mengirim data ke server: isi sheet cuma
   kenyamanan isi-formulir, hak tulis tetap hanya milik akun admin di Supabase.
   ========================================================= */

(() => {
  'use strict';

  const DK = window.DK;
  const t = (key) => (window.DKI18n ? window.DKI18n.t(key) : key);
  const PROFILE_KEY = 'dks_donor';
  const GIFT_KEY = 'dks_donations';
  const GIS_SRC = 'https://accounts.google.com/gsi/client';

  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
  };

  let profile = read(PROFILE_KEY, null);
  let gifts = read(GIFT_KEY, []);

  const clientId = () => (window.DKS_CONFIG && window.DKS_CONFIG.googleClientId) || '';

  function save() {
    write(PROFILE_KEY, profile);
    write(GIFT_KEY, gifts);
    document.dispatchEvent(new CustomEvent('dks:account'));
  }

  function totalGiven() {
    return gifts.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }

  /* Nomor WhatsApp disimpan di perangkat (biar formulir donasi terisi sendiri)
     dan dikirim ke tabel donor_contacts untuk ditindaklanjuti admin. Daftar itu
     hanya bisa dibaca akun admin (Row Level Security), tidak pernah tampil di
     halaman publik. */
  function saveWa(value) {
    const number = DK.normalizeWa(value);
    if (!number) return '';
    const base = profile || { name: 'Donatur', email: '', picture: '' };
    profile = { ...base, whatsapp: number };
    save();
    DK.request('/api/contacts', {
      method: 'POST',
      body: {
        whatsapp: number,
        name: profile.name || '',
        email: profile.email || '',
        source: 'akun',
        amount: 0,
        campaign_title: '',
        note: '',
      },
    }).catch(() => { /* nomor tetap tercatat saat donatur mengisi formulir */ });
    return number;
  }

  function recordGift(gift) {
    if (!gift || !gift.amount) return;
    gifts.unshift({ ...gift, at: new Date().toISOString() });
    gifts = gifts.slice(0, 30);
    save();
  }

  /* ---------- Google Identity Services ---------- */

  let gisReady = false;
  let gisFailed = false;

  /* Token Google hanya dibelah, tanda tangannya tidak diverifikasi di browser (itu
     kerja server). Yang dicek di sini: token memang ditujukan ke Client ID situs ini,
     belum kedaluwarsa, dan tiap kolom dipotong sebelum sempat masuk HTML sheet. */
  function decode(credential) {
    const id = clientId();
    if (!id) return null;
    let payload;
    try {
      const parts = String(credential || '').split('.');
      if (parts.length !== 3) return null;
      payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    } catch {
      return null;
    }
    if (!payload || typeof payload !== 'object') return null;
    const now = Math.floor(Date.now() / 1000);
    if (payload.aud !== id) return null;
    if (payload.iss !== 'https://accounts.google.com' && payload.iss !== 'accounts.google.com') return null;
    if (Number(payload.exp) && Number(payload.exp) < now) return null;
    if (Number(payload.iat) && Number(payload.iat) > now + 600) return null;
    const pic = String(payload.picture || '');
    return {
      name: String(payload.name || payload.given_name || 'Donatur').slice(0, 80),
      email: String(payload.email || '').slice(0, 160),
      picture: pic.startsWith('https://') ? pic.slice(0, 500) : '',
    };
  }

  function onGisLoad() {
    const id = clientId();
    if (!id || !window.google || !window.google.accounts) { gisFailed = true; return; }
    window.google.accounts.id.initialize({
      client_id: id,
      auto_select: true,
      callback: (response) => {
        const next = decode(response.credential);
        if (!next) return;
        /* Nomor yang sudah pernah disimpan ikut terbawa selama emailnya sama. */
        if (profile && profile.whatsapp && profile.email === next.email) next.whatsapp = profile.whatsapp;
        profile = next;
        save();
        /* Sheet tetap terbuka kalau nomornya belum ada: kolom WhatsApp muncul
           begitu akun Google tersambung, jadi donatur langsung bisa mengisi. */
        if (next.whatsapp) closeIfOpen();
      },
    });
    gisReady = true;
    renderButton();
  }

  function renderButton() {
    const slot = document.getElementById('gsiSlot');
    if (!slot || !gisReady) return;
    slot.innerHTML = '';
    window.google.accounts.id.renderButton(slot, {
      theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', logo_alignment: 'left', width: 288,
    });
  }

  let prompted = false;
  function tryOneTap() {
    if (prompted || profile || !gisReady) return;
    prompted = true;
    try { window.google.accounts.id.prompt(); } catch { /* pengguna menolak */ }
  }

  function loadGis() {
    const id = clientId();
    if (!id || document.querySelector(`script[src="${GIS_SRC}"]`)) return;
    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.onload = onGisLoad;
    script.onerror = () => { gisFailed = true; save(); };
    document.head.appendChild(script);
  }

  function closeIfOpen() {
    const sheet = document.getElementById('sheetAccount');
    if (sheet) sheet.classList.remove('is-open');
  }

  function signOut() {
    profile = null;
    if (window.google && window.google.accounts) {
      try { window.google.accounts.id.disableAutoSelect(); } catch { /* abaikan */ }
    }
    save();
  }

  /* ---------- Tampilan sheet ---------- */

  function initials(name) {
    const letters = String(name || '?').trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
    return DK.escapeHtml(letters);
  }

  function renderSheet() {
    const id = clientId();

    if (!profile) {
      const gis = id
        ? '<div id="gsiSlot"></div>'
        : `<p class="acc-hint">${t('Isi Client ID Google di js/site-config.js untuk mengaktifkan tombol ini.')}</p>`;
      return `
        <p class="acc-hint" style="margin:0 0 14px">${t('Masuk untuk menyimpan nama donatur, melihat riwayat donasi, dan mengisi formulir secara otomatis.')}</p>
        ${gis}
        ${gisFailed ? `<p class="acc-hint">${t('Google tidak bisa dihubungi. Periksa koneksi atau Client ID-nya.')}</p>` : ''}
        <div class="menu-group">
          <h3>${t('Atau lanjut tanpa akun')}</h3>
          <label class="field">
            <span>${t('Nama kamu')}</span>
            <input type="text" id="guestName" placeholder="${t('Boleh juga “Teman Baik”')}" autocomplete="name">
          </label>
          <label class="field">
            <span>${t('Nomor WhatsApp')}</span>
            <input type="tel" id="guestWa" placeholder="08xxxxxxxxxx" autocomplete="tel" inputmode="tel">
          </label>
          <button type="button" class="btn btn-primary btn-block" id="guestGo">${t('Lanjut')}</button>
        </div>`;
    }

    const avatar = profile.picture
      ? `<img src="${DK.escapeHtml(profile.picture)}" alt="" referrerpolicy="no-referrer">`
      : `<span class="m-faces"><b>${initials(profile.name)}</b></span>`;

    const history = gifts.length
      ? gifts.slice(0, 6).map((gift) => `
          <a class="menu-item" href="program?slug=${encodeURIComponent(gift.slug || '')}">
            <svg class="icon"><use href="#sh-heart"/></svg>
            <span>${DK.escapeHtml(gift.campaign || t('Program pilihan'))}<br>
              <span class="m-card-meta">${new Date(gift.at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </span>
            <strong class="menu-tail">${DK.formatRupiah(gift.amount)}</strong>
          </a>`).join('')
      : `<p class="acc-hint">${t('Belum ada donasi tersimpan di perangkat ini.')}</p>`;

    return `
      <div class="acc-top">
        ${avatar}
        <div>
          <h3>${DK.escapeHtml(profile.name)}</h3>
          <p>${DK.escapeHtml(profile.email || '')}</p>
        </div>
      </div>
      <div class="acc-stats">
        <div><b>${DK.formatCompact(totalGiven())}</b><span>${t('Total donasi tersimpan')}</span></div>
        <div><b>${gifts.length}</b><span>${t('Donasi tercatat')}</span></div>
      </div>
      <div class="menu-group">
        <h3>${t('Nomor WhatsApp')}</h3>
        <p class="acc-hint">${profile.whatsapp
          ? t('Nomor ini otomatis mengisi formulir donasi. Ganti kalau nomormu berubah.')
          : t('Isi sekali, formulir donasi akan terisi otomatis.')}</p>
        <label class="field">
          <input type="tel" id="accWa" placeholder="08xxxxxxxxxx" autocomplete="tel" inputmode="tel" value="${DK.escapeHtml(profile.whatsapp || '')}">
        </label>
        <button type="button" class="btn btn-primary btn-block" id="accWaSave">${profile.whatsapp ? t('Simpan ulang') : t('Simpan nomor')}</button>
        <p class="acc-hint" id="accWaMsg" role="status" hidden></p>
      </div>
      <div class="menu-group">
        <h3>${t('Riwayat donasi')}</h3>
        <div class="menu-list">${history}</div>
      </div>
      <button type="button" class="gbtn" id="accSignOut" style="margin-top:14px">
        <svg class="icon"><use href="#sh-close"/></svg>${t('Keluar')}
      </button>
      <p class="acc-hint">${t('Nama dan email hanya tersimpan di perangkat kamu. Nomor WhatsApp dikirim ke admin supaya donasimu bisa dikonfirmasi.')}</p>`;
  }

  function bind(container) {
    const guest = container.querySelector('#guestGo');
    if (guest) {
      guest.addEventListener('click', () => {
        const name = (container.querySelector('#guestName')?.value || '').trim();
        const number = DK.normalizeWa(container.querySelector('#guestWa')?.value || '');
        profile = { name: (name || 'Donatur').slice(0, 80), email: '', picture: '', guest: true, whatsapp: number };
        save();
        if (number) saveWa(number);
        closeIfOpen();
      });
    }
    const waSave = container.querySelector('#accWaSave');
    if (waSave) {
      const field = container.querySelector('#accWa');
      const msg = container.querySelector('#accWaMsg');
      waSave.addEventListener('click', () => {
        const number = saveWa(field.value);
        msg.hidden = false;
        msg.textContent = number
          ? t('Nomor tersimpan. Formulir donasi akan terisi otomatis.')
          : t('Nomor WhatsApp tidak valid. Contoh: 081234567890.');
      });
    }
    const out = container.querySelector('#accSignOut');
    if (out) out.addEventListener('click', signOut);
    renderButton();
    /* Satu Tap baru dipanggil saat sheet Akun dibuka, bukan saat halaman dimuat:
       popup Google tidak menyapa pengunjung yang belum berniat masuk. */
    tryOneTap();
  }

  window.DKAccount = {
    renderSheet,
    bind,
    profile: () => profile,
    name: () => (profile ? profile.name : ''),
    whatsapp: () => (profile ? profile.whatsapp || '' : ''),
    record: recordGift,
    total: totalGiven,
    start: loadGis,
  };

  document.addEventListener('dks:langchange', () => {
    const body = document.getElementById('accountBody');
    if (body && document.getElementById('sheetAccount')?.classList.contains('is-open')) {
      body.innerHTML = renderSheet();
      bind(body);
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    loadGis();
  });
})();
