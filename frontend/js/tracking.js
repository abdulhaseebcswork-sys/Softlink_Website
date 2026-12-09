/* Cookie Consent + Meta Pixel Event Tracking + Dynamic Config Hydration */
(() => {
  const CONSENT_KEY = 'sl_cookie_consent';
  const cfg = window.SL_CONFIG || {};

  function hasConsent() {
    try { return localStorage.getItem(CONSENT_KEY) === 'accepted'; } catch { return false; }
  }

  function getConsentChoice() {
    try { return localStorage.getItem(CONSENT_KEY); } catch { return null; }
  }

  function setConsentChoice(val) {
    try { localStorage.setItem(CONSENT_KEY, val); } catch {}
  }

  function loadPixelIfReady() {
    if (!hasConsent()) return;
    if (typeof window.SL_INIT_META_PIXEL === 'function') {
      window.SL_INIT_META_PIXEL();
    }
  }

  function track(eventName, params) {
    if (!hasConsent()) return;
    loadPixelIfReady();
    if (typeof window.fbq === 'function') {
      if (params) window.fbq('track', eventName, params);
      else window.fbq('track', eventName);
    }
  }

  /* Listen for Calendly scheduling completion */
  window.addEventListener('message', (e) => {
    if (e.origin && !e.origin.includes('calendly.com')) return;
    if (e.data && e.data.event === 'calendly.event_scheduled') {
      track('Schedule', { content_name: 'Free Strategy Call' });
    }
  });

  /* Track WhatsApp & Email link clicks + Cookie Settings + Calendly Popup Button */
  document.addEventListener('click', (e) => {
    const calBtn = e.target.closest('[data-calendly-open]');
    if (calBtn) {
      const url = cfg.CALENDLY_URL || calBtn.getAttribute('href');
      if (url && window.Calendly && typeof window.Calendly.initPopupWidget === 'function') {
        e.preventDefault();
        window.Calendly.initPopupWidget({ url });
        return;
      }
    }
    if (e.target.closest('[data-cookie-settings]')) {
      e.preventDefault();
      renderBanner(true);
      return;
    }
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (href.startsWith('mailto:')) {
      track('Contact', { content_name: 'Email' });
    } else if (href.includes('wa.me/') || href.includes('whatsapp.com')) {
      track('Contact', { content_name: 'WhatsApp' });
    }
  });

  /* Cookie Consent Banner */
  let bannerEl = null;
  function renderBanner(force) {
    if (!force && getConsentChoice()) return;
    if (bannerEl) { bannerEl.hidden = false; return; }

    bannerEl = document.createElement('aside');
    bannerEl.className = 'cookie-banner card';
    bannerEl.id = 'cookieBanner';
    bannerEl.setAttribute('role', 'dialog');
    bannerEl.setAttribute('aria-label', 'Cookie consent');
    bannerEl.innerHTML = `
      <div class="cookie-body">
        <p><strong>Cookie &amp; Privacy Notice</strong></p>
        <p>We use essential cookies and, with your permission, Meta Pixel analytics to measure ad and booking performance. See our <a href="privacy-policy.html">Privacy Policy</a>.</p>
      </div>
      <div class="cookie-actions">
        <button type="button" class="btn btn-p cookie-btn" id="cookieAccept">Accept</button>
        <button type="button" class="btn btn-o cookie-btn" id="cookieDecline">Decline</button>
      </div>
    `;
    document.body.appendChild(bannerEl);

    bannerEl.querySelector('#cookieAccept').addEventListener('click', () => {
      setConsentChoice('accepted');
      bannerEl.hidden = true;
      loadPixelIfReady();
    });
    bannerEl.querySelector('#cookieDecline').addEventListener('click', () => {
      setConsentChoice('declined');
      bannerEl.hidden = true;
    });
  }

  /* Load Calendly popup assets once if any booking button is present */
  function ensureCalendlyAssets() {
    if (!document.querySelector('[data-calendly-open]')) return;
    if (!document.querySelector('link[href*="assets.calendly.com/assets/external/widget.css"]')) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://assets.calendly.com/assets/external/widget.css';
      document.head.appendChild(l);
    }
    if (!document.querySelector('script[src*="assets.calendly.com/assets/external/widget.js"]')) {
      const s = document.createElement('script');
      s.src = 'https://assets.calendly.com/assets/external/widget.js';
      s.async = true;
      document.body.appendChild(s);
    }
  }

  /* Hydrate Calendly widget & config-bound links across all pages */
  function hydrateConfigBindings() {
    const calendlyUrl = cfg.CALENDLY_URL || 'https://calendly.com/abdulhaseeb-cs-work/30min';
    document.querySelectorAll('.calendly-inline-widget').forEach(el => {
      if (!el.dataset.url || el.dataset.url.includes('YOUR-USERNAME') || el.dataset.url.includes('[MY-USERNAME]')) {
        el.setAttribute('data-url', calendlyUrl);
      }
    });

    document.querySelectorAll('[data-calendly-open], [data-calendly-link]').forEach(el => {
      if (calendlyUrl) {
        el.setAttribute('href', calendlyUrl);
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener');
      }
    });

    document.querySelectorAll('[data-cfg-email]').forEach(el => {
      const email = cfg.BUSINESS_EMAIL || 'softlink.connect@gmail.com';
      el.setAttribute('href', 'mailto:' + email);
      if (el.dataset.cfgText !== 'false') el.textContent = email;
    });

    document.querySelectorAll('[data-cfg-wa]').forEach(el => {
      const waUrl = cfg.WHATSAPP_URL || 'https://wa.me/923305174366';
      const waDisplay = cfg.WHATSAPP_DISPLAY || '+92 3305174366';
      el.setAttribute('href', waUrl);
      if (el.dataset.cfgText !== 'false') el.textContent = waDisplay;
    });

    document.querySelectorAll('[data-cfg-area]').forEach(el => {
      el.textContent = cfg.SERVICE_AREA || 'Serving clients across the USA, UK & worldwide';
    });

    document.querySelectorAll('[data-cfg-stat="projects"]').forEach(el => {
      el.textContent = cfg.PROJECTS_DELIVERED || '100+';
    });
    document.querySelectorAll('[data-cfg-stat="services"]').forEach(el => {
      el.textContent = cfg.CORE_SERVICES_COUNT || '4';
    });
    document.querySelectorAll('[data-cfg-stat="specialists"]').forEach(el => {
      el.textContent = cfg.SPECIALISTS_COUNT || '3';
    });

    document.querySelectorAll('[data-cookie-settings]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        renderBanner(true);
      });
    });
  }

  window.SL_TRACK = {
    lead(serviceName) {
      track('Lead', { content_name: serviceName || 'General Inquiry' });
    },
    schedule() {
      track('Schedule', { content_name: 'Free Strategy Call' });
    },
    contact(method) {
      track('Contact', { content_name: method || 'Contact' });
    },
    openCookieBanner() {
      renderBanner(true);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      hydrateConfigBindings();
      ensureCalendlyAssets();
      renderBanner(false);
      loadPixelIfReady();
    });
  } else {
    hydrateConfigBindings();
    ensureCalendlyAssets();
    renderBanner(false);
    loadPixelIfReady();
  }
})();
