/*
   Membuat token pembayaran Snap lewat akun Midtrans situs ini.

   MIDTRANS_SERVER_KEY hanya dibaca dari environment variable Vercel.
   Key itu tidak pernah masuk respons, tidak pernah ditulis ke log, dan tidak
   pernah ada di file front-end mana pun. Yang dikirim ke browser hanyalah
   token Snap (memang boleh terlihat) dan nomor order kami sendiri.
*/

const MIN_AMOUNT = 10000;
const MAX_AMOUNT = 100000000;

const SB = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || '';

//awalan SB-Mid-server- = akun sandbox; environment ikut key, tidak ada flag yang bisa tertukar
const SANDBOX = SERVER_KEY.startsWith('SB-Mid-server-');
const SNAP_HOST = SANDBOX ? 'https://app.sandbox.midtrans.com' : 'https://app.midtrans.com';

const rate = new Map();

function headers(extra) {
  return Object.assign(
    {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
    },
    extra || {},
  );
}

async function supabase(path, init) {
  const res = await fetch(`${SB}/rest/v1/${path}`, Object.assign({}, init, { headers: headers(init && init.headers) }));
  const text = await res.text();
  if (!res.ok) throw new Error(`supabase_${res.status}`);
  return text ? JSON.parse(text) : null;
}

function newOrderId() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `DKS-${stamp}-${rand}`;
}

function tooFast(ip) {
  const now = Date.now();
  const hits = (rate.get(ip) || []).filter((t) => now - t < 60000);
  if (hits.length >= 6) return true;
  hits.push(now);
  rate.set(ip, hits);
  return false;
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

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (tooFast(ip)) {
    res.status(429).json({ error: 'too_many_requests' });
    return;
  }

  const body = req.body || {};
  const amount = Math.floor(Number(body.amount));
  const slug = String(body.campaign_slug || '').trim().slice(0, 120);
  const donor = String(body.donor_name || '').trim().slice(0, 80) || 'Sahabat Kita';
  const note = String(body.note || '').trim().slice(0, 200);

  if (!Number.isFinite(amount) || amount < MIN_AMOUNT || amount > MAX_AMOUNT) {
    res.status(400).json({ error: 'invalid_amount' });
    return;
  }
  if (!slug) {
    res.status(400).json({ error: 'campaign_required' });
    return;
  }

  let campaign = null;
  try {
    const rows = await supabase(
      `campaigns?select=id,slug,title,status&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      { method: 'GET' },
    );
    campaign = (rows || [])[0] || null;
  } catch (err) {
    console.error('charge: campaign lookup failed', err && err.message);
    res.status(502).json({ error: 'storage_unavailable' });
    return;
  }
  if (!campaign || campaign.status !== 'published') {
    res.status(404).json({ error: 'campaign_not_found' });
    return;
  }

  const orderId = newOrderId();
  const snapBody = {
    transaction_details: { order_id: orderId, gross_amount: amount },
    item_details: [{ id: String(campaign.id), name: String(campaign.title).slice(0, 100), quantity: 1, price: amount }],
    customer_details: { first_name: donor, user_name: donor },
  };

  try {
    await supabase('payments', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify([
        {
          order_id: orderId,
          campaign_id: campaign.id,
          campaign_title: campaign.title,
          donor_name: donor,
          note,
          amount,
          txn_status: 'created',
        },
      ]),
    });
  } catch (err) {
    console.error('charge: intent record failed', err && err.message);
    res.status(502).json({ error: 'storage_unavailable' });
    return;
  }

  try {
    const auth = Buffer.from(`${SERVER_KEY}:`).toString('base64');
    const mid = await fetch(`${SNAP_HOST}/snap/v1/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
      body: JSON.stringify(snapBody),
    });
    const text = await mid.text();
    if (!mid.ok) {
      console.error('charge: snap rejected', mid.status);
      await supabase(`payments?order_id=eq.${encodeURIComponent(orderId)}`, { method: 'DELETE' }).catch(() => {});
      res.status(502).json({ error: 'gateway_unavailable' });
      return;
    }
    let data = null;
    try {
      data = JSON.parse(text);
    } catch (e) {
      data = null;
    }
    const token = data && (data.token || data.redirect_url);
    if (!token) {
      await supabase(`payments?order_id=eq.${encodeURIComponent(orderId)}`, { method: 'DELETE' }).catch(() => {});
      res.status(502).json({ error: 'gateway_unavailable' });
      return;
    }
    res.status(200).json({ token, order_id: orderId, sandbox: SANDBOX });
  } catch (err) {
    console.error('charge: snap unreachable', err && err.message);
    await supabase(`payments?order_id=eq.${encodeURIComponent(orderId)}`, { method: 'DELETE' }).catch(() => {});
    res.status(502).json({ error: 'gateway_unreachable' });
  }
};
