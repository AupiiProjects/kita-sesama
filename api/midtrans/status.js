/*
   Menanyakan status satu pembayaran ke halaman donasi.

   Browser tidak boleh membaca tabel payments langsung (RLS menolaknya), jadi
   fungsi server ini yang membaca lalu hanya membalas statusnya saja: tanpa
   nama donatur, tanpa catatan, tanpa identitas proyek. Nomor order berbentuk
   acak dan hanya tahu dirinya sendiri.
*/

const SB = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

async function lookup(orderId) {
  const res = await fetch(
    `${SB}/rest/v1/payments?select=txn_status,paid_at,payment_type,order_id&order_id=eq.${encodeURIComponent(orderId)}&limit=1`,
    { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } },
  );
  if (!res.ok) throw new Error(`supabase_read_${res.status}`);
  const rows = await res.json();
  return (rows || [])[0] || null;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }
  if (!SB || !SERVICE_KEY) {
    res.status(503).json({ error: 'payment_not_configured' });
    return;
  }

  const orderId = String((req.query && req.query.order) || '').trim().slice(0, 120);
  if (!/^DKS-[A-Z0-9-]{6,64}$/.test(orderId)) {
    res.status(400).json({ error: 'bad_order' });
    return;
  }

  try {
    const row = await lookup(orderId);
    if (!row) {
      res.status(404).json({ error: 'order_not_found' });
      return;
    }
    res.status(200).json({
      status: row.txn_status,
      paid: Boolean(row.paid_at),
      payment_type: row.payment_type || '',
    });
  } catch (err) {
    console.error('status: lookup failed', err && err.message);
    res.status(502).json({ error: 'storage_unavailable' });
  }
};
