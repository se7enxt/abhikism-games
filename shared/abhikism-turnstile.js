/* #abhikism Shared Cloudflare Turnstile & HttpOnly Cookie SSO Helper v1.0.0
 * Single source of truth for Managed Turnstile rendering, token lifecycle,
 * and cross-subdomain HttpOnly cookie authentication against https://api.abhikism.com/.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const SITEKEY = '0x4AAAAAAHCQECWDT5Jy8jmr';
  const API_URL = 'https://api.abhikism.com/';
  const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

  const _widgets = new Map();
  let _loadPromise = null;

  function isProdAbhikismHost() {
    try {
      const h = String((root.location && root.location.hostname) || '').toLowerCase();
      return /(^|\.)abhikism\.com$/i.test(h);
    } catch (_) {
      return false;
    }
  }

  function isAllowedApiUrl(url) {
    const s = String(url || '').trim();
    return s.startsWith('https://api.abhikism.com/') || s.startsWith('https://script.google.com/');
  }

  function isWorkerApiUrl(url) {
    return String(url || '').trim().startsWith('https://api.abhikism.com/');
  }

  function ensureLoaded() {
    if (root.turnstile && typeof root.turnstile.render === 'function') {
      return Promise.resolve(root.turnstile);
    }
    if (_loadPromise) return _loadPromise;
    _loadPromise = new Promise((resolve) => {
      let settled = false;
      const done = (val) => {
        if (settled) return;
        settled = true;
        resolve(val);
      };
      const timer = setTimeout(() => {
        if (!(root.turnstile && typeof root.turnstile.render === 'function')) {
          _loadPromise = null;
          done(null);
        }
      }, 8000);
      const poll = () => {
        if (root.turnstile && typeof root.turnstile.render === 'function') {
          clearTimeout(timer);
          done(root.turnstile);
          return true;
        }
        return false;
      };
      if (poll()) return;
      let existing = document.querySelector('script[data-abk-turnstile="1"]');
      if (!existing) {
        existing = document.createElement('script');
        existing.src = TURNSTILE_SCRIPT_SRC;
        existing.async = true;
        existing.defer = true;
        existing.setAttribute('data-abk-turnstile', '1');
        existing.addEventListener('error', () => {
          clearTimeout(timer);
          _loadPromise = null;
          done(null);
        });
        document.head.appendChild(existing);
      }
      const interval = setInterval(() => {
        if (settled) {
          clearInterval(interval);
          return;
        }
        if (poll()) clearInterval(interval);
      }, 80);
    });
    return _loadPromise;
  }

  function resolveEl(slotOrId) {
    if (!slotOrId) return null;
    if (typeof slotOrId === 'string') return document.getElementById(slotOrId);
    return slotOrId;
  }

  function keyForEl(el, slotOrId) {
    if (typeof slotOrId === 'string') return slotOrId;
    if (el && el.id) return el.id;
    return '';
  }

  async function mount(slotOrId, action) {
    const el = resolveEl(slotOrId);
    if (!el) return null;
    const key = keyForEl(el, slotOrId);
    const wantedAction = String(action || 'login').trim().slice(0, 32) || 'login';
    const ts = await ensureLoaded();
    if (!ts) return null;

    const prev = key ? _widgets.get(key) : null;
    if (prev && prev.el === el && prev.action === wantedAction && prev.widgetId !== undefined) {
      return prev.widgetId;
    }
    if (prev && prev.widgetId !== undefined) {
      try { ts.remove(prev.widgetId); } catch (_) {}
      _widgets.delete(key);
    }
    el.innerHTML = '';
    const entry = { el, action: wantedAction, widgetId: undefined, token: '' };
    if (key) _widgets.set(key, entry);
    try {
      entry.widgetId = ts.render(el, {
        sitekey: SITEKEY,
        action: wantedAction,
        theme: 'dark',
        appearance: 'always',
        callback: (tok) => { entry.token = String(tok || '').trim(); },
        'expired-callback': () => { entry.token = ''; },
        'error-callback': () => { entry.token = ''; }
      });
      return entry.widgetId;
    } catch (_) {
      return null;
    }
  }

  function getToken(slotOrId) {
    const el = resolveEl(slotOrId);
    const key = keyForEl(el, slotOrId);
    const entry = key ? _widgets.get(key) : null;
    if (entry && entry.token) return entry.token;
    if (entry && entry.widgetId !== undefined && root.turnstile && typeof root.turnstile.getResponse === 'function') {
      try {
        const resp = String(root.turnstile.getResponse(entry.widgetId) || '').trim();
        if (resp) {
          entry.token = resp;
          return resp;
        }
      } catch (_) {}
    }
    return '';
  }

  function reset(slotOrId) {
    const el = resolveEl(slotOrId);
    const key = keyForEl(el, slotOrId);
    const entry = key ? _widgets.get(key) : null;
    if (!entry) return;
    entry.token = '';
    if (entry.widgetId !== undefined && root.turnstile && typeof root.turnstile.reset === 'function') {
      try { root.turnstile.reset(entry.widgetId); } catch (_) {}
    }
  }

  async function postJson(url, payload, opts) {
    const target = String(url || API_URL).trim();
    const isCf = isWorkerApiUrl(target);
    const resp = await fetch(target, {
      method: 'POST',
      credentials: isCf ? 'include' : 'omit',
      headers: {
        'Content-Type': isCf ? 'application/json' : 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload || {}),
      keepalive: Boolean(opts && opts.keepalive)
    });
    return resp;
  }

  async function verifyCookieSession(apiUrl) {
    const target = String(apiUrl || API_URL).trim();
    if (!isWorkerApiUrl(target)) return null;
    try {
      const resp = await postJson(target, { action: 'auth_verify' });
      if (!resp || !resp.ok) return null;
      const data = await resp.json().catch(() => null);
      if (data && data.ok && data.authenticated && data.username) return data;
      return null;
    } catch (_) {
      return null;
    }
  }

  root.ABHIKISM_TURNSTILE = {
    version: VERSION,
    VERSION: VERSION,
    SITEKEY: SITEKEY,
    API_URL: API_URL,
    isProdAbhikismHost: isProdAbhikismHost,
    isAllowedApiUrl: isAllowedApiUrl,
    isWorkerApiUrl: isWorkerApiUrl,
    ensureLoaded: ensureLoaded,
    mount: mount,
    getToken: getToken,
    reset: reset,
    postJson: postJson,
    verifyCookieSession: verifyCookieSession
  };
})(typeof window !== 'undefined' ? window : globalThis);
