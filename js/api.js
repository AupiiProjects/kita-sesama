/* Lapisan data situs. Semua halaman (publik + dashboard) bicara lewat DK.request,
   dan seluruhnya dijawab Supabase.

   Supabase dipakai langsung dari browser: PostgREST untuk tabel, GoTrue untuk login
   admin, Storage untuk gambar. Keamanan tidak bergantung pada kode ini, melainkan pada
   Row Level Security di supabase/schema.sql — kunci publishable memang publik. */

(() => {
  'use strict';

  const CFG = window.DKS_CONFIG || {};
  const SB = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
  const SB_KEY = String(CFG.supabaseAnonKey || '');
  /* Baris lama dari backend Qoder menyimpan media sebagai /api/media/…; tautan itu
     hanya hidup di host yang punya /functions, jadi prefiks tetap memakai backendUrl. */
  const BASE = `${String(CFG.backendUrl || '').replace(/\/+$/, '')}/functions/v1/app`;
  const TOKEN_KEY = 'dks_session';
  const READY = Boolean(SB && SB_KEY);
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

  const nowSec = () => Math.floor(Date.now() / 1000);
  const stamp = () => new Date().toISOString();

  function fail(code, status) {
    const error = new Error(code);
    error.code = code;
    error.status = status;
    throw error;
  }

  /* ---------- sesi admin (GoTrue) ---------- */

  let session = null;
  let adminCache = null;

  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (raw) {
      const value = JSON.parse(atob(raw));
      if (value && value.a) session = value;
    }
  } catch { session = null; }

  function persistSession() {
    try {
      if (session) localStorage.setItem(TOKEN_KEY, btoa(JSON.stringify(session)));
      else localStorage.removeItem(TOKEN_KEY);
    } catch { /* storage unavailable */ }
    adminCache = null;
  }

  /* Dipakai admin.js setelah login/logout; isinya token opaque berbentuk sesi terenkripsi. */
  function setSessionToken(token) {
    if (!token) { session = null; persistSession(); return; }
    try {
      const value = JSON.parse(atob(token));
      if (value && value.a) { session = value; persistSession(); return; }
    } catch { /* sesi lama dari backend Qoder sudah tidak berlaku */ }
    session = null;
    persistSession();
  }

  const sessionToken = () => (session ? btoa(JSON.stringify(session)) : '');

  function applyAuth(data) {
    if (!data || !data.access_token) return null;
    session = {
      a: data.access_token,
      r: data.refresh_token || '',
      x: Number(data.expires_at) || nowSec() + Number(data.expires_in || 3600),
    };
    persistSession();
    return session.a;
  }

  async function accessToken() {
    if (!session) return '';
    if (nowSec() < Number(session.x || 0) - 60) return session.a;
    try {
      const response = await fetch(`${SB}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: SB_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ refresh_token: session.r }),
      });
      if (!response.ok) throw new Error('refresh');
      return applyAuth(await response.json()) || '';
    } catch {
      session = null;
      persistSession();
      return '';
    }
  }

  async function headers(extra = {}) {
    const value = { apikey: SB_KEY, ...extra };
    const token = await accessToken();
    if (token) value.Authorization = `Bearer ${token}`;
    return value;
  }

  /* ---------- PostgREST ---------- */

  async function rest(table, filters, options = {}) {
    if (!READY) fail('backend_unavailable', 503);
    const url = new URL(`${SB}/rest/v1/${table}`);
    for (const [key, value] of filters || []) url.searchParams.set(key, value);
    const init = { method: options.method || 'GET', headers: await headers(options.jsonBody ? { 'content-type': 'application/json' } : {}) };
    if (options.prefer) init.headers.PREFER = options.prefer;
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    const response = await fetch(url, init);
    if (response.status === 204) return null;
    let data = null;
    try { data = await response.json(); } catch { data = null; }
    if (!response.ok) {
      if (data && data.code === 'PGRST205') fail('schema_missing', 503);
      /* Kolom yang diminta/ditulis tidak ada di tabel = skema database ketinggalan
         versi, bukan isian pengguna yang salah. Tanpa cabang ini errornya menyamar
         jadi "data belum benar" sehingga pengguna tidak tahu harus ke SQL Editor. */
      if (data && (data.code === 'PGRST204' || data.code === '42703')) fail('schema_outdated', 400);
      if (response.status === 401 || response.status === 403) fail('unauthorized', 401);
      if (response.status === 404) fail('not_found', 404);
      if (data && data.code === '23505') fail('email_taken', 409);
      fail('invalid_input', response.status);
    }
    return data;
  }

  async function rpc(name, args = {}) {
    const response = await fetch(`${SB}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: await headers({ 'content-type': 'application/json' }),
      body: JSON.stringify(args),
    });
    let data = null;
    try { data = await response.json(); } catch { data = null; }
    if (!response.ok) fail((data && data.message) || `http_${response.status}`, response.status);
    const row = Array.isArray(data) ? data[0] : data;
    return row && typeof row === 'object' && name in row ? row[name] : row;
  }

  async function auth(path, options = {}) {
    const response = await fetch(`${SB}/auth/v1${path}`, {
      method: options.method || 'GET',
      headers: await headers(options.body ? { 'content-type': 'application/json' } : {}),
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    let data = null;
    try { data = await response.json(); } catch { data = null; }
    return { status: response.status, ok: response.ok, data };
  }

  async function tokenGrant(email, password) {
    const result = await auth('/token?grant_type=password', { method: 'POST', body: { email, password } });
    if (!result.ok) fail('invalid_credentials', 401);
    return result.data;
  }

  async function currentAdmin(force) {
    if (adminCache && !force) return adminCache;
    const token = await accessToken();
    if (!token) fail('unauthorized', 401);
    const me = await auth('/user');
    if (!me.ok || !me.data || !me.data.id) fail('unauthorized', 401);
    const rows = await rest('admins', [['select', 'user_id,name,email,created_at'], ['user_id', `eq.${me.data.id}`], ['limit', '1']]);
    if (!rows || !rows.length) {
      session = null;
      persistSession();
      fail('unauthorized', 401);
    }
    adminCache = { id: rows[0].user_id, name: rows[0].name || '', email: rows[0].email || me.data.email || '' };
    return adminCache;
  }

  /* ---------- helper nilai ---------- */

  const clamp = (value, max) => String(value == null ? '' : value).trim().slice(0, max);
  const num = (value) => {
    const parsed = Math.round(Number(value));
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  };
  const dateOnly = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(String(value || '')) ? String(value) : null);
  const isoDate = (value) => {
    if (typeof value !== 'string' || !value) return stamp();
    const parsed = new Date(value.length === 10 ? `${value}T12:00:00+07:00` : value);
    return Number.isNaN(parsed.getTime()) ? stamp() : parsed.toISOString();
  };

  /* Slug diambil persis dari kolom Slug di dashboard, tidak pernah diturunkan dari judul.
     Input dibersihkan seadanya (huruf kecil, spasi jadi "-"), lalu dianggap salah kalau sisa pendek. */
  function requiredSlug(value) {
    const base = String(value || '').trim().toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
    if (base.length < 3) fail('invalid_input', 400);
    return base;
  }

  async function uniqueSlug(base, excludeId) {
    let candidate = base;
    for (let i = 2; i < 60; i += 1) {
      const rows = await rest('campaigns', [['select', 'id'], ['slug', `eq.${candidate}`], ['limit', '1']]);
      const found = rows && rows[0];
      if (!found || found.id === excludeId) return candidate;
      candidate = `${base}-${i}`;
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  const mediaOk = (value) => {
    const url = String(value || '').trim();
    if (!url) return '';
    if (url.startsWith('/api/media/') || url.startsWith('assets/') || url.startsWith('/')) return url;
    if (url.length <= 400 && /^https:\/\/[^\s"'<>]+$/i.test(url)) return url;
    fail('invalid_input', 400);
    return '';
  };

  const proofUrlOk = (value) => typeof value === 'string'
    && (value.startsWith('/api/media/') || value.startsWith(`${SB}/storage/`));

  /* Tujuan banner: alamat situs (program?slug=…) atau http(s)://. Titik dua tidak
     boleh muncul di alamat relatif, jadi javascript: dan data: ikut tertolak. */
  const linkOk = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return '';
    if (raw.length > 300) fail('invalid_input', 400);
    if (/^https?:\/\/[^\s"'<>`]+$/i.test(raw)) return raw;
    if (raw.startsWith('//')) fail('invalid_input', 400);
    if (/^[a-z0-9][a-z0-9._~/?#=&%+-]*$/i.test(raw)) return raw;
    fail('invalid_input', 400);
    return '';
  };

  function proofsFromInput(value) {
    if (value === undefined || value === null) return '[]';
    if (!Array.isArray(value) || value.length > 6) fail('invalid_input', 400);
    const seen = new Set();
    const proofs = [];
    for (const item of value) {
      if (!item || typeof item !== 'object' || !proofUrlOk(item.url)) fail('invalid_input', 400);
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      proofs.push({
        url: item.url,
        kind: item.kind === 'pdf' ? 'pdf' : 'image',
        label: typeof item.label === 'string' ? item.label.trim().slice(0, 80) : '',
      });
    }
    return JSON.stringify(proofs);
  }

  function proofsFromRow(value) {
    let list = value;
    if (typeof list === 'string') {
      try { list = JSON.parse(list); } catch { list = []; }
    }
    if (!Array.isArray(list)) return [];
    return list
      .filter((item) => item && typeof item === 'object' && item.url)
      .slice(0, 6)
      .map((item) => ({
        url: item.url,
        kind: item.kind === 'pdf' ? 'pdf' : 'image',
        label: typeof item.label === 'string' ? item.label.slice(0, 80) : '',
      }));
  }

  const disbursementView = (item) => ({
    id: item.id,
    amount: Number(item.amount || 0),
    purpose: item.purpose || '',
    narrative: typeof item.narrative === 'string' ? item.narrative : '',
    proofs: proofsFromRow(item.proofs),
    beneficiaries: Number(item.beneficiaries || 0),
    status: item.status || 'distributed',
    distributed_at: item.distributed_at,
  });

  const ANON_DONOR = 'Teman Baik';
  const LEGACY_ANON = /^hamba allah$/i;

  /* Donatur tanpa nama tetap dapat satu identitas. Donasi lama tersimpan dengan
     tulisan "Hamba Allah", jadi nilai itu ikut dibaca sebagai nama bawaan
     supaya dinding donatur tidak menampilkan dua sebutan berbeda. */
  const donorName = (value) => {
    const name = String(value || '').trim();
    return !name || LEGACY_ANON.test(name) ? ANON_DONOR : name;
  };

  /* ---------- baca publik ---------- */

  const LIST_FIELDS = 'id,slug,title,category,location,excerpt,image_url,target_amount,raised_amount,donor_count,deadline,status,urgent,featured_order,created_at,updated_at';
  const CONTENT_FIELDS = 'id,name,role,quote,detail,image_url,sort_order,created_at';
  const ADMIN_QUOTE_FIELDS = 'id,name,role,quote,detail,image_url,sort_order,is_active,created_at,updated_at';
  const BANNER_FIELDS = 'id,badge,title,body,image_url,link,cta_label,sort_order,created_at';
  const ADMIN_BANNER_FIELDS = 'id,badge,title,body,image_url,link,cta_label,sort_order,is_active,created_at,updated_at';

  async function disbursedByCampaign() {
    const items = await rest('disbursements', [['select', 'campaign_id,amount,status'], ['limit', '1000']]) || [];
    const map = new Map();
    for (const item of items) {
      if (item.status !== 'distributed') continue;
      map.set(item.campaign_id, (map.get(item.campaign_id) || 0) + Number(item.amount || 0));
    }
    return map;
  }

  async function publicCampaigns() {
    const [items, disbursed] = await Promise.all([
      rest('campaigns', [['select', LIST_FIELDS], ['status', 'eq.published'], ['order', 'created_at.desc'], ['limit', '60']]),
      disbursedByCampaign(),
    ]);
    const pinned = (item) => {
      const rank = Number(item.featured_order) || 0;
      return rank > 0 ? rank : Number.MAX_SAFE_INTEGER;
    };
    return (items || [])
      .map((item) => ({ ...item, disbursed_amount: disbursed.get(item.id) || 0 }))
      .sort((a, b) => pinned(a) - pinned(b) || String(b.created_at).localeCompare(String(a.created_at)));
  }

  async function findCampaign(slug) {
    const rows = await rest('campaigns', [['select', `${LIST_FIELDS},story,appeal`], ['slug', `eq.${slug}`], ['limit', '1']]);
    if (!rows || !rows.length) fail('not_found', 404);
    if (rows[0].status !== 'published') {
      await currentAdmin().catch(() => fail('not_found', 404));
    }
    return rows[0];
  }

  async function campaignView(item) {
    const disbursed = await disbursedByCampaign();
    return { ...item, disbursed_amount: disbursed.get(item.id) || 0 };
  }

  async function publicDonations(campaignId, limit, offset) {
    const items = await rest('donations', [
      ['select', 'donor_name,amount,donated_at,status'],
      ['campaign_id', `eq.${campaignId}`],
      ['order', 'donated_at.desc'],
      ['limit', '200'],
    ]) || [];
    const verified = items.filter((item) => item.status === 'verified');
    return {
      total: verified.length,
      items: verified.slice(offset, offset + limit).map((item) => ({
        donor_name: donorName(item.donor_name),
        amount: Number(item.amount || 0),
        donated_at: item.donated_at,
      })),
      hasMore: offset + limit < verified.length,
    };
  }

  async function publicRecap() {
    const campaigns = await publicCampaigns();
    const [donations, disbursements] = await Promise.all([
      rest('donations', [['select', 'campaign_id,donor_name,amount,donated_at,status'], ['order', 'donated_at.desc'], ['limit', '500']]) || [],
      rest('disbursements', [['select', 'id,campaign_id,amount,purpose,narrative,proofs,beneficiaries,status,distributed_at'], ['order', 'distributed_at.desc'], ['limit', '300']]) || [],
    ]);
    const byId = new Map(campaigns.map((item) => [item.id, item]));
    const linked = donations.filter((item) => byId.has(item.campaign_id));

    const recent = linked.slice(0, 12).map((item) => ({
      campaign_title: byId.get(item.campaign_id).title,
      campaign_slug: byId.get(item.campaign_id).slug,
      donor_name: donorName(item.donor_name),
      amount: Number(item.amount || 0),
      donated_at: item.donated_at,
    }));

    const disbursementList = disbursements
      .filter((item) => byId.has(item.campaign_id))
      .slice(0, 12)
      .map((item) => ({
        ...disbursementView(item),
        campaign_title: byId.get(item.campaign_id).title,
        campaign_slug: byId.get(item.campaign_id).slug,
      }));

    const donorMap = new Map();
    for (const item of donations) {
      if (!byId.has(item.campaign_id)) continue;
      const name = donorName(item.donor_name);
      if (name === ANON_DONOR) continue;
      const key = name.toLowerCase();
      const entry = donorMap.get(key) || { name, total: 0, count: 0 };
      entry.total += Number(item.amount || 0);
      entry.count += 1;
      donorMap.set(key, entry);
    }

    const raised = campaigns.reduce((sum, item) => sum + Number(item.raised_amount || 0), 0);
    const disbursed = campaigns.reduce((sum, item) => sum + Number(item.disbursed_amount || 0), 0);

    return {
      campaigns,
      totals: {
        raised,
        disbursed,
        balance: Math.max(0, raised - disbursed),
        donors: campaigns.reduce((sum, item) => sum + Number(item.donor_count || 0), 0),
        programs: campaigns.length,
        recordedDonations: linked.length,
      },
      recent,
      disbursements: disbursementList,
      topDonors: Array.from(donorMap.values()).sort((a, b) => b.total - a.total).slice(0, 8),
    };
  }

  async function publicStats() {
    const items = await rest('campaigns', [['select', 'donor_count,raised_amount,location'], ['status', 'eq.published'], ['limit', '500']]) || [];
    const regions = new Set(items.map((item) => String(item.location || '').trim()).filter(Boolean));
    return {
      donors: items.reduce((sum, item) => sum + Number(item.donor_count || 0), 0),
      raised: items.reduce((sum, item) => sum + Number(item.raised_amount || 0), 0),
      programs: items.length,
      regions: regions.size,
    };
  }

  /* ---------- tulis (hanya admin) ---------- */

  function campaignFields(body) {
    const title = clamp(body?.title, 160);
    if (title.length < 3 || !CATEGORY_KEYS.has(body?.category)) fail('invalid_input', 400);
    const status = ['published', 'draft', 'archived'].includes(body?.status) ? body.status : 'draft';
    return {
      title,
      category: body.category,
      location: clamp(body?.location, 120),
      excerpt: clamp(body?.excerpt, 300),
      story: String(body?.story ?? '').trim().slice(0, 8000),
      appeal: String(body?.appeal ?? '').trim().slice(0, 600),
      image_url: mediaOk(body?.image_url),
      target_amount: num(body?.target_amount),
      raised_amount: num(body?.raised_amount),
      donor_count: num(body?.donor_count),
      deadline: dateOnly(body?.deadline),
      status,
      urgent: Boolean(body?.urgent),
    };
  }

  async function listAdminCampaigns() {
    return await rest('campaigns', [['select', LIST_FIELDS], ['order', 'created_at.desc'], ['limit', '500']]) || [];
  }

  async function createCampaign(body) {
    const fields = campaignFields(body);
    const slug = await uniqueSlug(requiredSlug(body?.slug));
    const rows = await rest('campaigns', [['select', 'id,slug,title']], {
      method: 'POST',
      prefer: 'return=representation',
      jsonBody: true,
      body: { ...fields, slug, created_at: stamp(), updated_at: stamp() },
    });
    return rows?.[0] || { slug };
  }

  async function updateCampaign(id, body) {
    const fields = campaignFields(body);
    const rows = await rest('campaigns', [['select', 'id,slug'], ['id', `eq.${id}`], ['limit', '1']]);
    if (!rows || !rows.length) fail('not_found', 404);
    const wanted = requiredSlug(body?.slug);
    const slug = wanted !== rows[0].slug ? await uniqueSlug(wanted, id) : rows[0].slug;
    const updated = await rest('campaigns', [['id', `eq.${id}`], ['select', 'id,slug,title,status']], {
      method: 'PATCH',
      prefer: 'return=representation',
      jsonBody: true,
      body: { ...fields, slug, updated_at: stamp() },
    });
    if (!updated || !updated.length) fail('not_found', 404);
    return updated[0];
  }

  async function setCampaignStatus(id, body) {
    if (!['published', 'draft', 'archived'].includes(body?.status)) fail('invalid_input', 400);
    const updated = await rest('campaigns', [['id', `eq.${id}`], ['select', 'id,slug,status']], {
      method: 'PATCH', prefer: 'return=representation', jsonBody: true,
      body: { status: body.status, updated_at: stamp() },
    });
    if (!updated || !updated.length) fail('not_found', 404);
    return updated[0];
  }

  async function setFeatured(body) {
    if (!Array.isArray(body?.ids)) fail('invalid_input', 400);
    const ids = [];
    for (const value of body.ids) {
      const id = String(value || '');
      if (!UUID.test(id) || ids.includes(id)) continue;
      ids.push(id);
    }
    if (ids.length > 3) fail('too_many_featured', 400);
    const all = await rest('campaigns', [['select', 'id,featured_order'], ['limit', '500']]) || [];
    const known = new Set(all.map((item) => item.id));
    if (ids.some((id) => !known.has(id))) fail('not_found', 404);
    const wanted = new Map(ids.map((id, index) => [id, index + 1]));
    await Promise.all(all
      .filter((item) => (Number(item.featured_order) || 0) !== (wanted.get(item.id) || 0))
      .map((item) => rest('campaigns', [['id', `eq.${item.id}`]], {
        method: 'PATCH', jsonBody: true, body: { featured_order: wanted.get(item.id) || 0 },
      })));
    return { ids, items: await listAdminCampaigns() };
  }

  async function deleteCampaign(id) {
    await rest('donations', [['campaign_id', `eq.${id}`]], { method: 'DELETE' });
    await rest('campaigns', [['id', `eq.${id}`]], { method: 'DELETE' });
    return { ok: true };
  }

  async function createDonation(body) {
    const campaignId = String(body?.campaign_id || '');
    const amount = num(body?.amount);
    if (!UUID.test(campaignId) || amount < 1) fail('invalid_input', 400);
    const campaigns = await rest('campaigns', [['select', 'id,raised_amount,donor_count'], ['id', `eq.${campaignId}`], ['limit', '1']]);
    if (!campaigns || !campaigns.length) fail('not_found', 404);
    const inserted = await rest('donations', [['select', 'id,campaign_id,donor_name,amount,method,note,status,donated_at']], {
      method: 'POST',
      prefer: 'return=representation',
      jsonBody: true,
      body: {
        campaign_id: campaignId,
        donor_name: donorName(clamp(body?.donor_name, 120)),
        amount,
        method: ['gopay', 'transfer', 'tunai', 'lainnya'].includes(body?.method) ? body.method : 'gopay',
        note: clamp(body?.note, 300),
        status: 'verified',
        donated_at: isoDate(body?.donated_at),
        created_at: stamp(),
      },
    });
    const current = campaigns[0];
    await rest('campaigns', [['id', `eq.${campaignId}`]], {
      method: 'PATCH',
      jsonBody: true,
      body: {
        raised_amount: Number(current.raised_amount || 0) + amount,
        donor_count: Number(current.donor_count || 0) + 1,
        updated_at: stamp(),
      },
    });
    return inserted?.[0] || { campaign_id: campaignId, amount };
  }

  /* ---------- pembayaran Midtrans (khusus admin) ---------- */

  const PAYMENT_FIELDS = 'id,order_id,campaign_id,campaign_title,donor_name,note,amount,txn_status,payment_type,gross_amount,fraud_status,paid_at,donation_id,created_at';

  async function listPayments() {
    const items = await rest('payments', [
      ['select', PAYMENT_FIELDS], ['order', 'created_at.desc'], ['limit', '200'],
    ]) || [];
    return { items };
  }

  async function acceptPayment(body) {
    const orderId = clamp(body?.order_id, 120);
    if (!orderId) fail('invalid_input', 400);
    const rows = await rest('payments', [['select', PAYMENT_FIELDS], ['order_id', `eq.${orderId}`], ['limit', '1']]);
    const payment = rows?.[0];
    if (!payment) fail('not_found', 404);
    if (payment.donation_id) return { id: payment.donation_id, already: true };
    if (!payment.paid_at) fail('payment_not_settled', 409);
    if (!UUID.test(String(payment.campaign_id || ''))) fail('payment_campaign_missing', 409);

    const amount = num(payment.amount);
    const donation = await rest('donations', [['select', 'id']], {
      method: 'POST',
      prefer: 'return=representation',
      jsonBody: true,
      body: {
        campaign_id: payment.campaign_id,
        donor_name: donorName(clamp(payment.donor_name, 120)),
        amount,
        method: 'midtrans',
        note: clamp([payment.note, `Midtrans ${payment.payment_type || 'snap'} ${payment.order_id}`].filter(Boolean).join(' • '), 300),
        status: 'verified',
        donated_at: payment.paid_at,
        order_id: payment.order_id,
        created_at: stamp(),
      },
    });
    const created = donation?.[0];
    if (!created) fail('not_found', 500);

    const campaigns = await rest('campaigns', [['select', 'id,raised_amount,donor_count'], ['id', `eq.${payment.campaign_id}`], ['limit', '1']]);
    if (campaigns?.length) {
      const current = campaigns[0];
      await rest('campaigns', [['id', `eq.${payment.campaign_id}`]], {
        method: 'PATCH',
        jsonBody: true,
        body: {
          raised_amount: Number(current.raised_amount || 0) + amount,
          donor_count: Number(current.donor_count || 0) + 1,
          updated_at: stamp(),
        },
      });
    }

    await rest('payments', [['id', `eq.${payment.id}`]], {
      method: 'PATCH',
      jsonBody: true,
      body: { donation_id: created.id, updated_at: stamp() },
    });
    return { id: created.id, accepted: true };
  }

  async function patchPayment(orderId, fields) {
    const target = clamp(orderId, 120);
    if (!target) fail('invalid_input', 400);
    await rest('payments', [['order_id', `eq.${target}`]], {
      method: 'PATCH', jsonBody: true, body: { ...fields, updated_at: stamp() },
    });
    return { ok: true };
  }

  async function deletePayment(orderId) {
    const target = clamp(orderId, 120);
    if (!target) fail('invalid_input', 400);
    const rows = await rest('payments', [['select', 'id,donation_id'], ['order_id', `eq.${target}`], ['limit', '1']]);
    if (rows?.[0]?.donation_id) fail('payment_already_donated', 409);
    await rest('payments', [['order_id', `eq.${target}`]], { method: 'DELETE' });
    return { ok: true };
  }

  /* Satu baris = satu donasi, bukan satu nama. Donatur anonim yang namanya sama
     tetap terbaca sebagai transaksi tersendiri. */
  async function listDonors() {
    const [items, campaigns] = await Promise.all([
      rest('donations', [
        ['select', 'id,donor_name,amount,note,method,donated_at,status,campaign_id'],
        ['order', 'donated_at.desc'],
        ['limit', '1000'],
      ]) || [],
      rest('campaigns', [['select', 'id,title']]) || [],
    ]);
    const titles = new Map(campaigns.map((item) => [item.id, item.title]));
    return items
      .filter((item) => item.status === 'verified')
      .slice(0, 500)
      .map((item) => ({
        ref: String(item.id || '').replace(/-/g, '').slice(0, 5).toUpperCase(),
        name: donorName(item.donor_name),
        amount: Number(item.amount || 0),
        note: String(item.note || '').trim(),
        method: item.method || '',
        donated_at: item.donated_at,
        campaign_title: titles.get(item.campaign_id) || 'Program dihapus',
      }));
  }

  /* ---------- Kontak donatur (nomor WhatsApp untuk tindak lanjut) ----------
     Nomor masuk dari formulir donasi atau dari sheet Akun. Pengunjung biasa
     hanya boleh MENAMBAH baris (policy donor_contacts_add di schema), membaca
     daftar ini hanya bisa dilakukan akun admin — jadi nomor tidak pernah
     muncul di halaman publik maupun di /api/campaigns/…/donations. */

  const CONTACT_FIELDS = 'id,whatsapp,name,email,source,campaign_title,amount,note,followed_at,created_at';

  async function addContact(body) {
    const whatsapp = normalizeWa(body?.whatsapp);
    if (!whatsapp) fail('invalid_phone', 400);
    const email = clamp(body?.email, 160);
    const fromAccount = body?.source === 'akun';
    const title = clamp(body?.campaign_title, 200).trim();
    const amount = Math.max(0, Math.floor(Number(body?.amount) || 0));
    /* Bentuknya harus sama dengan yang diterima kebijakan donor_contacts_add di
       Supabase: nomor 62…, dan untuk sumber 'donasi' programnya wajib ada serta
       sudah terbit. Kalau tidak cocok, database menolaknya dan nomornya hilang
       diam-diam — jadi aturan itu ditiru di sini, bukan dilawan. */
    if (!/^62[0-9]{8,15}$/.test(whatsapp)) fail('invalid_phone', 400);
    if (fromAccount && (amount !== 0 || title)) fail('invalid_input', 400);
    if (!fromAccount && (amount < 1000 || title.length < 3)) fail('invalid_input', 400);
    await rest('donor_contacts', [], {
      method: 'POST',
      jsonBody: true,
      body: {
        whatsapp,
        name: clamp(body?.name, 80),
        email: EMAIL.test(email) ? email : '',
        source: fromAccount ? 'akun' : 'donasi',
        campaign_title: fromAccount ? '' : title,
        note: clamp(body?.note, 300),
        amount: fromAccount ? 0 : amount,
      },
    });
    return { ok: true };
  }

  async function listContacts() {
    const items = await rest('donor_contacts', [
      ['select', CONTACT_FIELDS],
      ['order', 'created_at.desc'],
      ['limit', '500'],
    ]) || [];
    return items.map((item) => ({
      id: item.id,
      whatsapp: String(item.whatsapp || ''),
      name: String(item.name || ''),
      email: String(item.email || ''),
      source: item.source === 'akun' ? 'akun' : 'donasi',
      campaign_title: String(item.campaign_title || ''),
      amount: Number(item.amount || 0),
      note: String(item.note || ''),
      followed_at: item.followed_at || null,
      created_at: item.created_at,
    }));
  }

  async function patchContact(id, fields) {
    if (!UUID.test(String(id || ''))) fail('invalid_input', 400);
    await rest('donor_contacts', [['id', `eq.${id}`]], { method: 'PATCH', jsonBody: true, body: fields });
    return { ok: true };
  }

  async function createDisbursement(body) {
    const campaignId = String(body?.campaign_id || '');
    const amount = num(body?.amount);
    const purpose = clamp(body?.purpose, 240);
    if (!UUID.test(campaignId) || amount < 1 || purpose.length < 3) fail('invalid_input', 400);
    const narrative = String(body?.narrative || '').trim().slice(0, 2000);
    const proofs = proofsFromInput(body?.proofs);
    const beneficiaries = body?.beneficiaries === undefined || body?.beneficiaries === '' ? 0 : num(body.beneficiaries);
    if (beneficiaries > 10000000) fail('invalid_input', 400);
    const status = body?.status === 'planned' ? 'planned' : 'distributed';
    const campaigns = await rest('campaigns', [['select', 'id,raised_amount'], ['id', `eq.${campaignId}`], ['limit', '1']]);
    if (!campaigns || !campaigns.length) fail('not_found', 404);
    if (status === 'distributed') {
      const existing = await rest('disbursements', [['select', 'amount'], ['campaign_id', `eq.${campaignId}`], ['status', 'eq.distributed'], ['limit', '500']]) || [];
      const total = existing.reduce((sum, item) => sum + Number(item.amount || 0), 0);
      if (total + amount > Number(campaigns[0].raised_amount || 0)) fail('over_disbursed', 409);
    }
    const inserted = await rest('disbursements', [['select', 'id,campaign_id,amount,purpose,narrative,proofs,beneficiaries,status,distributed_at']], {
      method: 'POST',
      prefer: 'return=representation',
      jsonBody: true,
      body: {
        campaign_id: campaignId,
        amount,
        purpose,
        narrative,
        proofs,
        beneficiaries,
        status,
        distributed_at: isoDate(body?.distributed_at),
        created_at: stamp(),
      },
    });
    const row = inserted?.[0];
    return row ? { ...disbursementView(row), campaign_id: row.campaign_id, created_at: row.created_at } : row;
  }

  async function dashboard() {
    const [campaigns, donations, disbursements] = await Promise.all([
      rest('campaigns', [['select', 'id,title,slug,status,target_amount,raised_amount,donor_count,image_url,created_at'], ['limit', '500']]) || [],
      rest('donations', [['select', 'donor_name,amount,donated_at,status'], ['order', 'donated_at.desc'], ['limit', '1000']]) || [],
      rest('disbursements', [['select', 'campaign_id,amount,status'], ['limit', '1000']]) || [],
    ]);
    const verified = donations.filter((item) => item.status === 'verified');
    const wib = (iso) => new Date(new Date(iso).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
    const today = wib(stamp());
    const month = today.slice(0, 7);
    const raisedTotal = campaigns.reduce((sum, item) => sum + Number(item.raised_amount || 0), 0);
    const disbursedTotal = disbursements
      .filter((item) => item.status === 'distributed')
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    const totals = {
      raised: raisedTotal,
      disbursed: disbursedTotal,
      balance: Math.max(0, raisedTotal - disbursedTotal),
      active: campaigns.filter((item) => item.status === 'published').length,
      completed: campaigns.filter((item) => item.status === 'published'
        && Number(item.raised_amount) >= Number(item.target_amount) && Number(item.target_amount) > 0).length,
      drafts: campaigns.filter((item) => item.status === 'draft').length,
      programs: campaigns.length,
      donationsToday: verified.filter((item) => wib(item.donated_at) === today).length,
      donorsToday: new Set(verified.filter((item) => wib(item.donated_at) === today)
        .map((item) => String(item.donor_name || '').toLowerCase())).size,
      raisedMonth: verified.filter((item) => wib(item.donated_at).slice(0, 7) === month)
        .reduce((sum, item) => sum + Number(item.amount || 0), 0),
    };

    const series = [];
    for (let i = 6; i >= 0; i -= 1) {
      const key = new Date(Date.now() + (7 - i * 24) * 3600 * 1000).toISOString().slice(0, 10);
      series.push({
        date: key,
        amount: verified.filter((item) => wib(item.donated_at) === key)
          .reduce((sum, item) => sum + Number(item.amount || 0), 0),
      });
    }

    const top = [...campaigns]
      .sort((a, b) => Number(b.raised_amount || 0) - Number(a.raised_amount || 0))
      .slice(0, 5)
      .map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        raised_amount: Number(item.raised_amount || 0),
        target_amount: Number(item.target_amount || 0),
        donor_count: Number(item.donor_count || 0),
      }));

    return { totals, series, top };
  }

  function bytesFromBase64(value) {
    const binary = atob(String(value || '').replace(/^data:[^,]+,/, ''));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  /* Jenis file dibaca dari isinya, bukan dari yang diklaim browser. PDF sudah begitu;
     sekarang JPG, PNG, dan WEBP ikut diperiksa tanda tangan byte pertamanya, supaya
     halaman HTML tidak bisa naik dengan mime image/png lalu disajikan sebagai gambar. */
  function isImageBytes(mime, bytes) {
    const text = (offset, value) => {
      for (let i = 0; i < value.length; i += 1) {
        if (String.fromCharCode(bytes[offset + i]) !== value[i]) return false;
      }
      return true;
    };
    if (mime === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (mime === 'image/png') return bytes[0] === 0x89 && text(1, 'PNG');
    return text(0, 'RIFF') && text(8, 'WEBP');
  }

  async function uploadMedia(body) {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(body?.mime)) fail('invalid_input', 400);
    const bytes = bytesFromBase64(body.data_base64);
    if (!bytes.length) fail('invalid_input', 400);
    if (bytes.length > 3300000) fail('payload_too_large', 413);
    const isPdf = body.mime === 'application/pdf';
    if (isPdf && String.fromCharCode(...bytes.slice(0, 5)) !== '%PDF-') fail('invalid_input', 400);
    if (!isPdf && !isImageBytes(body.mime, bytes)) fail('invalid_input', 400);
    const name = `${nowSec().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${isPdf ? 'pdf' : body.mime.split('/')[1]}`;
    const path = `${isPdf ? 'proofs' : 'images'}/${name}`;
    const response = await fetch(`${SB}/storage/v1/object/media/${path}`, {
      method: 'POST',
      headers: await headers({ 'content-type': body.mime, 'x-upsert': 'false' }),
      body: bytes,
    });
    if (response.status === 413) fail('payload_too_large', 413);
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) fail('unauthorized', 401);
      fail('invalid_input', response.status);
    }
    return { url: `${SB}/storage/v1/object/public/media/${path}` };
  }

  async function updateProfile(body) {
    const name = clamp(body?.name, 80);
    const email = String(body?.email || '').trim().toLowerCase();
    if (name.length < 2 || !EMAIL.test(email)) fail('invalid_input', 400);
    const me = await currentAdmin();
    if (email !== me.email) {
      const result = await auth('/user', { method: 'PUT', body: { email } });
      if (!result.ok) fail('reauth_required', 401);
    }
    await rest('admins', [['user_id', `eq.${me.id}`]], { method: 'PATCH', jsonBody: true, body: { name, email } });
    adminCache = { ...me, name, email };
    return { admin: adminCache };
  }

  async function changePassword(body) {
    const current = String(body?.current || '');
    const next = String(body?.next || '');
    if (!current || next.length < 8 || next.length > 200) fail('invalid_input', 400);
    const me = await currentAdmin();
    /* GoTrue menolak ganti sandi dari sesi lama, jadi sandi dicek lewat login baru. */
    const fresh = await tokenGrant(me.email, current).catch(() => fail('invalid_credentials', 401));
    const response = await fetch(`${SB}/auth/v1/user`, {
      method: 'PUT',
      headers: { apikey: SB_KEY, 'content-type': 'application/json', Authorization: `Bearer ${fresh.access_token}` },
      body: JSON.stringify({ password: next }),
    });
    if (!response.ok) fail('reauth_required', 401);
    await signOut('others');
    return { ok: true };
  }

  async function signOut(scope) {
    try {
      const result = await auth('/logout', { method: 'POST', body: { scope } });
      return result.ok;
    } catch {
      return false;
    }
  }

  async function revokeOthers() {
    /* GoTrue tidak mengembalikan jumlah sesi, jadi revoked null berarti "sudah diperintahkan". */
    const done = await signOut('others');
    return { ok: true, revoked: done ? null : 0 };
  }

  async function setupAccount(body) {
    const name = clamp(body?.name, 80);
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    if (name.length < 2 || !EMAIL.test(email) || password.length < 8) fail('invalid_input', 400);
    const result = await auth('/signup', { method: 'POST', body: { email, password, data: { name } } });
    if (!result.ok) {
      if (result.status === 422) fail('email_taken', 409);
      fail('invalid_input', result.status);
    }
    if (!result.data || !result.data.access_token) fail('confirm_email', 400);
    applyAuth(result.data);
    const userId = result.data.user && result.data.user.id;
    if (!userId) fail('invalid_input', 500);
    try {
      await rpc('bootstrap_admin', { new_user_id: userId, new_name: name, new_email: email });
    } catch (error) {
      if (error.code === 'already_initialized') fail('already_initialized', 400);
      if (error.code === 'unauthorized') fail('unauthorized', 401);
      fail('invalid_input', 400);
    }
    adminCache = null;
    return { admin: { id: userId, name, email }, sessionToken: sessionToken() };
  }

  async function loginAccount(body) {
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    if (!EMAIL.test(email) || !password) fail('invalid_credentials', 401);
    applyAuth(await tokenGrant(email, password));
    try {
      const admin = await currentAdmin(true);
      return { admin, sessionToken: sessionToken() };
    } catch (error) {
      session = null;
      persistSession();
      throw error;
    }
  }

  async function createRecord(table, fields, body) {
    const rows = await rest(table, [['select', 'id']], {
      method: 'POST', prefer: 'return=representation', jsonBody: true,
      body: { ...fields, created_at: stamp(), updated_at: stamp() },
    });
    return rows?.[0] || { ...body };
  }

  async function updateRecord(table, id, fields) {
    const rows = await rest(table, [['id', `eq.${id}`], ['select', 'id']], {
      method: 'PATCH', prefer: 'return=representation', jsonBody: true,
      body: { ...fields, updated_at: stamp() },
    });
    if (!rows || !rows.length) fail('not_found', 404);
    return rows[0];
  }

  function testimonialFields(body) {
    const name = clamp(body?.name, 60);
    const quote = String(body?.quote ?? '').trim().slice(0, 400);
    if (name.length < 2 || quote.length < 10) fail('invalid_input', 400);
    return {
      name,
      role: clamp(body?.role, 60),
      quote,
      detail: String(body?.detail ?? '').trim().slice(0, 400),
      image_url: mediaOk(body?.image_url),
      sort_order: Math.min(999, num(body?.sort_order)),
      is_active: body?.is_active === undefined ? true : Boolean(body.is_active),
    };
  }

  function bannerFields(body) {
    const title = clamp(body?.title, 120);
    if (title.replace(/\*/g, '').length < 4) fail('invalid_input', 400);
    const image = mediaOk(body?.image_url);
    if (!image) fail('invalid_input', 400);
    return {
      badge: clamp(body?.badge, 40),
      title,
      body: clamp(body?.body, 200),
      image_url: image,
      link: linkOk(body?.link),
      cta_label: clamp(body?.cta_label, 30) || 'Lihat program',
      sort_order: Math.min(999, num(body?.sort_order)),
      is_active: body?.is_active === undefined ? true : Boolean(body.is_active),
    };
  }

  function intParam(search, key, fallback) {
    const raw = new URLSearchParams(search).get(key);
    const value = Number.parseInt(raw, 10);
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  }

  /* ---------- router ---------- */

  async function route(path, options) {
    const [routePath, query] = path.split('?');
    const search = query || '';
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body || {};

    if (routePath === '/api/health') return { ok: true, supabase: true };

    if (routePath === '/api/campaigns' && method === 'GET') return { items: await publicCampaigns() };
    if (routePath === '/api/stats' && method === 'GET') return await publicStats();
    if (routePath === '/api/recap' && method === 'GET') return await publicRecap();
    if (routePath === '/api/testimonials' && method === 'GET') {
      return { items: await rest('testimonials', [['select', CONTENT_FIELDS], ['is_active', 'eq.true'], ['order', 'sort_order.asc'], ['limit', '24']]) || [] };
    }
    if (routePath === '/api/banners' && method === 'GET') {
      return { items: await rest('banners', [['select', BANNER_FIELDS], ['is_active', 'eq.true'], ['order', 'sort_order.asc'], ['limit', '8']]) || [] };
    }
    if (routePath === '/api/contacts' && method === 'POST') return await addContact(body);

    const donationList = routePath.match(/^\/api\/campaigns\/([^/]+)\/donations$/);
    if (donationList && method === 'GET') {
      const campaign = await findCampaign(decodeURIComponent(donationList[1]));
      return await publicDonations(campaign.id, intParam(search, 'limit', 12), intParam(search, 'offset', 0));
    }

    const disbursementList = routePath.match(/^\/api\/campaigns\/([^/]+)\/disbursements$/);
    if (disbursementList && method === 'GET') {
      const campaign = await findCampaign(decodeURIComponent(disbursementList[1]));
      const items = await rest('disbursements', [
        ['select', 'id,amount,purpose,narrative,proofs,beneficiaries,status,distributed_at'],
        ['campaign_id', `eq.${campaign.id}`],
        ['order', 'distributed_at.desc'],
        ['limit', '100'],
      ]) || [];
      return { items: items.map(disbursementView) };
    }

    const detail = routePath.match(/^\/api\/campaigns\/([^/]+)$/);
    if (detail && method === 'GET') {
      const campaign = await findCampaign(decodeURIComponent(detail[1]));
      return { campaign: await campaignView(campaign) };
    }

    /* ---- admin ---- */
    if (routePath === '/api/admin/setup-status' && method === 'GET') {
      const exists = await rpc('admin_exists');
      return { needsSetup: !(typeof exists === 'boolean' ? exists : Boolean(exists)) };
    }
    if (routePath === '/api/admin/setup' && method === 'POST') return await setupAccount(body);
    if (routePath === '/api/admin/login' && method === 'POST') return await loginAccount(body);

    if (!routePath.startsWith('/api/admin/')) fail('not_found', 404);
    const admin = await currentAdmin();

    /* Pembayaran Midtrans: hanya akun admin yang boleh membaca dan menyetujui.
       Tabellya diberi RLS is_admin(), jadi queries di bawah gagal untuk anon.
       Nominal yang lunas baru masuk donasi (dan angka publik) saat admin
       menekan Setujui di dashboard. */
    if (routePath === '/api/admin/payments' && method === 'GET') return await listPayments();
    if (routePath === '/api/admin/payments' && method === 'POST') {
      const action = String(body?.action || '').toLowerCase();
      if (action === 'accept') return await acceptPayment(body);
      if (action === 'reject') return await patchPayment(body?.order_id, { txn_status: 'rejected_by_admin' });
      if (action === 'delete') return await deletePayment(body?.order_id);
      fail('invalid_input', 400);
    }

    if (routePath === '/api/admin/me' && method === 'GET') return { admin };
    if (routePath === '/api/admin/logout' && method === 'POST') {
      await signOut('current');
      session = null;
      persistSession();
      return { ok: true };
    }
    if (routePath === '/api/admin/dashboard' && method === 'GET') return await dashboard();
    if (routePath === '/api/admin/campaigns' && method === 'GET') return { items: await listAdminCampaigns() };
    if (routePath === '/api/admin/campaigns' && method === 'POST') return await createCampaign(body);
    if (routePath === '/api/admin/campaigns/featured' && method === 'POST') return await setFeatured(body);
    if (routePath === '/api/admin/donations' && method === 'GET') {
      return { items: await rest('donations', [['select', 'id,campaign_id,donor_name,amount,method,note,status,donated_at,created_at'], ['order', 'donated_at.desc'], ['limit', '300']]) || [] };
    }
    if (routePath === '/api/admin/donations' && method === 'POST') return await createDonation(body);
    if (routePath === '/api/admin/donors' && method === 'GET') return { items: await listDonors() };
    if (routePath === '/api/admin/disbursements' && method === 'GET') {
      const items = await rest('disbursements', [
        ['select', 'id,campaign_id,amount,purpose,narrative,proofs,beneficiaries,status,distributed_at,created_at'],
        ['order', 'distributed_at.desc'],
        ['limit', '500'],
      ]) || [];
      return { items: items.map((item) => ({ ...disbursementView(item), campaign_id: item.campaign_id, created_at: item.created_at })) };
    }
    if (routePath === '/api/admin/disbursements' && method === 'POST') return await createDisbursement(body);
    if (routePath === '/api/admin/media' && method === 'POST') return await uploadMedia(body);
    if (routePath === '/api/admin/profile' && method === 'PUT') return await updateProfile(body);
    if (routePath === '/api/admin/password' && method === 'POST') return await changePassword(body);
    if (routePath === '/api/admin/sessions/revoke-others' && method === 'POST') return await revokeOthers();

    if (routePath === '/api/admin/testimonials' && method === 'GET') {
      return { items: await rest('testimonials', [['select', ADMIN_QUOTE_FIELDS], ['order', 'sort_order.asc'], ['limit', '60']]) || [] };
    }
    if (routePath === '/api/admin/testimonials' && method === 'POST') {
      return await createRecord('testimonials', testimonialFields(body), body);
    }

    if (routePath === '/api/admin/banners' && method === 'GET') {
      return { items: await rest('banners', [['select', ADMIN_BANNER_FIELDS], ['order', 'sort_order.asc'], ['limit', '30']]) || [] };
    }
    if (routePath === '/api/admin/banners' && method === 'POST') {
      return await createRecord('banners', bannerFields(body), body);
    }

    /* Kontak donatur: nomor WhatsApp yang masuk lewat formulir donasi atau
       sheet Akun. Hanya admin yang boleh membaca dan menandai tindak lanjut. */
    if (routePath === '/api/admin/contacts' && method === 'GET') return { items: await listContacts() };
    if (routePath === '/api/admin/contacts' && method === 'POST') {
      const action = String(body?.action || '').toLowerCase();
      if (action === 'follow') return await patchContact(body?.id, { followed_at: stamp() });
      if (action === 'unfollow') return await patchContact(body?.id, { followed_at: null });
      if (action === 'delete') {
        if (!UUID.test(String(body?.id || ''))) fail('invalid_input', 400);
        await rest('donor_contacts', [['id', `eq.${body.id}`]], { method: 'DELETE' });
        return { ok: true };
      }
      fail('invalid_input', 400);
    }

    const adminBanner = routePath.match(/^\/api\/admin\/banners\/([^/]+)$/);
    if (adminBanner) {
      if (method === 'PUT') return await updateRecord('banners', adminBanner[1], bannerFields(body));
      if (method === 'DELETE') {
        await rest('banners', [['id', `eq.${adminBanner[1]}`]], { method: 'DELETE' });
        return { ok: true };
      }
    }

    const statusRoute = routePath.match(/^\/api\/admin\/campaigns\/([^/]+)\/status$/);
    if (statusRoute && method === 'POST') return await setCampaignStatus(statusRoute[1], body);

    const adminCampaign = routePath.match(/^\/api\/admin\/campaigns\/([^/]+)$/);
    if (adminCampaign) {
      if (method === 'GET') {
        const rows = await rest('campaigns', [['select', `${LIST_FIELDS},story,appeal`], ['id', `eq.${adminCampaign[1]}`], ['limit', '1']]);
        if (!rows || !rows.length) fail('not_found', 404);
        return { campaign: rows[0] };
      }
      if (method === 'PUT') return await updateCampaign(adminCampaign[1], body);
      if (method === 'DELETE') return await deleteCampaign(adminCampaign[1]);
    }

    const adminDisbursement = routePath.match(/^\/api\/admin\/disbursements\/([^/]+)$/);
    if (adminDisbursement && method === 'DELETE') {
      await rest('disbursements', [['id', `eq.${adminDisbursement[1]}`]], { method: 'DELETE' });
      return { ok: true };
    }

    const adminQuote = routePath.match(/^\/api\/admin\/testimonials\/([^/]+)$/);
    if (adminQuote) {
      if (method === 'PUT') return await updateRecord('testimonials', adminQuote[1], testimonialFields(body));
      if (method === 'DELETE') {
        await rest('testimonials', [['id', `eq.${adminQuote[1]}`]], { method: 'DELETE' });
        return { ok: true };
      }
    }

    fail('not_found', 404);
    return null;
  }

  async function request(path, options = {}) {
    if (!READY) {
      const error = new Error('backend_unavailable');
      error.code = 'backend_unavailable';
      error.status = 503;
      throw error;
    }
    return route(path, options);
  }

  /* ---------- format ---------- */

  const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));

  const money = new Intl.NumberFormat('id-ID');

  function formatRupiah(value) {
    return 'Rp ' + money.format(Math.max(0, Math.round(Number(value) || 0)));
  }

  function formatCompact(value) {
    const number = Math.max(0, Number(value) || 0);
    if (number >= 1e9) return 'Rp ' + (number / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M';
    if (number >= 1e6) return 'Rp ' + (number / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
    if (number >= 1e3) return 'Rp ' + (number / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' rb';
    return 'Rp ' + money.format(number);
  }

  const CATEGORY_LABELS = {
    pendidikan: 'Pendidikan',
    kesehatan: 'Kesehatan',
    lingkungan: 'Lingkungan',
    air: 'Air Bersih',
    sembako: 'Sembako',
    kemanusiaan: 'Kemanusiaan',
  };
  const CATEGORY_KEYS = new Set(Object.keys(CATEGORY_LABELS));

  const categoryLabel = (value) => CATEGORY_LABELS[value] || 'Kemanusiaan';

  function daysLeft(deadline) {
    if (!deadline) return '';
    const end = new Date(`${deadline}T23:59:59+07:00`).getTime();
    if (Number.isNaN(end)) return '';
    const diff = Math.ceil((end - Date.now()) / (24 * 3600 * 1000));
    if (diff <= 0) return 'Program selesai';
    return `${diff} hari lagi`;
  }

  /* Persentase boleh lebih dari 100 saat donasi melewati target. Batang progress
       dipotong pembungkusnya (overflow:hidden), angkanya tetap tampil apa adanya. */
  function progressOf(item) {
    const target = Number(item.target_amount) || 0;
    const raised = Number(item.raised_amount) || 0;
    if (!target) return 0;
    return Math.round((raised / target) * 100);
  }

  function formatDate(iso) {
    if (!iso) return '-';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  const FALLBACK_IMAGE = 'assets/img/program-kemanusiaan.jpg';

  function imageUrl(value) {
    if (!value) return FALLBACK_IMAGE;
    if (value.startsWith('/api/')) return BASE + value;
    return value;
  }

  /* Nomor WhatsApp Indonesia disimpan sebagai 62… supaya tombol follow-up di
     dashboard bisa langsung membuka wa.me. 08xx, +62, 62xx, spasi, dan strip
     dianggap sama; nomor rumah dan angka di luar panjang ponsel ditolak. */
  function normalizeWa(value) {
    const digits = String(value || '').replace(/\D/g, '').replace(/^0+/, '');
    const local = digits.startsWith('62') ? digits.slice(2) : digits;
    return /^[89]\d{7,14}$/.test(local) ? `62${local}` : '';
  }

  function formatWa(value) {
    const digits = normalizeWa(value) || String(value || '').replace(/\D/g, '');
    if (!digits) return '';
    if (!digits.startsWith('62') || digits.length < 10) return `+${digits}`;
    const local = digits.slice(2);
    return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
  }

  window.DK = {
    BASE, request, escapeHtml, formatRupiah, formatCompact, formatDate, imageUrl,
    categoryLabel, daysLeft, progressOf, CATEGORY_LABELS, setSessionToken,
    normalizeWa, formatWa,
    supabaseReady: READY,
  };
})();
