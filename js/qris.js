/* QRIS dinamis sementara.
   Cara kerjanya: payload QRIS statis milik yayasan diurai per tag EMVCo, tag 54
   (Amount) dipasang sesuai nominal yang donatur pilih, lalu CRC16 dihitung ulang.
   Ini bukan pengganti Midtrans: tidak ada webhook, jadi pembayaran tetap harus
   dikonfirmasi lewat WhatsApp supaya admin bisa mengesahkannya.
   Amanah yang dijaga di file ini:
   - selama DKS_CONFIG.qrisPayload kosong, tidak ada apa pun yang tampil;
   - QR tidak pernah dibuat dari data karangan — selalu dari payload asli yayasan;
   - NMID di dalam payload harus cocok dengan DKS_CONFIG.qrisNmid, kalau tidak,
     fitur ini diam (kita tidak mau menampilkan QRIS pihak lain). */

(() => {
  'use strict';

  const CFG = window.DKS_CONFIG || {};
  /* Spasi di dalam payload biarkan saja: nama merchant dan kota memang
     berisi spasi, membuangnya membuat CRC16 tidak cocok. Yang dibuang hanya
     baris/tab sisa menyalin dari layar. */
  const RAW = String(CFG.qrisPayload || '').replace(/[\r\n\t]+/g, '').trim();
  const WANT_NMID = String(CFG.qrisNmid || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  const MAX_AMOUNT = Number(CFG.qrisMaxAmount) || 10000000;

  const api = {
    ready: false,
    reason: '',
    merchant: '',
    nmid: '',
    build: () => null,
    svg: () => '',
  };
  window.DKQRIS = api;

  if (!RAW) return;

  /* CRC-16/CCITT-FALSE: polynomial 0x1021, awal 0xFFFF. EMVCo mewajibkan nilai
     ini di tag 63 dan menghitungnya atas seluruh isi termasuk "6304" sendiri. */
  const crc16 = (str) => {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i += 1) {
      crc ^= (str.charCodeAt(i) & 0xff) << 8;
      for (let bit = 0; bit < 8; bit += 1) {
        crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc;
  };

  const hex4 = (n) => n.toString(16).toUpperCase().padStart(4, '0');
  const tlv = (id, value) => `${id}${String(value.length).padStart(2, '0')}${value}`;
  const seal = (body) => `${body}6304${hex4(crc16(`${body}6304`))}`;
  const flat = (s) => String(s).toUpperCase().replace(/[^0-9A-Z]/g, '');

  /* Tag utama maupun sub-tag memakai bentuk ID-Panjang-Isi yang sama. */
  const readTags = (str) => {
    const tags = [];
    let i = 0;
    while (i < str.length) {
      if (!/^\d{4}/.test(str.slice(i, i + 4))) return null;
      const id = str.slice(i, i + 2);
      const len = Number(str.slice(i + 2, i + 4));
      const value = str.slice(i + 4, i + 4 + len);
      if (value.length !== len) return null;
      tags.push({ id, value });
      i += 4 + len;
    }
    return tags;
  };

  const inspect = (payload) => {
    if (!/^[\x20-\x7E]+$/.test(payload)) return { error: 'payload mengandung karakter di luar QRIS' };
    if (!payload.startsWith('000201')) return { error: 'payload tidak dimulai dengan "000201"' };
    const tags = readTags(payload);
    if (!tags) return { error: 'struktur tag tidak terbaca sebagai TLV' };
    const crc = tags[tags.length - 1];
    if (crc.id !== '63' || !/^[0-9A-Fa-f]{4}$/.test(crc.value)) {
      return { error: 'tag CRC (63) tidak berada di posisi terakhir' };
    }
    const body = tags.slice(0, -1).map((t) => tlv(t.id, t.value)).join('');
    if (hex4(crc16(`${body}6304`)) !== crc.value.toUpperCase()) {
      return { error: 'CRC16 tidak cocok dengan isi payload — biasanya ada karakter yang hilang saat disalin' };
    }
    if (tags.some((t) => t.id > '63')) {
      return { error: 'payload memakai tag di atas 63 (QR bertanda tangan acquirer, nominalnya tidak boleh diubah)' };
    }
    for (let i = 1; i < tags.length; i += 1) {
      if (tags[i].id <= tags[i - 1].id) return { error: 'nomor tag tidak urut naik' };
    }
    return { tags };
  };

  const found = inspect(RAW);
  if (found.error) {
    api.reason = found.error;
    console.warn('[QRIS] dinamis tidak aktif:', found.error);
    return;
  }

  const TAGS = found.tags;
  TAGS.forEach((t) => {
    if (t.id === '59') api.merchant = t.value.trim();
    if (t.id >= '26' && t.id <= '51') {
      (readTags(t.value) || []).forEach((sub) => {
        if (WANT_NMID && flat(sub.value) === WANT_NMID) api.nmid = sub.value.trim();
      });
    }
  });

  if (WANT_NMID && !api.nmid) {
    api.reason = `NMID ${CFG.qrisNmid} tidak ditemukan di dalam payload`;
    console.warn('[QRIS] dinamis tidak aktif:', api.reason);
    return;
  }

  api.ready = true;

  api.build = (amount) => {
    const value = Math.floor(Number(amount));
    if (!Number.isFinite(value) || value < 1 || value > MAX_AMOUNT) return null;
    const rows = TAGS.filter((t) => t.id !== '63' && t.id !== '54');
    rows.push({ id: '54', value: `${value}.00` });
    rows.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return seal(rows.map((t) => tlv(t.id, t.value)).join(''));
  };

  /* Quiet zone 4 modul di dalam viewBox: aplikasi bank menolak QR yang rapat ke
     tepi. Tingkat koreksi 'M' adalah batas minimum spesifikasi EMVCo. */
  api.svg = (payload) => {
    if (!payload || typeof window.qrcode !== 'function') return '';
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(payload);
      qr.make();
      return qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
    } catch (err) {
      console.warn('[QRIS] gambar gagal dibuat:', err && err.message);
      return '';
    }
  };
})();
