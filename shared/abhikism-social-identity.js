/* #abhikism Shared Canonical Social Identity, Verification & Cross-Game Pre-Fill v1.0.0
 * Single source of truth for social handle validation, normalization, and per-user
 * cross-game pre-fill across DaakBaksher Gaan, Taar Kata Ektara, Arcade Hub, and
 * every future #abhikism game.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const STORAGE_KEY = 'abhikism_social_profiles_v1';

  const PLATFORM_ORDER = ['Instagram', 'Facebook', 'X', 'YouTube', 'LinkedIn', 'Reddit'];
  const PLATFORM_LABELS = {
    Instagram: 'Instagram (IG)',
    Facebook: 'Facebook (FB)',
    X: 'X / Twitter',
    YouTube: 'YouTube',
    LinkedIn: 'LinkedIn',
    Reddit: 'Reddit'
  };

  const TLD_RE = /\.(com|org|net|io|co|in|me|edu|gov|app|dev|gg|tv|ly|be|am|uk|us|ca|au|de|fr|jp|ai|ee|bio|fi|social|xyz|info|biz|link|page|site|online|tech|store|art|music|space|live|pro|club|world|br|it|es|nl|ru|cn|kr|sg|za|mx|nz|ch|se|no|dk|pl|tr|ae)$/i;
  const KNOWN_DOMAIN_HOST_RE = /(?:^|\.)(?:instagram|facebook|fb|twitter|x|linkedin|reddit|tiktok|youtube|youtu|spotify|spoti|apple|linktr|beacons|carrd|substack|medium|patreon|soundcloud|bandcamp|discord|snapchat|pinterest|tumblr|twitch|github|threads|bsky|mastodon|google|whatsapp|telegram)\./i;

  function canonicalPlatform(raw) {
    const p = String(raw || '').trim().toLowerCase();
    if (p === 'instagram' || p === 'instagram (ig)' || p === 'ig') return 'Instagram';
    if (p === 'facebook' || p === 'facebook (fb)' || p === 'fb') return 'Facebook';
    if (p === 'x' || p === 'x / twitter' || p === 'twitter') return 'X';
    if (p === 'youtube' || p === 'yt' || p === 'youtube music') return 'YouTube';
    if (p === 'linkedin') return 'LinkedIn';
    if (p === 'reddit') return 'Reddit';
    return '';
  }

  function normUserKey(username) {
    return String(username || '').trim().replace(/^@+/, '').toLowerCase();
  }

  function validateAndFormat(platform, rawInput) {
    const platRaw = String(platform || '').trim();
    const canonPlat = canonicalPlatform(platRaw);
    if (!canonPlat) {
      return { valid: false, platform: platRaw, error: `Unsupported platform: ${platRaw}` };
    }

    const val = String(rawInput || '').trim();
    if (!val) {
      return {
        valid: false,
        platform: canonPlat,
        error: `Please enter your ${PLATFORM_LABELS[canonPlat] || canonPlat} handle or profile link.`
      };
    }

    // Security hygiene: reject HTML/script/control characters across all platforms
    if (/[<>"'`\\;\r\n\t]/.test(val) || /^\s*(?:javascript|data|vbscript):/i.test(val)) {
      return { valid: false, platform: canonPlat, error: 'Invalid characters in social handle or URL.' };
    }

    const looksLikeUrlOrDomain = (
      val.includes('://') ||
      /^www\./i.test(val) ||
      val.includes('/') ||
      val.includes('?') ||
      val.includes('#') ||
      val.includes(':') ||
      val.includes('&') ||
      val.includes('=') ||
      TLD_RE.test(val) ||
      KNOWN_DOMAIN_HOST_RE.test(val)
    );

    if (canonPlat === 'Instagram') {
      const mUrl = val.match(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/@?([A-Za-z0-9._]{1,30})\/?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i);
      if (mUrl) {
        const h = mUrl[1];
        if (h.includes('..') || h.startsWith('.') || h.endsWith('.') || ['p', 'reel', 'reels', 'stories', 'explore', 'accounts', 'direct', 'tv'].includes(h.toLowerCase())) {
          return { valid: false, platform: canonPlat, error: 'Please enter a valid Instagram profile link (not a post/reel URL or malformed handle).' };
        }
        return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `@${h}`, url: `https://instagram.com/${h}` };
      }
      if (looksLikeUrlOrDomain) {
        return { valid: false, platform: canonPlat, error: 'Only instagram.com profile links or @handles are allowed in the Instagram field.' };
      }
      const h = val.replace(/^@+/, '');
      if (!/^[A-Za-z0-9._]{1,30}$/.test(h) || h.includes('..') || h.startsWith('.') || h.endsWith('.')) {
        return { valid: false, platform: canonPlat, error: 'Invalid Instagram handle (use 1–30 letters, numbers, periods, or underscores).' };
      }
      return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `@${h}`, url: `https://instagram.com/${h}` };
    }

    if (canonPlat === 'Facebook') {
      const mId = val.match(/^(?:(?:https?:\/\/)?(?:www\.|m\.|web\.)?facebook\.com\/)?profile\.php\?id=([0-9]{1,30})(?:&[^\s#]*)?(?:#[^\s]*)?$/i);
      if (mId) {
        const fid = mId[1];
        return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `profile.php?id=${fid}`, url: `https://facebook.com/profile.php?id=${fid}` };
      }
      const mUrl = val.match(/^(?:https?:\/\/)?(?:www\.|m\.|web\.)?facebook\.com\/@?([A-Za-z0-9.]{3,50})\/?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i);
      if (mUrl) {
        const h = mUrl[1];
        if (h.includes('..') || h.startsWith('.') || h.endsWith('.') || ['profile.php', 'watch', 'groups', 'events', 'marketplace', 'pages', 'share.php', 'sharer.php', 'reel', 'reels', 'stories'].includes(h.toLowerCase())) {
          return { valid: false, platform: canonPlat, error: 'Please enter a valid personal Facebook profile link or handle.' };
        }
        return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `@${h}`, url: `https://facebook.com/${h}` };
      }
      if (looksLikeUrlOrDomain) {
        return { valid: false, platform: canonPlat, error: 'Only facebook.com profile links or handles are allowed in the Facebook field.' };
      }
      const h = val.replace(/^@+/, '');
      if (!/^[A-Za-z0-9.]{3,50}$/.test(h) || h.includes('..') || h.startsWith('.') || h.endsWith('.')) {
        return { valid: false, platform: canonPlat, error: 'Invalid Facebook handle (use 3–50 letters, numbers, or periods).' };
      }
      return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `@${h}`, url: `https://facebook.com/${h}` };
    }

    if (canonPlat === 'X') {
      const mUrl = val.match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/@?([A-Za-z0-9_]{1,15})\/?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i);
      if (mUrl) {
        const h = mUrl[1];
        if (['home', 'explore', 'notifications', 'messages', 'i', 'intent', 'search', 'settings', 'compose', 'status', 'hashtag'].includes(h.toLowerCase())) {
          return { valid: false, platform: canonPlat, error: 'Please enter a valid X / Twitter profile handle or link.' };
        }
        return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `@${h}`, url: `https://x.com/${h}` };
      }
      if (looksLikeUrlOrDomain) {
        return { valid: false, platform: canonPlat, error: 'Only x.com or twitter.com profile links or @handles are allowed in the X / Twitter field.' };
      }
      const h = val.replace(/^@+/, '');
      if (!/^[A-Za-z0-9_]{1,15}$/.test(h)) {
        return { valid: false, platform: canonPlat, error: 'Invalid X / Twitter handle (use 1–15 letters, numbers, or underscores).' };
      }
      return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `@${h}`, url: `https://x.com/${h}` };
    }

    if (canonPlat === 'YouTube') {
      const mAt = val.match(/^(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/@([A-Za-z0-9._-]{3,30})\/?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i);
      if (mAt) {
        const h = mAt[1];
        if (h.startsWith('.') || h.endsWith('.') || h.includes('..')) {
          return { valid: false, platform: canonPlat, error: 'Invalid YouTube @handle.' };
        }
        return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `@${h}`, url: `https://youtube.com/@${h}` };
      }
      const mChan = val.match(/^(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/(c|user|channel)\/([A-Za-z0-9._-]{3,64})\/?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i);
      if (mChan) {
        const kind = mChan[1].toLowerCase();
        const slug = mChan[2];
        const disp = kind === 'channel' ? slug : `@${slug}`;
        return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: disp, url: `https://youtube.com/${kind}/${slug}` };
      }
      if (looksLikeUrlOrDomain) {
        return { valid: false, platform: canonPlat, error: 'Only youtube.com/@handle or channel profile links are allowed in the YouTube field (not video/shorts URLs).' };
      }
      const h = val.replace(/^@+/, '');
      if (!/^[A-Za-z0-9._-]{3,30}$/.test(h) || h.startsWith('.') || h.endsWith('.') || h.includes('..') || ['watch', 'shorts', 'playlist', 'feed', 'results', 'live', 'music'].includes(h.toLowerCase())) {
        return { valid: false, platform: canonPlat, error: 'Invalid YouTube handle (use 3–30 letters, numbers, periods, hyphens, or underscores).' };
      }
      return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `@${h}`, url: `https://youtube.com/@${h}` };
    }

    if (canonPlat === 'LinkedIn') {
      const mUrl = val.match(/^(?:https?:\/\/)?(?:(?:[a-z]{2,3}\.)?(?:www\.)?|(?:www\.)?(?:[a-z]{2,3}\.)?)linkedin\.com\/(in|pub|company)\/@?([A-Za-z0-9_-]{3,100})\/?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i);
      if (mUrl) {
        const kind = mUrl[1].toLowerCase() === 'company' ? 'company' : 'in';
        const slug = mUrl[2];
        return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `${kind}/${slug}`, url: `https://linkedin.com/${kind}/${slug}` };
      }
      const mShort = val.match(/^\/?(in|pub|company)\/@?([A-Za-z0-9_-]{3,100})\/?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i);
      if (mShort) {
        const kind = mShort[1].toLowerCase() === 'company' ? 'company' : 'in';
        const slug = mShort[2];
        return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `${kind}/${slug}`, url: `https://linkedin.com/${kind}/${slug}` };
      }
      if (looksLikeUrlOrDomain) {
        return { valid: false, platform: canonPlat, error: 'Only linkedin.com/in/... profile links or valid slugs are allowed in the LinkedIn field.' };
      }
      const slug = val.replace(/^@+/, '');
      if (!/^[A-Za-z0-9_-]{3,100}$/.test(slug)) {
        return { valid: false, platform: canonPlat, error: 'Invalid LinkedIn profile slug (use 3–100 letters, numbers, hyphens, or underscores).' };
      }
      return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `in/${slug}`, url: `https://linkedin.com/in/${slug}` };
    }

    if (canonPlat === 'Reddit') {
      const mUrl = val.match(/^(?:https?:\/\/)?(?:old\.|www\.|new\.)?reddit\.com\/(?:u|user)\/@?([A-Za-z0-9_-]{3,20})\/?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i);
      if (mUrl) {
        const h = mUrl[1];
        return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `u/${h}`, url: `https://reddit.com/u/${h}` };
      }
      const mShort = val.match(/^\/?(?:u|user)\/@?([A-Za-z0-9_-]{3,20})\/?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i);
      if (mShort) {
        const h = mShort[1];
        return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `u/${h}`, url: `https://reddit.com/u/${h}` };
      }
      if (looksLikeUrlOrDomain) {
        return { valid: false, platform: canonPlat, error: 'Only reddit.com/u/... profile links or u/usernames are allowed in the Reddit field.' };
      }
      const h = val.replace(/^@+/, '');
      if (!/^[A-Za-z0-9_-]{3,20}$/.test(h)) {
        return { valid: false, platform: canonPlat, error: 'Invalid Reddit username (use 3–20 letters, numbers, hyphens, or underscores).' };
      }
      return { valid: true, platform: canonPlat, label: PLATFORM_LABELS[canonPlat], handle: `u/${h}`, url: `https://reddit.com/u/${h}` };
    }

    return { valid: false, platform: canonPlat, error: 'Invalid social input.' };
  }

  function inferPlatformFromUrl(raw) {
    const s = String(raw || '').toLowerCase();
    if (s.includes('instagram.com')) return 'Instagram';
    if (s.includes('facebook.com') || s.includes('fb.com')) return 'Facebook';
    if (s.includes('x.com') || s.includes('twitter.com')) return 'X';
    if (s.includes('youtube.com')) return 'YouTube';
    if (s.includes('linkedin.com')) return 'LinkedIn';
    if (s.includes('reddit.com')) return 'Reddit';
    return '';
  }

  function parseProfilesFromPair(platformCsv, linkPipeStr) {
    const plats = String(platformCsv || '').split(',').map(s => canonicalPlatform(s)).filter(Boolean);
    const links = String(linkPipeStr || '').split('|').map(s => s.trim()).filter(Boolean);
    const out = [];
    const seen = new Set();
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      const guessedPlat = inferPlatformFromUrl(link) || plats[i] || plats[0] || 'Instagram';
      const res = validateAndFormat(guessedPlat, link);
      if (res.valid && !seen.has(res.platform)) {
        seen.add(res.platform);
        out.push({ platform: res.platform, label: res.label, handle: res.handle, url: res.url });
      }
    }
    return out;
  }

  function readVault() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeVault(vault) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(vault));
    } catch (_) {}
  }

  function saveForUser(username, rawProfiles) {
    const key = normUserKey(username);
    if (!key) return null;
    const list = Array.isArray(rawProfiles) ? rawProfiles : (rawProfiles ? [rawProfiles] : []);
    const validated = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item) continue;
      const plat = canonicalPlatform(item.platform || inferPlatformFromUrl(item.url || item.handle));
      const candidate = item.url || item.handle || '';
      if (!plat || !candidate) continue;
      const res = validateAndFormat(plat, candidate);
      if (res.valid) {
        validated.push({ platform: res.platform, label: res.label, handle: res.handle, url: res.url });
      }
    }
    if (validated.length === 0) return null;

    const vault = readVault();
    const existing = vault[key] && Array.isArray(vault[key].profiles) ? vault[key].profiles : [];
    const mergedMap = new Map();
    existing.forEach(p => { if (p && p.platform) mergedMap.set(p.platform, p); });
    validated.forEach(p => { mergedMap.set(p.platform, p); });

    const ordered = Array.from(mergedMap.values()).sort(
      (a, b) => PLATFORM_ORDER.indexOf(a.platform) - PLATFORM_ORDER.indexOf(b.platform)
    );
    const record = {
      username: key,
      updatedAt: new Date().toISOString(),
      primaryPlatform: validated[0].platform,
      profiles: ordered
    };
    vault[key] = record;
    writeVault(vault);
    return record;
  }

  function getForUser(username) {
    const key = normUserKey(username);
    if (!key) return null;
    const vault = readVault();
    const rec = vault[key];
    if (!rec || !Array.isArray(rec.profiles) || rec.profiles.length === 0) return null;
    return rec;
  }

  function clearForUser(username) {
    const key = normUserKey(username);
    if (!key) return;
    const vault = readVault();
    if (vault[key]) {
      delete vault[key];
      writeVault(vault);
    }
  }

  function hydrateFromLeaderboardRows(username, rows) {
    const key = normUserKey(username);
    if (!key || !Array.isArray(rows) || rows.length === 0) return getForUser(key);
    const existing = getForUser(key);
    if (existing && existing.profiles.length > 0) return existing;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r) continue;
      const rowUser = normUserKey(r.username || r.player_name || '');
      if (rowUser !== key) continue;
      const parsed = parseProfilesFromPair(r.social_platform || '', r.social_link || r.social_handle || '');
      if (parsed.length > 0) {
        return saveForUser(key, parsed);
      }
    }
    return null;
  }

  const CANONICAL_WEBHOOK = 'https://api.abhikism.com/';

  function isLocalhostSocialEnv() {
    try {
      const h = String(root.location && root.location.hostname || '').toLowerCase();
      return ['localhost', '127.0.0.1', '[::1]'].includes(h);
    } catch (_) {
      return false;
    }
  }

  async function hydrateFromCloud(username, webhookUrl, sessionToken) {
    const key = normUserKey(username);
    if (!key) return null;
    const local = getForUser(key);
    if (local && local.profiles.length > 0) return local;
    const safeUrl = isLocalhostSocialEnv() ? String(webhookUrl || CANONICAL_WEBHOOK).trim() : CANONICAL_WEBHOOK;
    if (!safeUrl || !safeUrl.startsWith('https://')) return null;
    try {
      let tok = String(sessionToken || '').trim();
      if (!tok) {
        try {
          const sRaw = sessionStorage.getItem('abhikism_dbg_active_session') || localStorage.getItem('abhikism_dbg_active_session');
          const sObj = sRaw ? JSON.parse(sRaw) : null;
          if (sObj && sObj.session_token) tok = String(sObj.session_token).trim();
        } catch (_) {}
      }
      const isCf = safeUrl.startsWith('https://api.abhikism.com/');
      if (tok || isCf) {
        const bodyObj = { action: 'leaderboard', game_id: 'all', username: key, dry_run: true };
        if (tok) bodyObj.session_token = tok;
        const pr = await fetch(safeUrl, {
          method: 'POST',
          credentials: isCf ? 'include' : 'omit',
          headers: { 'Content-Type': isCf ? 'application/json' : 'text/plain;charset=utf-8' },
          body: JSON.stringify(bodyObj)
        });
        const pd = await pr.json().catch(() => null);
        if (pd && Array.isArray(pd.leaderboard)) {
          return hydrateFromLeaderboardRows(key, pd.leaderboard);
        }
        if (pd && pd.status === 'AUTH_REQUIRED') return null;
        if (isCf) return null;
      }
      // Fallback for GAS v5.5 before v5.6 deploy (v5.5 answers dry_run:true without leaderboard array)
      const url = `${safeUrl}?game_id=all&username=${encodeURIComponent(key)}`;
      const res = await fetch(url);
      const data = await res.json().catch(() => null);
      const rows = (data && Array.isArray(data.leaderboard)) ? data.leaderboard : [];
      return hydrateFromLeaderboardRows(key, rows);
    } catch (_) {
      return null;
    }
  }

  root.ABHIKISM_SOCIAL = {
    version: VERSION,
    VERSION: VERSION,
    STORAGE_KEY: STORAGE_KEY,
    PLATFORM_ORDER: PLATFORM_ORDER,
    PLATFORM_LABELS: PLATFORM_LABELS,
    canonicalPlatform: canonicalPlatform,
    validateAndFormat: validateAndFormat,
    parseProfilesFromPair: parseProfilesFromPair,
    saveForUser: saveForUser,
    getForUser: getForUser,
    clearForUser: clearForUser,
    hydrateFromLeaderboardRows: hydrateFromLeaderboardRows,
    hydrateFromCloud: hydrateFromCloud
  };
})(typeof window !== 'undefined' ? window : globalThis);
