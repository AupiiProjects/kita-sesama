/*
   Menerima notifikasi pembayaran dari Midtrans.

   Fungsi ini adalah satu-satunya tempat Server Key dipakai untuk MEMERIKSA,
   bukan untuk mengirim. Notifikasi yang tanda tangannya tidak cocok dibuang
   sebelum menyentuh database, jadi orang lain tidak bisa melaporkan
   "donasi sudah lunas" demi appearing di dinding donatur.

   Aturan penting: webhook ini TIDAK PERNAH menulis ke tabel donations.
   Ia hanya mencatat status. Donasi baru benar-benar terbit dan tampil publik
   setelah akun admin menekan Setujui di dashboard.
*/

const crypto = require('crypto');

const SB = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || '';

const PAID = new Set(['settlement', 'capture']);
const KNOWN = new Set([
  'pending', 'settlement', 'capture', 'cancel', 'expire', 'refund', 'deny', 'failure', 'in_white_settle',
]);

function expectedSignature(payload) {
  const raw = `${payload.order_id}${payload.status_code}${payload.gross_amount}${SERVER_KEY}`;
  return crypto.createHash('md5').update(raw).digest('hex');
}

function sameHash(a, b) {
  const x = Buffer.from(String(a || ''), 'utf8');
  const y = Buffer.from(String(b || ''), 'utf8');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

async function patch(orderId, values) {
  const res = await fetch(
    `${SB}/rest/v1/payments?order_id=eq.${encodeURIComponent(orderId)}`,
    {
      method: 'PATCH',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(Object.assign({}, values, { updated_at: new Date().toISOString() })),
    },
  );
  if (!res.ok) throw new Error(`supabase_patch_${res.status}`);
}

async function lookup(orderId) {
  const res = await fetch(
    `${SB}/rest/v1/payments?select=id,order_id,amount,txn_status,donation_id&order_id=eq.${encodeURIComponent(orderId)}&limit=1`,
    { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } },
  );
  if (!res.ok) throw new Error(`supabase_read_${res.status}`);
  const rows = await res.json();
  return (rows || [])[0] || null;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }
  if (!SB || !SERVICE_KEY || !SERVER_KEY) {
    res.status(503).json({ error: 'payment_not_configured' });
    return;
  }

  const data = req.body || {};
  if (!data.order_id || !data.status_code || !data.signature_verify) {
    res.status(400).json({ error: 'malformed_notification' });
    return;
  }

  if (!sameHash(expectedSignature(data), data.signature_verify)) {
    console.warn('webhook: signature mismatch for order', String(data.order_id).slice(0, 40));
    res.status(401).json({ error: 'invalid_signature' });
    return;
  }

  const orderId = String(data.order_id).slice(0, 120);
  const status = String(data.transaction_status || '').toLowerCase();

  let row = null;
  try {
    row = await lookup(orderId);
  } catch (err) {
    console.error('webhook: lookup failed', err && err.message);
    res.status(500).json({ error: 'storage_unavailable' });
    return;
  }
  if (!row) {
    // order bukan milik situs ini (atau sudah dibersihkan) — akui supaya Midtrans berhenti mengirim ulang
    res.status(200).json({ received: true, known: false });
    return;
  }

  const reported = Math.floor(Number(data.gross_amount));
  if (!Number.isFinite(reported) || reported !== Number(row.amount)) {
    console.warn('webhook: gross amount differs from intent', orderId);
    await patch(orderId, { txn_status: 'amount_mismatch' }).catch(() => {});
    res.status(200).json({ received: true, verified: false, reason: 'amount_mismatch' });
    return;
  }

  const when = data.transaction_time || data.settlement_time || null;
  const next = {
    txn_status: KNOWN.has(status) ? status : 'unknown_status',
    payment_type: String(data.payment_type || '').slice(0, 40),
    gross_amount: reported,
    fraud_status: String(data.fraud_status || '').slice(0, 20),
    raw_status_at: when ? new Date(when).toISOString() : new Date().toISOString(),
  };
  if (PAID.has(next.txn_status) && String(data.fraud_status || '').toLowerCase() !== 'fraud') {
    next.paid_at = when ? new Date(when).toISOString() : new Date().toISOString();
  } else if (!PAID.has(next.txn_status)) {
    next.paid_at = null;
  }

  try {
    await patch(orderId, next);
  } catch (err) {
    console.error('webhook: patch failed', err && err.message);
    res.status(500).json({ error: 'storage_unavailable' });
    return;
  }

  res.status(200).json({ received: true, verified: true });
};
