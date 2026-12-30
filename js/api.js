/* Shared helpers for the public site and the dashboard. */

(() => {
  'use strict';

  const BASE = '/functions/v1/app';
  const TOKEN_KEY = 'dks_session';
  let sessionToken = '';
  try { sessionToken = localStorage.getItem(TOKEN_KEY) || ''; } catch { sessionToken = ''; }

  function setSessionToken(token) {
    sessionToken = token || '';
    try {
      if (sessionToken) localStorage.setItem(TOKEN_KEY, sessionToken);
      else localStorage.removeItem(TOKEN_KEY);
    } catch { /* storage unavailable */ }
  }

  /* ---------- Mode demo: dipakai saat backend tidak ada (hosting statis) ---------- */

  const demo = () => window.DKS_DEMO || null;
  let backendProbe = null;
  let usingDemo = false;

  function backendAvailable() {
    if (!backendProbe) {
      backendProbe = fetch(`${BASE}/api/health`, { method: 'GET', credentials: 'same-origin' })
        .then((response) => response.ok)
        .catch(() => false);
    }
    return backendProbe;
  }

  function intParam(search, key, fallback) {
    const raw = new URLSearchParams(search).get(key);
    const value = Number.parseInt(raw, 10);
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  }

  function demoResolve(path) {
    const data = demo();
    if (!data) return null;
    const [route, query] = path.split('?');
    const search = query || '';

    if (route === '/api/health') return { ok: true, demo: true };
    if (route === '/api/campaigns') return { items: data.campaigns };
    if (route === '/api/stats') return data.stats;
    if (route === '/api/recap') return data.recap;
    if (route === '/api/testimonials') return { items: data.testimonials };
    if (route === '/api/partners') return { items: data.partners };

    const detail = route.match(/^\/api\/campaigns\/([^/]+)$/);
    if (detail) {
      const slug = decodeURIComponent(detail[1]);
      const found = data.campaigns.find((item) => item.slug === slug);
      return found ? { campaign: found } : null;
    }

    const donations = route.match(/^\/api\/campaigns\/([^/]+)\/donations$/);
    if (donations) {
      const items = data.donationsByCampaign[decodeURIComponent(donations[1])] || [];
      const offset = intParam(search, 'offset', 0);
      const limit = intParam(search, 'limit', 12);
      return { items: items.slice(offset, offset + limit), total: items.length, hasMore: offset + limit < items.length };
    }

    const disbursements = route.match(/^\/api\/campaigns\/([^/]+)\/disbursements$/);
    if (disbursements) {
      return { items: data.disbursementByCampaign[decodeURIComponent(disbursements[1])] || [] };
    }

    return null;
  }

  async function request(path, options = {}) {
    if ((options.method || 'GET') === 'GET' && demo() && !(await backendAvailable())) {
      const cached = demoResolve(path);
      if (cached !== null) {
        usingDemo = true;
        window.dispatchEvent(new Event('dks:demo-mode'));
        return cached;
      }
    }
    const init = {
      method: options.method || 'GET',
      credentials: 'same-origin',
      headers: {},
    };
    if (sessionToken) init.headers['x-dks-session'] = sessionToken;
    if (options.body !== undefined) {
      init.headers['content-type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
    let response;
    try {
      response = await fetch(BASE + path, init);
    } catch {
      const error = new Error('network_error');
      error.code = 'network_error';
      throw error;
    }
    let data = null;
    try { data = await response.json(); } catch { data = null; }
    if (!response.ok) {
      const error = new Error((data && data.error) || `http_${response.status}`);
      error.code = (data && data.error) || `http_${response.status}`;
      error.status = response.status;
      throw error;
    }
    return data;
  }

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

  const categoryLabel = (value) => CATEGORY_LABELS[value] || 'Kemanusiaan';

  function daysLeft(deadline) {
    if (!deadline) return '';
    const end = new Date(`${deadline}T23:59:59+07:00`).getTime();
    if (Number.isNaN(end)) return '';
    const diff = Math.ceil((end - Date.now()) / (24 * 3600 * 1000));
    if (diff <= 0) return 'Program selesai';
    return `${diff} hari lagi`;
  }

  function progressOf(item) {
    const target = Number(item.target_amount) || 0;
    const raised = Number(item.raised_amount) || 0;
    if (!target) return 0;
    return Math.min(100, Math.round((raised / target) * 100));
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

  window.DK = {
    BASE, request, escapeHtml, formatRupiah, formatCompact, formatDate, imageUrl,
    categoryLabel, daysLeft, progressOf, CATEGORY_LABELS, setSessionToken,
    isDemo: () => usingDemo,
    demoData: demo,
    backendAvailable,
  };
})();
