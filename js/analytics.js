/* Pemasangan analitik yang aman: tidak memuat apa pun jika ID belum diisi. */

(() => {
  'use strict';

  const config = window.DKS_CONFIG || {};
  const gtmId = String(config.gtmId || '').trim();
  const ga4Id = String(config.ga4Id || '').trim();

  const track = (event, params = {}) => {
    if (window.dataLayer) window.dataLayer.push({ event, ...params });
    if (window.gtag) window.gtag('event', event, params);
  };

  window.DKTrack = track;

  if (gtmId) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    document.head.appendChild(script);

    const noscript = document.createElement('noscript');
    const frame = document.createElement('iframe');
    frame.src = `https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtmId)}`;
    frame.height = '0';
    frame.width = '0';
    frame.style.display = 'none';
    noscript.appendChild(frame);
    document.body.insertBefore(noscript, document.body.firstChild);
    return;
  }

  if (ga4Id) {
    const loader = document.createElement('script');
    loader.async = true;
    loader.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
    document.head.appendChild(loader);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ga4Id, { anonymize_ip: true });
  }
})();
