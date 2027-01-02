// DariKitaUntukSesama — application routes (function backend).
// Business authorization and validation live here; the browser only calls
// same-origin /functions/v1/app/api/* endpoints.

export function application({ db, BackendError }) {
  const CATEGORIES = new Set(['pendidikan', 'kesehatan', 'lingkungan', 'air', 'sembako', 'kemanusiaan']);
  const STATUSES = new Set(['draft', 'published', 'archived']);
  const FEATURED_MAX = 3;
  const COOKIE = 'dks_admin';
  const SESSION_DAYS = 3;
  const MAX_JSON = 32 * 1024;
  const MAX_MEDIA_B64 = 4500000;

  const fail = (code, status) => { throw new BackendError(code, status); };
  const rows = (result) => {
    if (result.error) fail(result.error.code || 'database_error', result.error.status || 503);
    return result.data;
  };

  /* ---------------- helpers ---------------- */

  function readCookie(request, name) {
    const header = request.headers.get('cookie') || '';
    for (const part of header.split(';')) {
      const [key, ...rest] = part.trim().split('=');
      if (key === name) return decodeURIComponent(rest.join('='));
    }
    return '';
  }

  // The Sites edge proxy drops Cookie on /functions routes, so the dashboard
  // authenticates with an explicit session header. Cookie remains supported.
  function readToken(request) {
    const header = request.headers.get('x-dks-session') || '';
    if (header.length >= 20 && header.length <= 200) return header;
    return readCookie(request, COOKIE);
  }

  function isSecure(request) {
    try { return new URL(request.url).protocol === 'https:'; } catch { return true; }
  }

  function sessionCookie(token, request, maxAge = SESSION_DAYS * 24 * 3600) {
    const parts = [`${COOKIE}=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
    if (isSecure(request)) parts.push('Secure');
    return parts.join('; ');
  }

  function json(data, init = {}) {
    const headers = new Headers(init.headers || {});
    headers.set('content-type', 'application/json; charset=utf-8');
    headers.set('cache-control', 'no-store');
    return new Response(JSON.stringify(data), { status: init.status || 200, headers });
  }

  async function input(request, maxBytes = MAX_JSON) {
    if (!request.headers.get('content-type')?.startsWith('application/json')) fail('invalid_input', 400);
    const reader = request.body?.getReader();
    if (!reader) fail('invalid_input', 400);
    let size = 0;
    const chunks = [];
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > maxBytes) { await reader.cancel(); fail('payload_too_large', 413); }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    try {
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } catch {
      fail('invalid_input', 400);
    }
  }

  const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
  const fromB64 = (text) => {
    const raw = atob(text);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
    return out;
  };
  const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

  /* Tanda tangan byte pertama, salinan dari js/api.js: jenis file dinilai dari
     isinya, bukan dari mime yang dikirim pengunggah. */
  const isImageBytes = (mime, bytes) => {
    const text = (offset, value) => {
      for (let i = 0; i < value.length; i += 1) {
        if (String.fromCharCode(bytes[offset + i]) !== value[i]) return false;
      }
      return true;
    };
    if (mime === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (mime === 'image/png') return bytes[0] === 0x89 && text(1, 'PNG');
    return text(0, 'RIFF') && text(8, 'WEBP');
  };

  async function sha256Hex(text) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return hex(new Uint8Array(digest));
  }

  async function hashPassword(password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' },
      key,
      256,
    );
    return `pbkdf2$150000$${b64(salt)}$${b64(new Uint8Array(bits))}`;
  }

  async function verifyPassword(password, stored) {
    try {
      const [scheme, iterations, saltText, hashText] = String(stored).split('$');
      if (scheme !== 'pbkdf2') return false;
      const salt = fromB64(saltText);
      const expected = fromB64(hashText);
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
      const bits = new Uint8Array(await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt, iterations: Number(iterations), hash: 'SHA-256' },
        key,
        expected.length * 8,
      ));
      if (bits.length !== expected.length) return false;
      let diff = 0;
      for (let i = 0; i < bits.length; i += 1) diff |= bits[i] ^ expected[i];
      return diff === 0;
    } catch {
      return false;
    }
  }

  const emailOk = (value) => typeof value === 'string' && value.length <= 160
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

  const text = (value, min, max) => {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (trimmed.length < min || value.length > max) return null;
    return trimmed;
  };

  const point = (value, fallback = 0) => {
    if (value === undefined || value === null || value === '') return fallback;
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < 0 || number > 1e15) fail('invalid_input', 400);
    return number;
  };

  const slugify = (value) => String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'program';

  const dateOnly = (value, required = false) => {
    if (value === null || value === '' || value === undefined) {
      if (required) fail('invalid_input', 400);
      return null;
    }
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('invalid_input', 400);
    const parsed = new Date(`${value}T12:00:00+07:00`);
    if (Number.isNaN(parsed.getTime())) fail('invalid_input', 400);
    return value;
  };

  const imageOk = (value) => {
    if (typeof value !== 'string' || value.length > 500) return '';
    if (value === '') return '';
    if (/^https:\/\/[^\s"'<>]+$/i.test(value)) return value;
    if (/^\/?assets\/[a-zA-Z0-9._/-]+$/.test(value)) return value.startsWith('/') ? value : `/${value}`;
    if (/^\/api\/media\/[0-9a-f-]{36}$/.test(value)) return value;
    fail('invalid_input', 400);
  };

  function campaignFields(body) {
    const title = text(body?.title, 3, 160);
    if (!title) fail('invalid_input', 400);
    if (!CATEGORIES.has(body?.category)) fail('invalid_input', 400);
    const status = body?.status === undefined ? 'draft' : body.status;
    if (!STATUSES.has(status)) fail('invalid_input', 400);
    return {
      title,
      category: body.category,
      location: text(body?.location ?? '', 0, 120) ?? '',
      excerpt: text(body?.excerpt ?? '', 0, 300) ?? '',
      story: text(body?.story ?? '', 0, 8000) ?? '',
      appeal: text(body?.appeal ?? '', 0, 600) ?? '',
      image_url: imageOk(body?.image_url ?? ''),
      target_amount: point(body?.target_amount),
      raised_amount: point(body?.raised_amount),
      donor_count: point(body?.donor_count),
      deadline: dateOnly(body?.deadline ?? null),
      status,
    };
  }

  async function uniqueSlug(base, excludeId = '') {
    let candidate = base;
    for (let i = 2; i < 60; i += 1) {
      const found = rows(await db.from('campaigns').select('id').eq('slug', candidate).limit(1));
      if (!found?.length || found[0].id === excludeId) return candidate;
      candidate = `${base}-${i}`;
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  async function createSession(admin, request) {
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    const tokenHash = await sha256Hex(token);
    const expires = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000).toISOString();
    rows(await db.from('admin_sessions').insert({ admin_id: admin.id, token_hash: tokenHash, expires_at: expires }));
    rows(await db.from('admin_users').update({ last_login_at: new Date().toISOString() }).eq('id', admin.id));
    return token;
  }

  async function currentAdmin(request) {
    const token = readToken(request);
    if (!token || token.length < 20) return null;
    const tokenHash = await sha256Hex(token);
    const found = rows(await db.from('admin_sessions').select('id,admin_id,expires_at').eq('token_hash', tokenHash).limit(1));
    if (!found?.length) return null;
    const session = found[0];
    if (new Date(session.expires_at).getTime() <= Date.now()) {
      await db.from('admin_sessions').delete().eq('id', session.id);
      return null;
    }
    const admins = rows(await db.from('admin_users').select('id,email,name').eq('id', session.admin_id).limit(1));
    if (!admins?.length) return null;
    return { sessionId: session.id, tokenHash, admin: admins[0] };
  }

  async function requireAdmin(request) {
    const session = await currentAdmin(request);
    if (!session) fail('unauthorized', 401);
    return session;
  }

  /* ---------------- public handlers ---------------- */

  const LIST_FIELDS = 'id,slug,title,category,location,excerpt,image_url,target_amount,raised_amount,donor_count,deadline,status,created_at,featured_order';

  async function disbursedByCampaign() {
    const items = rows(await db.from('disbursements')
      .select('campaign_id,amount,status')
      .limit(1000)) || [];
    const map = new Map();
    for (const item of items) {
      if (item.status !== 'distributed') continue;
      map.set(item.campaign_id, (map.get(item.campaign_id) || 0) + Number(item.amount || 0));
    }
    return map;
  }

  async function publicCampaigns() {
    const [items, disbursed] = await Promise.all([
      db.from('campaigns')
        .select(LIST_FIELDS)
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(60),
      disbursedByCampaign(),
    ]);
    const pinned = (item) => {
      const rank = Number(item.featured_order) || 0;
      return rank > 0 ? rank : Number.MAX_SAFE_INTEGER;
    };
    return (rows(items) || [])
      .map((item) => ({
        ...item,
        disbursed_amount: disbursed.get(item.id) || 0,
      }))
      .sort((a, b) => pinned(a) - pinned(b) || String(b.created_at).localeCompare(String(a.created_at)));
  }

  async function publicCampaign(slug) {
    const found = rows(await db.from('campaigns')
      .select(`${LIST_FIELDS},story,appeal`)
      .eq('slug', slug)
      .eq('status', 'published')
      .limit(1));
    if (!found?.length) fail('not_found', 404);
    const disbursed = await disbursedByCampaign();
    return { ...found[0], disbursed_amount: disbursed.get(found[0].id) || 0 };
  }

  const ANON_DONOR = 'Teman Baik';
  const LEGACY_ANON = /^hamba allah$/i;

  /* Donasi lama tersimpan dengan tulisan "Hamba Allah"; nilai itu ikut dibaca
     sebagai nama bawaan supaya sebutan donatur anonim seragam. */
  const publicDonorName = (value) => {
    const name = String(value || '').trim();
    return !name || LEGACY_ANON.test(name) ? ANON_DONOR : name;
  };

  async function publicDonations(slug, limit = 12, offset = 0) {
    const campaign = await publicCampaign(slug);
    const items = rows(await db.from('donations')
      .select('donor_name,amount,donated_at,status')
      .eq('campaign_id', campaign.id)
      .eq('status', 'verified')
      .order('donated_at', { ascending: false })
      .limit(200)) || [];
    return {
      total: items.length,
      items: items.slice(offset, offset + limit).map((item) => ({
        donor_name: publicDonorName(item.donor_name),
        amount: Number(item.amount || 0),
        donated_at: item.donated_at,
      })),
    };
  }

  const proofUrlOk = (value) => typeof value === 'string' && /^\/api\/media\/[0-9a-f-]{36}$/.test(value);

  function proofsFromInput(value) {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value) || value.length > 6) fail('invalid_input', 400);
    const seen = new Set();
    const proofs = [];
    for (const item of value) {
      if (!item || typeof item !== 'object' || !proofUrlOk(item.url)) fail('invalid_input', 400);
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      const label = typeof item.label === 'string' ? item.label.trim().slice(0, 80) : '';
      proofs.push({ url: item.url, kind: item.kind === 'pdf' ? 'pdf' : 'image', label });
    }
    return proofs;
  }

  function proofsFromRow(value) {
    let list = value;
    if (typeof list === 'string') {
      try { list = JSON.parse(list); } catch { list = []; }
    }
    if (!Array.isArray(list)) return [];
    return list
      .filter((item) => item && typeof item === 'object' && proofUrlOk(item.url))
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

  async function publicDisbursements(slug) {
    const campaign = await publicCampaign(slug);
    const items = rows(await db.from('disbursements')
      .select('id,amount,purpose,narrative,proofs,beneficiaries,status,distributed_at')
      .eq('campaign_id', campaign.id)
      .order('distributed_at', { ascending: false })
      .limit(100)) || [];
    return { items: items.map(disbursementView) };
  }

  async function publicRecap() {
    const campaigns = await publicCampaigns();
    const [donations, disbursements] = await Promise.all([
      db.from('donations')
        .select('campaign_id,donor_name,amount,donated_at,status')
        .eq('status', 'verified')
        .order('donated_at', { ascending: false })
        .limit(500),
      db.from('disbursements')
        .select('id,campaign_id,amount,purpose,narrative,proofs,beneficiaries,status,distributed_at')
        .order('distributed_at', { ascending: false })
        .limit(300),
    ]);
    const donationRows = rows(donations) || [];
    const disbursementRows = rows(disbursements) || [];
    const byId = new Map(campaigns.map((item) => [item.id, item]));

    const recent = donationRows
      .filter((item) => byId.has(item.campaign_id))
      .slice(0, 12)
      .map((item) => ({
        campaign_title: byId.get(item.campaign_id).title,
        campaign_slug: byId.get(item.campaign_id).slug,
        donor_name: publicDonorName(item.donor_name),
        amount: Number(item.amount || 0),
        donated_at: item.donated_at,
      }));

    const disbursedList = disbursementRows
      .filter((item) => byId.has(item.campaign_id))
      .slice(0, 12)
      .map((item) => ({
        ...disbursementView(item),
        campaign_title: byId.get(item.campaign_id).title,
        campaign_slug: byId.get(item.campaign_id).slug,
      }));

    const donorMap = new Map();
    for (const item of donationRows) {
      if (!byId.has(item.campaign_id)) continue;
      const name = publicDonorName(item.donor_name);
      if (name === ANON_DONOR) continue;
      const key = name.toLowerCase();
      const entry = donorMap.get(key) || { name, total: 0, count: 0 };
      entry.total += Number(item.amount || 0);
      entry.count += 1;
      donorMap.set(key, entry);
    }
    const topDonors = Array.from(donorMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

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
        recordedDonations: donationRows.filter((item) => byId.has(item.campaign_id)).length,
      },
      recent,
      disbursements: disbursedList,
      topDonors,
    };
  }

  async function publicStats() {
    const items = rows(await db.from('campaigns')
      .select('donor_count,raised_amount,location')
      .eq('status', 'published')
      .limit(500)) || [];
    const regions = new Set(items.map((item) => String(item.location || '').trim()).filter(Boolean));
    return {
      donors: items.reduce((sum, item) => sum + Number(item.donor_count || 0), 0),
      raised: items.reduce((sum, item) => sum + Number(item.raised_amount || 0), 0),
      programs: items.length,
      regions: regions.size,
    };
  }

  async function publicMedia(id) {
    const found = rows(await db.from('media').select('mime,data_b64').eq('id', id).limit(1));
    if (!found?.length) fail('not_found', 404);
    const file = found[0];
    let bytes;
    try { bytes = fromB64(file.data_b64); } catch { fail('not_found', 404); }
    const headers = {
      'content-type': file.mime,
      'content-length': String(bytes.length),
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    };
    if (file.mime === 'application/pdf') headers['content-disposition'] = 'inline; filename="dokumen.pdf"';
    return new Response(bytes, { status: 200, headers });
  }

  const CONTENT_FIELDS = 'id,name,role,quote,image_url,sort_order,created_at';
  const PARTNER_FIELDS = 'id,name,image_url,website,note,sort_order,created_at';

  async function publicTestimonials() {
    const items = rows(await db.from('testimonials')
      .select(CONTENT_FIELDS)
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .limit(24));
    return items || [];
  }

  async function publicPartners() {
    const items = rows(await db.from('partners')
      .select(PARTNER_FIELDS)
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .limit(40));
    return items || [];
  }

  /* ---------------- admin handlers ---------------- */

  async function setupStatus() {
    const found = rows(await db.from('admin_users').select('id').limit(1));
    return { needsSetup: !found?.length };
  }

  async function setup(request) {
    const body = await input(request, 8192);
    const existing = rows(await db.from('admin_users').select('id').limit(1));
    if (existing?.length) fail('already_initialized', 409);
    const name = text(body?.name, 2, 80) || 'Admin';
    if (!emailOk(body?.email)) fail('invalid_input', 400);
    const email = String(body.email).trim().toLowerCase();
    if (typeof body?.password !== 'string' || body.password.length < 8 || body.password.length > 200) fail('invalid_input', 400);
    const passwordHash = await hashPassword(body.password);
    let created;
    try {
      created = rows(await db.from('admin_users').insert({
        email, name, password_hash: passwordHash,
      }).select('id,email,name'));
    } catch (error) {
      if (error?.code === '23505') fail('already_initialized', 409);
      throw error;
    }
    const admin = created[0];
    const token = await createSession(admin, request);
    return json({ admin: { id: admin.id, name: admin.name, email: admin.email }, sessionToken: token }, {
      status: 201,
      headers: { 'set-cookie': sessionCookie(token, request) },
    });
  }

  const LOGIN_WINDOW_MS = 15 * 60 * 1000;
  const LOGIN_MAX_EMAIL = 8;
  const LOGIN_MAX_IP = 20;
  const clientIp = (request) => (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';

  async function recentAttempts(key) {
    const list = rows(await db.from('login_attempts')
      .select('id,attempted_at')
      .eq('attempt_key', key)
      .order('attempted_at', { ascending: false })
      .limit(200)) || [];
    const since = Date.now() - LOGIN_WINDOW_MS;
    return list.filter((item) => new Date(item.attempted_at).getTime() > since).length;
  }

  async function noteFailure(request, email) {
    const ip = clientIp(request);
    const now = new Date().toISOString();
    for (const key of [`e:${ip}|${email}`, `i:${ip}`]) {
      rows(await db.from('login_attempts').insert({ id: crypto.randomUUID(), attempt_key: key, attempted_at: now }));
    }
    const stale = rows(await db.from('login_attempts').select('id,attempted_at').eq('attempt_key', `i:${ip}`).limit(200)) || [];
    const cutoff = Date.now() - 24 * 3600 * 1000;
    for (const item of stale) {
      if (new Date(item.attempted_at).getTime() < cutoff) await db.from('login_attempts').delete().eq('id', item.id);
    }
  }

  async function clearEmailAttempts(request, email) {
    await db.from('login_attempts').delete().eq('attempt_key', `e:${clientIp(request)}|${email}`);
  }

  async function login(request) {
    const body = await input(request, 8192);
    if (!emailOk(body?.email) || typeof body?.password !== 'string') fail('invalid_credentials', 401);
    const email = String(body.email).trim().toLowerCase();
    const ip = clientIp(request);
    if (await recentAttempts(`e:${ip}|${email}`) >= LOGIN_MAX_EMAIL || await recentAttempts(`i:${ip}`) >= LOGIN_MAX_IP) {
      fail('too_many_attempts', 429);
    }
    const found = rows(await db.from('admin_users').select('id,email,name,password_hash').eq('email', email).limit(1));
    const admin = found?.[0];
    const valid = admin ? await verifyPassword(body.password, admin.password_hash) : false;
    if (!valid) {
      await noteFailure(request, email);
      await new Promise((resolve) => setTimeout(resolve, 350));
      fail('invalid_credentials', 401);
    }
    await clearEmailAttempts(request, email);
    const token = await createSession(admin, request);
    return json({ admin: { id: admin.id, name: admin.name, email: admin.email }, sessionToken: token }, {
      headers: { 'set-cookie': sessionCookie(token, request) },
    });
  }

  async function logout(request) {
    const token = readToken(request);
    if (token) {
      const tokenHash = await sha256Hex(token);
      await db.from('admin_sessions').delete().eq('token_hash', tokenHash);
    }
    return json({ ok: true }, {
      headers: { 'set-cookie': sessionCookie('', request, 0) },
    });
  }

  async function listAdminCampaigns() {
    const items = rows(await db.from('campaigns')
      .select('id,slug,title,category,location,excerpt,image_url,target_amount,raised_amount,donor_count,deadline,status,created_at,updated_at,featured_order')
      .order('created_at', { ascending: false })
      .limit(500));
    return items || [];
  }

  async function getAdminCampaign(id) {
    const found = rows(await db.from('campaigns')
      .select(`${LIST_FIELDS},story,appeal,updated_at`)
      .eq('id', id)
      .limit(1));
    if (!found?.length) fail('not_found', 404);
    return found[0];
  }

  async function createCampaign(request) {
    const body = await input(request);
    const fields = campaignFields(body);
    const slug = await uniqueSlug(slugify(body?.slug || fields.title));
    const inserted = rows(await db.from('campaigns').insert({
      ...fields, slug, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    }).select('id,slug,title'));
    return json(inserted[0], { status: 201 });
  }

  async function updateCampaign(request, id) {
    const body = await input(request);
    const fields = campaignFields(body);
    const found = rows(await db.from('campaigns').select('id,slug').eq('id', id).limit(1));
    if (!found?.length) fail('not_found', 404);
    const slug = (body?.slug && slugify(body.slug) !== found[0].slug)
      ? await uniqueSlug(slugify(body.slug), id)
      : found[0].slug;
    const updated = rows(await db.from('campaigns')
      .update({ ...fields, slug, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id,slug,title,status'));
    if (!updated?.length) fail('not_found', 404);
    return updated[0];
  }

  async function setCampaignStatus(request, id) {
    const body = await input(request, 4096);
    if (!STATUSES.has(body?.status)) fail('invalid_input', 400);
    const updated = rows(await db.from('campaigns')
      .update({ status: body.status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id,slug,status'));
    if (!updated?.length) fail('not_found', 404);
    return updated[0];
  }

  async function setFeaturedCampaigns(request) {
    const body = await input(request, 8192);
    if (!Array.isArray(body?.ids)) fail('invalid_input', 400);
    const ids = [];
    for (const value of body.ids) {
      const id = String(value || '');
      if (!/^[0-9a-f-]{36}$/.test(id) || ids.includes(id)) continue;
      ids.push(id);
    }
    if (ids.length > FEATURED_MAX) fail('too_many_featured', 400);
    const all = rows(await db.from('campaigns').select('id,featured_order').limit(500)) || [];
    const known = new Set(all.map((item) => item.id));
    if (ids.some((id) => !known.has(id))) fail('not_found', 404);
    const wanted = new Map(ids.map((id, index) => [id, index + 1]));
    const writes = [];
    for (const item of all) {
      const next = wanted.get(item.id) || 0;
      if ((Number(item.featured_order) || 0) === next) continue;
      writes.push(db.from('campaigns').update({ featured_order: next }).eq('id', item.id));
    }
    await Promise.all(writes);
    return { ids, items: await listAdminCampaigns() };
  }

  async function deleteCampaign(id) {
    const found = rows(await db.from('campaigns').select('id').eq('id', id).limit(1));
    if (!found?.length) fail('not_found', 404);
    await db.from('donations').delete().eq('campaign_id', id);
    await db.from('campaigns').delete().eq('id', id);
    return { ok: true };
  }

  async function listDonations() {
    const items = rows(await db.from('donations')
      .select('id,campaign_id,donor_name,amount,method,note,status,donated_at,created_at')
      .order('donated_at', { ascending: false })
      .limit(300));
    return items || [];
  }

  async function createDonation(request) {
    const body = await input(request, 8192);
    if (typeof body?.campaign_id !== 'string' || !/^[0-9a-f-]{36}$/.test(body.campaign_id)) fail('invalid_input', 400);
    const amount = point(body?.amount);
    if (!amount || amount < 1) fail('invalid_input', 400);
    const campaign = rows(await db.from('campaigns')
      .select('id,raised_amount,donor_count')
      .eq('id', body.campaign_id)
      .limit(1));
    if (!campaign?.length) fail('not_found', 404);
    const donor = publicDonorName(text(body?.donor_name ?? '', 0, 120));
    const note = text(body?.note ?? '', 0, 300) || '';
    const method = ['gopay', 'transfer', 'tunai', 'lainnya'].includes(body?.method) ? body.method : 'gopay';
    let donatedAt = new Date().toISOString();
    if (typeof body?.donated_at === 'string' && body.donated_at) {
      const parsed = new Date(body.donated_at.length === 10 ? `${body.donated_at}T12:00:00+07:00` : body.donated_at);
      if (!Number.isNaN(parsed.getTime())) donatedAt = parsed.toISOString();
      else fail('invalid_input', 400);
    }
    const inserted = rows(await db.from('donations').insert({
      campaign_id: body.campaign_id,
      donor_name: donor,
      amount,
      method,
      note,
      status: 'verified',
      donated_at: donatedAt,
      created_at: new Date().toISOString(),
    }).select('id,campaign_id,donor_name,amount,method,note,status,donated_at'));

    const current = campaign[0];
    rows(await db.from('campaigns').update({
      raised_amount: Number(current.raised_amount || 0) + amount,
      donor_count: Number(current.donor_count || 0) + 1,
      updated_at: new Date().toISOString(),
    }).eq('id', body.campaign_id));

    return json(inserted[0], { status: 201 });
  }

  /* Satu baris = satu donasi supaya donatur anonim tidak menumpuk jadi satu nama. */
  async function listDonors() {
    const items = rows(await db.from('donations')
      .select('id,donor_name,amount,note,method,donated_at,status,campaign_id')
      .eq('status', 'verified')
      .order('donated_at', { ascending: false })
      .limit(500)) || [];
    const campaigns = rows(await db.from('campaigns').select('id,title')) || [];
    const titles = new Map(campaigns.map((item) => [item.id, item.title]));
    return items.map((item) => ({
      ref: String(item.id || '').replace(/-/g, '').slice(0, 5).toUpperCase(),
      name: publicDonorName(item.donor_name),
      amount: Number(item.amount || 0),
      note: String(item.note || '').trim(),
      method: item.method || '',
      donated_at: item.donated_at,
      campaign_title: titles.get(item.campaign_id) || 'Program dihapus',
    }));
  }

  /* ---------- Kontak donatur (nomor WhatsApp untuk tindak lanjut) ----------
     Salinan dari js/api.js: nomor masuk dari formulir donasi atau sheet Akun,
     anon hanya boleh menambah, membaca daftar ini khusus akun admin. */

  const cut = (value, max) => String(value == null ? '' : value).trim().slice(0, max);

  function normalizeWa(value) {
    const digits = String(value || '').replace(/\D/g, '').replace(/^0+/, '');
    const local = digits.startsWith('62') ? digits.slice(2) : digits;
    return /^[89]\d{7,14}$/.test(local) ? `62${local}` : '';
  }

  async function addContact(body) {
    const whatsapp = normalizeWa(body?.whatsapp);
    if (!whatsapp) fail('invalid_phone', 400);
    if (!/^62[0-9]{8,15}$/.test(whatsapp)) fail('invalid_phone', 400);
    const email = cut(body?.email, 160);
    const fromAccount = body?.source === 'akun';
    const title = cut(body?.campaign_title, 200);
    const amount = Math.max(0, Math.floor(Number(body?.amount) || 0));
    /* Samakan dengan donor_contacts_add di supabase/schema.sql: sumber 'akun' tidak
       membawa program, sumber 'donasi' selalu punya nominal dan program nyata. */
    if (fromAccount && (amount !== 0 || title)) fail('invalid_input', 400);
    if (!fromAccount && (amount < 1000 || title.length < 3)) fail('invalid_input', 400);
    const inserted = rows(await db.from('donor_contacts').insert({
      whatsapp,
      name: cut(body?.name, 80),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '',
      source: fromAccount ? 'akun' : 'donasi',
      campaign_title: fromAccount ? '' : title,
      note: cut(body?.note, 300),
      amount: fromAccount ? 0 : amount,
      created_at: new Date().toISOString(),
    }));
    return json(inserted?.[0] || { ok: true }, { status: 201 });
  }

  async function listContacts() {
    return rows(await db.from('donor_contacts')
      .select('id,whatsapp,name,email,source,campaign_title,amount,note,followed_at,created_at')
      .order('created_at', { ascending: false })
      .limit(500)) || [];
  }

  async function patchContact(id, fields) {
    rows(await db.from('donor_contacts').update(fields).eq('id', id));
    return json({ ok: true });
  }

  async function listAdminDisbursements() {
    const items = rows(await db.from('disbursements')
      .select('id,campaign_id,amount,purpose,narrative,proofs,beneficiaries,status,distributed_at,created_at')
      .order('distributed_at', { ascending: false })
      .limit(500));
    return (items || []).map((item) => ({
      ...disbursementView(item),
      campaign_id: item.campaign_id,
      created_at: item.created_at,
    }));
  }

  async function createDisbursement(request) {
    const body = await input(request, 16384);
    if (typeof body?.campaign_id !== 'string' || !/^[0-9a-f-]{36}$/.test(body.campaign_id)) fail('invalid_input', 400);
    const amount = point(body?.amount);
    if (!amount) fail('invalid_input', 400);
    const purpose = text(body?.purpose, 3, 240);
    if (!purpose) fail('invalid_input', 400);
    const narrative = typeof body?.narrative === 'string' ? body.narrative.trim() : '';
    if (narrative.length > 2000) fail('invalid_input', 400);
    const proofs = proofsFromInput(body?.proofs);
    const beneficiaries = body?.beneficiaries === undefined || body?.beneficiaries === ''
      ? 0
      : point(body.beneficiaries);
    if (beneficiaries > 10000000) fail('invalid_input', 400);
    const status = body?.status === 'planned' ? 'planned' : 'distributed';
    let distributedAt = new Date().toISOString();
    if (typeof body?.distributed_at === 'string' && body.distributed_at) {
      const parsed = new Date(body.distributed_at.length === 10 ? `${body.distributed_at}T12:00:00+07:00` : body.distributed_at);
      if (Number.isNaN(parsed.getTime())) fail('invalid_input', 400);
      distributedAt = parsed.toISOString();
    }
    const campaign = rows(await db.from('campaigns')
      .select('id,raised_amount')
      .eq('id', body.campaign_id)
      .limit(1));
    if (!campaign?.length) fail('not_found', 404);
    if (status === 'distributed') {
      const existing = rows(await db.from('disbursements')
        .select('amount')
        .eq('campaign_id', body.campaign_id)
        .eq('status', 'distributed')
        .limit(500)) || [];
      const total = existing.reduce((sum, item) => sum + Number(item.amount || 0), 0);
      if (total + amount > Number(campaign[0].raised_amount || 0)) fail('over_disbursed', 409);
    }
    const inserted = rows(await db.from('disbursements').insert({
      campaign_id: body.campaign_id,
      amount,
      purpose,
      narrative,
      proofs,
      beneficiaries,
      status,
      distributed_at: distributedAt,
      created_at: new Date().toISOString(),
    }).select('id,campaign_id,amount,purpose,narrative,proofs,beneficiaries,status,distributed_at'));
    return json(inserted[0], { status: 201 });
  }

  async function deleteDisbursement(id) {
    const found = rows(await db.from('disbursements').select('id').eq('id', id).limit(1));
    if (!found?.length) fail('not_found', 404);
    await db.from('disbursements').delete().eq('id', id);
    return { ok: true };
  }

  const wibKey = (iso) => new Date(new Date(iso).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);

  async function dashboard() {
    const campaigns = rows(await db.from('campaigns')
      .select('id,title,slug,status,target_amount,raised_amount,donor_count,image_url,created_at')
      .limit(500)) || [];
    const donations = rows(await db.from('donations')
      .select('donor_name,amount,donated_at,status')
      .order('donated_at', { ascending: false })
      .limit(1000)) || [];
    const disbursements = rows(await db.from('disbursements')
      .select('campaign_id,amount,status')
      .limit(1000)) || [];

    const verified = donations.filter((item) => item.status === 'verified');
    const today = wibKey(new Date().toISOString());
    const month = today.slice(0, 7);
    const disbursedTotal = disbursements
      .filter((item) => item.status === 'distributed')
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const raisedTotal = campaigns.reduce((sum, item) => sum + Number(item.raised_amount || 0), 0);
    const totals = {
      raised: raisedTotal,
      disbursed: disbursedTotal,
      balance: Math.max(0, raisedTotal - disbursedTotal),
      active: campaigns.filter((item) => item.status === 'published').length,
      completed: campaigns.filter((item) => item.status === 'published' && Number(item.raised_amount) >= Number(item.target_amount) && Number(item.target_amount) > 0).length,
      drafts: campaigns.filter((item) => item.status === 'draft').length,
      programs: campaigns.length,
      donationsToday: verified.filter((item) => wibKey(item.donated_at) === today).length,
      donorsToday: new Set(verified.filter((item) => wibKey(item.donated_at) === today).map((item) => String(item.donor_name || '').toLowerCase())).size,
      raisedMonth: verified.filter((item) => wibKey(item.donated_at).slice(0, 7) === month).reduce((sum, item) => sum + Number(item.amount || 0), 0),
    };

    const series = [];
    for (let i = 6; i >= 0; i -= 1) {
      const key = new Date(Date.now() + (7 - i * 24) * 3600 * 1000).toISOString().slice(0, 10);
      const amount = verified.filter((item) => wibKey(item.donated_at) === key).reduce((sum, item) => sum + Number(item.amount || 0), 0);
      series.push({ date: key, amount });
    }

    const top = [...campaigns]
      .sort((a, b) => Number(b.raised_amount || 0) - Number(a.raised_amount || 0))
      .slice(0, 5)
      .map((item) => ({
        id: item.id, title: item.title, slug: item.slug,
        raised_amount: Number(item.raised_amount || 0),
        target_amount: Number(item.target_amount || 0),
        donor_count: Number(item.donor_count || 0),
      }));

    return { totals, series, top };
  }

  async function uploadMedia(request) {
    const body = await input(request, MAX_MEDIA_B64 + 4096);
    const mime = body?.mime;
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(mime)) fail('invalid_input', 400);
    if (typeof body?.data_base64 !== 'string' || !body.data_base64 || body.data_base64.length > MAX_MEDIA_B64) fail('invalid_input', 400);
    let bytes;
    try { bytes = fromB64(body.data_base64); } catch { fail('invalid_input', 400); }
    if (!bytes.length || bytes.length > 3300000) fail('payload_too_large', 413);
    if (mime === 'application/pdf' && String.fromCharCode(...bytes.slice(0, 5)) !== '%PDF-') fail('invalid_input', 400);
    if (mime !== 'application/pdf' && !isImageBytes(mime, bytes)) fail('invalid_input', 400);
    const inserted = rows(await db.from('media').insert({ mime, data_b64: body.data_base64 }).select('id'));
    return json({ url: `/api/media/${inserted[0].id}` }, { status: 201 });
  }

  async function updateProfile(request, session) {
    const body = await input(request, 8192);
    const name = text(body?.name, 2, 80);
    if (!name || !emailOk(body?.email)) fail('invalid_input', 400);
    const email = String(body.email).trim().toLowerCase();
    try {
      rows(await db.from('admin_users').update({ name, email }).eq('id', session.admin.id));
    } catch (error) {
      if (error?.code === '23505') fail('email_taken', 409);
      throw error;
    }
    return { admin: { id: session.admin.id, name, email } };
  }

  async function revokeOtherSessions(session) {
    const all = rows(await db.from('admin_sessions').select('id,token_hash').eq('admin_id', session.admin.id)) || [];
    let revoked = 0;
    for (const item of all) {
      if (item.token_hash !== session.tokenHash) {
        await db.from('admin_sessions').delete().eq('id', item.id);
        revoked += 1;
      }
    }
    return revoked;
  }

  async function changePassword(request, session) {
    const body = await input(request, 8192);
    if (typeof body?.current !== 'string' || typeof body?.next !== 'string' || body.next.length < 8 || body.next.length > 200) fail('invalid_input', 400);
    const found = rows(await db.from('admin_users').select('password_hash').eq('id', session.admin.id).limit(1));
    if (!found?.length) fail('unauthorized', 401);
    if (!await verifyPassword(body.current, found[0].password_hash)) fail('invalid_credentials', 401);
    const passwordHash = await hashPassword(body.next);
    rows(await db.from('admin_users').update({ password_hash: passwordHash }).eq('id', session.admin.id));
    await revokeOtherSessions(session);
    return { ok: true };
  }

  /* ---------------- kutipan & mitra ---------------- */

  const urlOk = (value) => {
    if (typeof value !== 'string' || value.trim() === '') return '';
    const trimmed = value.trim();
    if (trimmed.length > 300 || !/^https:\/\/[^\s"'<>]+$/i.test(trimmed)) fail('invalid_input', 400);
    return trimmed;
  };

  const orderOk = (value) => Math.min(999, Math.max(0, point(value, 0)));
  const activeFlag = (value) => (value === undefined ? true : Boolean(value));

  function testimonialFields(body) {
    const name = text(body?.name, 2, 60);
    const quote = text(body?.quote, 10, 400);
    if (!name || !quote) fail('invalid_input', 400);
    return {
      name,
      role: text(body?.role ?? '', 0, 60) ?? '',
      quote,
      image_url: imageOk(body?.image_url ?? ''),
      sort_order: orderOk(body?.sort_order),
      is_active: activeFlag(body?.is_active),
    };
  }

  function partnerFields(body) {
    const name = text(body?.name, 2, 80);
    if (!name) fail('invalid_input', 400);
    return {
      name,
      image_url: imageOk(body?.image_url ?? ''),
      website: urlOk(body?.website ?? ''),
      note: text(body?.note ?? '', 0, 120) ?? '',
      sort_order: orderOk(body?.sort_order),
      is_active: activeFlag(body?.is_active),
    };
  }

  /* Kolom kedua tabel berbeda; satu daftar gabungan membuat PostgREST menolak select. */
  const ADMIN_QUOTE_FIELDS = 'id,name,role,quote,image_url,sort_order,is_active,created_at,updated_at';
  const ADMIN_PARTNER_FIELDS = 'id,name,image_url,website,note,sort_order,is_active,created_at,updated_at';

  async function listTestimonials() {
    const items = rows(await db.from('testimonials')
      .select(ADMIN_QUOTE_FIELDS)
      .order('sort_order', { ascending: true })
      .limit(60));
    return items || [];
  }

  async function listPartners() {
    const items = rows(await db.from('partners')
      .select(ADMIN_PARTNER_FIELDS)
      .order('sort_order', { ascending: true })
      .limit(60));
    return items || [];
  }

  async function createRecord(table, request, fields) {
    const now = new Date().toISOString();
    const inserted = rows(await db.from(table).insert({ ...fields, created_at: now, updated_at: now }).select('id'));
    return json(inserted?.[0], { status: 201 });
  }

  async function updateRecord(table, request, id, fields) {
    const found = rows(await db.from(table).select('id').eq('id', id).limit(1));
    if (!found?.length) fail('not_found', 404);
    const updated = rows(await db.from(table)
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id'));
    if (!updated?.length) fail('not_found', 404);
    return json(updated[0]);
  }

  async function deleteRecord(table, id) {
    const found = rows(await db.from(table).select('id').eq('id', id).limit(1));
    if (!found?.length) fail('not_found', 404);
    await db.from(table).delete().eq('id', id);
    return json({ ok: true });
  }

  /* ---------------- router ---------------- */

  return async (ctx) => {
    const request = ctx.request;
    const pathname = new URL(request.url).pathname;
    const match = pathname.match(/^\/(?:functions\/v1\/)?(?:app|app-d[0-9a-f]{32})(\/.*)?$/);
    if (!match) fail('not_found', 404);
    const path = match[1] || '/';
    const method = request.method.toUpperCase();

    /* public */

    if (path === '/api/health' && method === 'GET') return json({ ok: true });
    if (path === '/api/campaigns' && method === 'GET') return json({ items: await publicCampaigns() });
    if (path === '/api/stats' && method === 'GET') return json(await publicStats());
    if (path === '/api/recap' && method === 'GET') return json(await publicRecap());
    if (path === '/api/testimonials' && method === 'GET') return json({ items: await publicTestimonials() });
    if (path === '/api/partners' && method === 'GET') return json({ items: await publicPartners() });
    if (path === '/api/contacts' && method === 'POST') return addContact(await input(request, 4096));

    const publicDonationList = path.match(/^\/api\/campaigns\/([a-z0-9-]{1,120})\/donations$/);
    if (publicDonationList && method === 'GET') {
      const limit = Math.min(50, Math.max(1, Number(new URL(request.url).searchParams.get('limit')) || 12));
      const offset = Math.min(10000, Math.max(0, Number(new URL(request.url).searchParams.get('offset')) || 0));
      return json(await publicDonations(publicDonationList[1], limit, offset));
    }

    const publicDisbursementList = path.match(/^\/api\/campaigns\/([a-z0-9-]{1,120})\/disbursements$/);
    if (publicDisbursementList && method === 'GET') return json(await publicDisbursements(publicDisbursementList[1]));

    const publicSlug = path.match(/^\/api\/campaigns\/([a-z0-9-]{1,120})$/);
    if (publicSlug && method === 'GET') return json({ campaign: await publicCampaign(publicSlug[1]) });

    const media = path.match(/^\/api\/media\/([0-9a-f-]{36})$/);
    if (media && method === 'GET') return publicMedia(media[1]);

    /* auth */

    if (path === '/api/admin/setup-status' && method === 'GET') return json(await setupStatus());
    if (path === '/api/admin/setup' && method === 'POST') return setup(request);
    if (path === '/api/admin/login' && method === 'POST') return login(request);
    if (path === '/api/admin/logout' && method === 'POST') return logout(request);

    if (path === '/api/admin/me' && method === 'GET') {
      const session = await currentAdmin(request);
      if (!session) fail('unauthorized', 401);
      return json({ admin: session.admin });
    }

    /* everything below requires a session */

    const session = await requireAdmin(request);

    if (path === '/api/admin/dashboard' && method === 'GET') return json(await dashboard());
    if (path === '/api/admin/campaigns' && method === 'GET') return json({ items: await listAdminCampaigns() });
    if (path === '/api/admin/campaigns' && method === 'POST') return createCampaign(request);

    const adminCampaign = path.match(/^\/api\/admin\/campaigns\/([0-9a-f-]{36})$/);
    if (adminCampaign && method === 'GET') return json({ campaign: await getAdminCampaign(adminCampaign[1]) });
    if (adminCampaign && method === 'PUT') return updateCampaign(request, adminCampaign[1]);
    if (adminCampaign && method === 'DELETE') return json(await deleteCampaign(adminCampaign[1]));

    const adminStatus = path.match(/^\/api\/admin\/campaigns\/([0-9a-f-]{36})\/status$/);
    if (adminStatus && method === 'POST') return setCampaignStatus(request, adminStatus[1]);

    if (path === '/api/admin/campaigns/featured' && method === 'POST') return json(await setFeaturedCampaigns(request));

    if (path === '/api/admin/donations' && method === 'GET') return json({ items: await listDonations() });
    if (path === '/api/admin/donations' && method === 'POST') return createDonation(request);
    if (path === '/api/admin/donors' && method === 'GET') return json({ items: await listDonors() });

    if (path === '/api/admin/testimonials' && method === 'GET') return json({ items: await listTestimonials() });
    if (path === '/api/admin/testimonials' && method === 'POST') {
      return createRecord('testimonials', request, testimonialFields(await input(request, 12288)));
    }

    const adminTestimonial = path.match(/^\/api\/admin\/testimonials\/([0-9a-f-]{36})$/);
    if (adminTestimonial && method === 'PUT') {
      return updateRecord('testimonials', request, adminTestimonial[1], testimonialFields(await input(request, 12288)));
    }
    if (adminTestimonial && method === 'DELETE') return deleteRecord('testimonials', adminTestimonial[1]);

    if (path === '/api/admin/partners' && method === 'GET') return json({ items: await listPartners() });
    if (path === '/api/admin/partners' && method === 'POST') {
      return createRecord('partners', request, partnerFields(await input(request, 12288)));
    }

    const adminPartner = path.match(/^\/api\/admin\/partners\/([0-9a-f-]{36})$/);
    if (adminPartner && method === 'PUT') {
      return updateRecord('partners', request, adminPartner[1], partnerFields(await input(request, 12288)));
    }
    if (adminPartner && method === 'DELETE') return deleteRecord('partners', adminPartner[1]);

    if (path === '/api/admin/disbursements' && method === 'GET') return json({ items: await listAdminDisbursements() });
    if (path === '/api/admin/disbursements' && method === 'POST') return createDisbursement(request);

    const adminDisbursement = path.match(/^\/api\/admin\/disbursements\/([0-9a-f-]{36})$/);
    if (adminDisbursement && method === 'DELETE') return json(await deleteDisbursement(adminDisbursement[1]));
    if (path === '/api/admin/contacts' && method === 'GET') return json({ items: await listContacts() });
    if (path === '/api/admin/contacts' && method === 'POST') {
      const body = await input(request, 4096);
      const action = String(body?.action || '').toLowerCase();
      const id = String(body?.id || '');
      if (!/^[0-9a-f-]{36}$/.test(id)) fail('invalid_input', 400);
      if (action === 'follow') return patchContact(id, { followed_at: new Date().toISOString() });
      if (action === 'unfollow') return patchContact(id, { followed_at: null });
      if (action === 'delete') {
        rows(await db.from('donor_contacts').delete().eq('id', id));
        return json({ ok: true });
      }
      fail('invalid_input', 400);
    }
    if (path === '/api/admin/media' && method === 'POST') return uploadMedia(request);
    if (path === '/api/admin/profile' && method === 'PUT') return json(await updateProfile(request, session));
    if (path === '/api/admin/password' && method === 'POST') return json(await changePassword(request, session));
    if (path === '/api/admin/sessions/revoke-others' && method === 'POST') return json({ ok: true, revoked: await revokeOtherSessions(session) });

    fail('not_found', 404);
  };
}
