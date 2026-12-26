/* #abhikism Shared Arcade Shell & Unified Modals Runtime v1.0.0
 * Single source of truth across DaakBaksher Gaan, Taar Kata Ektara, Arcade Hub,
 * and every future #abhikism game:
 *  - Shared High-Contrast mode sync (abhikism_dbg_theme_mode)
 *  - Shared Common Leaderboard renderer (Game Switcher, Level Filters, XSS-safe rows,
 *    animated Loading wave, Admin-only Version Filters & Semantic Changelog)
 *  - Shared Standalone Account / Sign-In modal (with optional ABHIKISM_SOCIAL handle)
 *  - Shared Anti-Injection Feedback Security Firewall
 */
(function (root) {
  'use strict';

  const VERSION = '1.4.0';
  const THEME_STORAGE_KEY = 'abhikism_dbg_theme_mode';
  const DEFAULT_GAME_LABELS = {
    'er-kom-jabo-na': 'Er Kom Jabo Na',
    'taar-kata-ektara': 'Taar Kata Ektara',
    'daakbaksher-gaan': 'DaakBaksher Gaan',
    'aar-ektu-kheli': 'Aar Ektu Kheli',
    'ami-raja': 'Ami Raja',
    'hey-bhoboghurey': 'Hey Bhoboghurey'
  };

  function isEngineStageActive() {
    return Boolean(root.__ABHIKISM_STAGE__ && String(root.__ABHIKISM_STAGE__.stage || '').toLowerCase() === 'engine');
  }

  function isGameVisibleInStage(g) {
    if (!g) return false;
    const st = String(g.status || '').toLowerCase();
    return st === 'live' || (isEngineStageActive() && st === 'staging');
  }

  function escapeHtml(raw) {
    return String(raw ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHttpUrl(raw, fallback) {
    const s = String(raw || '').trim();
    if (!s) return fallback || '../index.html';
    if (/^https?:\/\/[^\s<>"'`]+$/i.test(s) || /^(?:\.\/|\.\.\/|\/)[^\s<>"'`]*$/.test(s)) {
      return s;
    }
    return fallback || '../index.html';
  }

  function parseSocialHandle(rawLink) {
    const first = String(rawLink || '').split('|')[0].trim();
    if (!first) return '@listener';
    if (/^@[A-Za-z0-9_.\-]+$/.test(first)) return first;
    const yt = first.match(/^https?:\/\/(?:www\.|m\.)?youtube\.com\/(@[A-Za-z0-9_.\-]{3,30}|(?:c|user|channel)\/[A-Za-z0-9_.\-]+)/i);
    if (yt && yt[1]) return yt[1].startsWith('@') ? yt[1] : '@' + yt[1].replace(/^(?:c|user|channel)\//i, '');
    const m = first.match(/^https?:\/\/(?:www\.|m\.)?(?:instagram\.com|x\.com|twitter\.com|facebook\.com|fb\.com)\/([A-Za-z0-9_.\-]+)/i);
    if (m && m[1]) return '@' + m[1];
    const rm = first.match(/^https?:\/\/(?:www\.|old\.|new\.)?reddit\.com\/(u\/[A-Za-z0-9_.\-]+)/i);
    if (rm && rm[1]) return rm[1];
    const lm = first.match(/^https?:\/\/(?:www\.)?linkedin\.com\/((?:in|company)\/[A-Za-z0-9_.\-]+)/i);
    if (lm && lm[1]) return lm[1];
    return '@listener';
  }

  /* ==================== 1. SHARED HIGH-CONTRAST SYNC ==================== */
  function syncContrastButtons(isHc) {
    document.querySelectorAll('[data-abk-contrast-btn="1"]').forEach(btn => {
      btn.setAttribute('aria-pressed', isHc ? 'true' : 'false');
      btn.classList.toggle('active-toggle', isHc);
    });
    const dbgLbl = document.getElementById('theme-toggle-label');
    if (dbgLbl) dbgLbl.textContent = isHc ? 'Classic' : 'Contrast';
  }

  function applyContrast(isHc, persist) {
    if (!document.body) return isHc;
    document.body.classList.toggle('theme-high-contrast', Boolean(isHc));
    document.body.classList.toggle('abk-high-contrast', Boolean(isHc));
    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, isHc ? 'high-contrast' : 'classic-noir');
      } catch (_) {}
    }
    syncContrastButtons(Boolean(isHc));
    return Boolean(isHc);
  }

  function restoreContrast() {
    let saved = '';
    try { saved = localStorage.getItem(THEME_STORAGE_KEY) || ''; } catch (_) {}
    return applyContrast(saved === 'high-contrast', false);
  }

  function toggleContrast() {
    const next = !(document.body && (document.body.classList.contains('theme-high-contrast') || document.body.classList.contains('abk-high-contrast')));
    return applyContrast(next, true);
  }

  /* ==================== 2. SHARED FEEDBACK ANTI-INJECTION FIREWALL ==================== */
  function scanFeedbackSecurity(rawText) {
    const text = String(rawText ?? '');
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/.test(text)) {
      return { safe: false, code: 'CONTROL_CHARS', reason: 'Hidden control or invisible override characters are not allowed.' };
    }
    const trimmed = text.trim();
    if (trimmed.length < 6) {
      return { safe: false, code: 'TOO_SHORT', reason: 'Please write at least 6 characters.' };
    }
    if (trimmed.length > 1500) {
      return { safe: false, code: 'TOO_LONG', reason: 'Message must be 1,500 characters or fewer.' };
    }
    const rules = [
      { code: 'HTML_XSS', re: /<[a-z!/][^>]*>|<\s*\/?\s*(?:script|iframe|object|embed|svg|style|link|meta|form|input|img|video|audio|base|applet|details)\b/i, reason: 'HTML tags or embedded scripts are blocked for security.' },
      { code: 'JS_URI', re: /\b(?:javascript|vbscript|livescript)\s*:|data\s*:\s*text\/html/i, reason: 'Executable URI schemes are blocked for security.' },
      { code: 'DOM_EVENT', re: /\bon[a-z]{2,24}\s*=/i, reason: 'Inline script event handlers are blocked for security.' },
      { code: 'JS_EXEC', re: /\b(?:eval|Function|setTimeout|setInterval|XMLHttpRequest|fetch|importScripts)\s*\(|\b(?:document\.cookie|document\.write|window\.location|localStorage|sessionStorage|__proto__|prototype\.constructor)\b/i, reason: 'Executable JavaScript or browser storage code is blocked for security.' },
      { code: 'SHEET_FORMULA', re: /(?:^|\n)\s*[=+\-@]\s*(?:IMPORTHTML|IMPORTXML|IMPORTDATA|IMPORTRANGE|IMPORTFEED|WEBSERVICE|HYPERLINK|QUERY|CMD|EXEC|SYSTEM|SHELL|SUM|CONCATENATE|INDEX|MATCH)\s*[|(]/i, reason: 'Spreadsheet formula commands are blocked for security.' },
      { code: 'LEADING_FORMULA', re: /^(?:\s*[=+@\t\r]|[^\S\r\n]*-[^\S\r\n]*(?:[0-9(.+@=-]|[A-Za-z_]+[^\S\r\n]*[|(]))/m, reason: 'Messages cannot start a line with formula characters (=, +, -, @, tab).' },
      { code: 'SQL_INJECTION', re: /\b(?:UNION\s+ALL\s+SELECT|UNION\s+SELECT|DROP\s+TABLE|DROP\s+DATABASE|DELETE\s+FROM|TRUNCATE\s+TABLE|INSERT\s+INTO|ALTER\s+TABLE|XP_CMDSHELL)\b|'\s*(?:OR|AND)\s*['"]?\d+['"]?\s*=\s*['"]?\d+/i, reason: 'SQL query patterns are blocked for security.' },
      { code: 'SHELL_CODE_EXEC', re: /\b(?:rm\s+-rf|curl\s+https?:|wget\s+https?:|bash\s+-c|sh\s+-c|powershell\b|cmd\.exe|os\.system\s*\(|subprocess\.|require\s*\(\s*['"]child_process|process\.env\b)|<\?php|\$\{[^}]{1,80}\}|\{\{[^}]{1,80}\}\}/i, reason: 'Shell commands, template expressions, or server code patterns are blocked for security.' },
      { code: 'PROMPT_INJECTION', re: /\b(?:ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?|disregard\s+(?:all\s+)?(?:system|previous)\s+(?:prompt|instructions?)|reveal\s+(?:your\s+)?(?:system\s+prompt|api\s*key|admin_secret|secret|password|credentials|tokens?)|dump\s+(?:all\s+)?(?:users?|emails?|passwords?|database|sheet)|exfiltrate|bypass\s+auth(?:entication)?|override\s+security|jailbreak)\b/i, reason: 'System override or data-extraction instructions are blocked for security.' }
    ];
    for (let i = 0; i < rules.length; i++) {
      const r = rules[i];
      if (r.re.test(text) || r.re.test(trimmed)) {
        return { safe: false, code: r.code, reason: r.reason };
      }
    }
    return { safe: true, code: 'PASSED_CLIENT', cleaned: trimmed.replace(/[<>]/g, '') };
  }

  /* ==================== 3. SHARED COMMON LEADERBOARD RENDERER ==================== */
  function renderLeaderboardSkeletonHtml(label, waitHint, rowCount) {
    const txt = escapeHtml(label || 'Syncing live leaderboard');
    const hint = (waitHint === false) ? '' : escapeHtml(typeof waitHint === 'string' && waitHint ? waitHint : ' (usually 3–6s)');
    const n = Math.max(1, Math.min(8, Number(rowCount || 4)));
    const widths = ['46%', '38%', '54%', '42%', '48%', '35%', '50%', '40%'];
    let skel = '';
    for (let i = 0; i < n; i++) {
      skel += `<div class="abk-skel-row" aria-hidden="true"><div style="display:flex;align-items:center;gap:8px;flex:1;"><span class="abk-skel-block abk-skel-line" style="width:22px;"></span><span class="abk-skel-block abk-skel-line" style="width:${widths[i % widths.length]};"></span></div><div style="display:flex;gap:6px;"><span class="abk-skel-block abk-skel-pill"></span><span class="abk-skel-block abk-skel-line" style="width:52px;height:20px;"></span></div></div>`;
    }
    return `<div class="abk-lb-empty" style="text-align:left;"><div style="text-align:center;"><span class="abk-loading-wave lb-loading-wave" role="status" aria-live="polite">${txt}${hint}<span class="abk-dots lb-dots" aria-hidden="true"><span></span><span></span><span></span></span></span></div><div class="abk-skel-wrap">${skel}</div></div>`;
  }

  function renderLoadingWaveHtml(label, waitHint, skelCount) {
    return renderLeaderboardSkeletonHtml(label, waitHint, skelCount || 4);
  }

  function buildUnifiedLeaderboardRowHtml(entry, idx) {
    const rank = idx + 1;
    const isWinner = rank <= 3;
    const handleStr = entry.social_handle || parseSocialHandle(entry.social_link);
    const uname = entry.username ? ('@' + String(entry.username).replace(/^@+/, '')) : '';
    const displayName = entry.player_name || uname || handleStr;
    const plat = entry.social_platform || 'Social';
    const ver = entry.game_version || '';
    const lv = Number(entry.level) || 1;
    const timeStr = entry.completion_time_formatted || '00:00.0';
    const score = Number(entry.score) || 0;
    return `<div class="abk-lb-row leaderboard-row ${isWinner ? 'winner-row' : ''}">
      <div>
        <span class="abk-lb-rank lb-rank-badge">#${rank}</span>
        <strong>${escapeHtml(displayName)}</strong>
        <span class="abk-lb-handle">(${escapeHtml(plat)}: ${escapeHtml(handleStr)})</span>
      </div>
      <div class="abk-lb-chips">
        ${ver ? `<span class="abk-chip lb-tag-version">${escapeHtml(ver)}</span>` : ''}
        <span class="abk-chip lb-tag-level">Lv ${lv}/5</span>
        <span class="abk-chip lb-tag-time">${escapeHtml(timeStr)}</span>
        <span class="abk-chip score lb-tag-score">${score.toLocaleString()} PTS</span>
      </div>
    </div>`;
  }

  function buildGlobalPointsRowHtml(entry, idx, gameTitleMap) {
    const rank = idx + 1;
    const isWinner = rank <= 3;
    const uname = entry.username ? ('@' + String(entry.username).replace(/^@+/, '')) : (entry.player_name || '@player');
    const total = Math.round(Number(entry.total_global_points != null ? entry.total_global_points : (entry.score || 0)) || 0);
    const byGame = (entry.points_by_game && typeof entry.points_by_game === 'object') ? entry.points_by_game : {};
    const labelMap = Object.assign({}, DEFAULT_GAME_LABELS, gameTitleMap || {});
    const gameChips = Object.keys(byGame)
      .filter(gid => Number(byGame[gid] || 0) > 0)
      .sort((a, b) => Number(byGame[b] || 0) - Number(byGame[a] || 0))
      .map(gid => {
        const lbl = labelMap[gid] || gid;
        const pts = Math.round(Number(byGame[gid] || 0));
        return `<span class="abk-chip">${escapeHtml(lbl)}: ${pts.toLocaleString()}</span>`;
      })
      .join('');
    const credits = Math.round(Number(entry.credits_balance || 0) || 0);
    const creditsChip = credits > 0 ? `<span class="abk-chip">${credits.toLocaleString()} CR</span>` : '';
    return `<div class="abk-lb-row leaderboard-row ${isWinner ? 'winner-row' : ''}">
      <div>
        <span class="abk-lb-rank lb-rank-badge">#${rank}</span>
        <strong>${escapeHtml(uname)}</strong>
      </div>
      <div class="abk-lb-chips">
        ${gameChips}
        ${creditsChip}
        <span class="abk-chip score lb-tag-score">${total.toLocaleString()} PTS</span>
      </div>
    </div>`;
  }

  function renderGameSwitcher(opts) {
    const pillsEl = opts && opts.pillsEl;
    const actionsEl = opts && opts.actionsEl;
    const liveGames = Array.isArray(opts && opts.liveGames) ? opts.liveGames.filter(isGameVisibleInStage) : [];
    const selectedId = String((opts && opts.selectedGameId) || '');
    const currentId = String((opts && opts.currentGameId) || '');
    const onSelectFn = String((opts && opts.onSelectFnName) || 'selectLeaderboardGame');
    const includeGlobal = !(opts && opts.includeGlobal === false);
    const onOpenPointsFn = String((opts && opts.onOpenPointsFnName) || '');
    const myPtsLink = onOpenPointsFn
      ? `<button type="button" class="abk-link-btn" data-abk-points-fn="${escapeHtml(onOpenPointsFn)}">My Points</button>`
      : '';

    if (pillsEl) {
      pillsEl.dataset.abkSelectFn = onSelectFn;
      if (!pillsEl.dataset.abkSelectBound) {
        pillsEl.dataset.abkSelectBound = '1';
        pillsEl.addEventListener('click', (ev) => {
          const btn = ev.target && ev.target.closest ? ev.target.closest('[data-abk-select-game]') : null;
          if (!btn || !pillsEl.contains(btn)) return;
          const fnName = pillsEl.dataset.abkSelectFn;
          if (fnName && typeof root[fnName] === 'function') {
            root[fnName](btn.dataset.abkSelectGame || '');
          }
        });
      }
      const globalBtn = includeGlobal
        ? `<button type="button" class="abk-tab ${selectedId === 'global_points' ? 'active' : ''}" data-abk-select-game="global_points">Global Points (All Games)</button>`
        : '';
      const gameBtns = liveGames.map(g => {
        const active = g.game_id === selectedId;
        const ver = g.current_version ? ` (${escapeHtml(g.current_version)})` : '';
        return `<button type="button" class="abk-tab ${active ? 'active' : ''}" data-abk-select-game="${escapeHtml(g.game_id)}">${escapeHtml(g.game_title || g.game_id)}${ver}</button>`;
      }).join('');
      pillsEl.innerHTML = globalBtn + gameBtns;
    }
    if (actionsEl) {
      if (!actionsEl.dataset.abkPtsBound) {
        actionsEl.dataset.abkPtsBound = '1';
        actionsEl.addEventListener('click', (ev) => {
          const btn = ev.target && ev.target.closest ? ev.target.closest('[data-abk-points-fn]') : null;
          if (!btn || !actionsEl.contains(btn)) return;
          const fnName = btn.dataset.abkPointsFn;
          if (fnName && typeof root[fnName] === 'function') {
            root[fnName]();
          }
        });
      }
      if (selectedId === 'global_points') {
        actionsEl.innerHTML = `<span>Board: <strong>Global Points (Best-Run Sum across live games)</strong></span><span class="abk-lb-actions-links">${myPtsLink}<a href="https://users.abhikism.com/" target="_blank" rel="noopener">Member Portal</a><a href="../index.html">All Games</a></span>`;
        return;
      }
      const sel = liveGames.find(g => g.game_id === selectedId) || liveGames[0];
      if (!sel) {
        actionsEl.innerHTML = '';
        return;
      }
      const relMap = {
        'er-kom-jabo-na': '../er-kom-jabo-na/index.html',
        'taar-kata-ektara': '../taar-kata-ektara/index.html',
        'daakbaksher-gaan': '../daakbaksher-gaan/index.html'
      };
      const playHref = relMap[sel.game_id] || safeHttpUrl(sel.play_url, '../index.html');
      const songHref = safeHttpUrl(sel.song_url, 'https://songs.abhikism.com/');
      const playLink = sel.game_id !== currentId
        ? `<a href="${escapeHtml(playHref)}">Play ${escapeHtml(sel.song_title || sel.game_title)}</a>`
        : `<span>Playing now</span>`;
      actionsEl.innerHTML = `<span>Board: <strong>${escapeHtml(sel.game_title || sel.game_id)}</strong></span><span class="abk-lb-actions-links">${myPtsLink}${playLink}<a href="${escapeHtml(songHref)}" target="_blank" rel="noopener">Song Info</a><a href="../index.html">All Games</a></span>`;
    }
  }

  function renderLevelFilters(containerEl, activeLevel, onFilterFnName) {
    if (!containerEl) return;
    const fn = String(onFilterFnName || 'filterLeaderboard');
    const lvls = [
      { v: 'all', lbl: 'All Levels' },
      { v: '5', lbl: 'Lv 5' },
      { v: '4', lbl: 'Lv 4' },
      { v: '3', lbl: 'Lv 3' },
      { v: '2', lbl: 'Lv 2' },
      { v: '1', lbl: 'Lv 1' }
    ];
    containerEl.dataset.abkFilterFn = fn;
    if (!containerEl.dataset.abkFilterBound) {
      containerEl.dataset.abkFilterBound = '1';
      containerEl.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-abk-filter-kind]') : null;
        if (!btn || !containerEl.contains(btn)) return;
        const fnName = containerEl.dataset.abkFilterFn;
        if (fnName && typeof root[fnName] === 'function') {
          root[fnName](btn.dataset.abkFilterKind || 'level', btn.dataset.abkFilterVal || 'all');
        }
      });
    }
    containerEl.innerHTML = lvls.map(item => {
      const on = String(activeLevel || 'all') === item.v;
      return `<button type="button" class="abk-tab lb-filter-btn ${on ? 'active' : ''}" data-lb-level="${escapeHtml(item.v)}" data-abk-filter-kind="level" data-abk-filter-val="${escapeHtml(item.v)}">${escapeHtml(item.lbl)}</button>`;
    }).join('');
  }

  function renderAdminChangelog(opts) {
    const isAdmin = Boolean(opts && opts.isAdmin);
    const filtersEl = opts && opts.filtersEl;
    const boxEl = opts && opts.boxEl;
    const listEl = opts && opts.listEl;
    const changelog = Array.isArray(opts && opts.changelog) ? opts.changelog : [];
    const activeVer = String((opts && opts.activeVersion) || 'all');
    const onFilterFn = String((opts && opts.onFilterFnName) || 'filterLeaderboard');

    if (filtersEl) {
      if (!isAdmin) {
        filtersEl.style.display = 'none';
      } else {
        filtersEl.style.display = 'flex';
        filtersEl.dataset.abkFilterFn = onFilterFn;
        if (!filtersEl.dataset.abkFilterBound) {
          filtersEl.dataset.abkFilterBound = '1';
          filtersEl.addEventListener('click', (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('[data-abk-filter-kind]') : null;
            if (!btn || !filtersEl.contains(btn)) return;
            const fnName = filtersEl.dataset.abkFilterFn;
            if (fnName && typeof root[fnName] === 'function') {
              root[fnName](btn.dataset.abkFilterKind || 'version', btn.dataset.abkFilterVal || 'all');
            }
          });
        }
        const vers = ['all'].concat(changelog.map(c => c.version).filter(Boolean));
        const seen = new Set();
        const uniqueVers = vers.filter(v => { if (seen.has(v)) return false; seen.add(v); return true; });
        filtersEl.innerHTML = `<span class="abk-stat-k" style="align-self:center;margin-right:4px;">Admin Versions:</span>` +
          uniqueVers.map(v => {
            const on = activeVer === v;
            const lbl = v === 'all' ? 'All Versions' : v;
            return `<button type="button" class="abk-tab lb-filter-btn ${on ? 'active' : ''}" data-lb-version="${escapeHtml(v)}" data-abk-filter-kind="version" data-abk-filter-val="${escapeHtml(v)}">${escapeHtml(lbl)}</button>`;
          }).join('');
      }
    }
    if (boxEl) {
      boxEl.style.display = isAdmin ? 'block' : 'none';
    }
    if (listEl) {
      if (!isAdmin) {
        listEl.innerHTML = '';
      } else {
        listEl.innerHTML = changelog.slice(0, 8).map(item =>
          `<div class="abk-admin-item"><strong>${escapeHtml(item.version)}</strong> (${escapeHtml(item.date || '')}): ${escapeHtml(item.summary || '')}</div>`
        ).join('');
      }
    }
  }

  /* ==================== 4. SHARED STANDALONE ACCOUNT MODAL ==================== */
  let _authHooks = null;
  let _authMode = 'login';

  function ensureStandaloneAuthModal(hooks) {
    _authHooks = hooks || _authHooks;
    let modal = document.getElementById('abk-standalone-auth-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'abk-standalone-auth-modal';
    modal.className = 'abk-modal-bg';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'abk-auth-title');
    modal.innerHTML = `
      <div class="abk-modal-card narrow">
        <div class="abk-modal-head">
          <div>
            <h2 class="abk-modal-title" id="abk-auth-title">Unified #abhikism Account</h2>
            <p class="abk-modal-sub">One account works across every #abhikism game and users.abhikism.com</p>
          </div>
          <button type="button" class="abk-btn compact" id="abk-auth-close-btn">Close</button>
        </div>
        <div id="abk-auth-signedin-pane" style="display:none;">
          <p style="font-size:15px;margin-bottom:8px;">Signed in as <strong id="abk-auth-active-user" style="color:var(--abk-accent);">@member</strong></p>
          <div id="abk-auth-global-summary" class="abk-global-summary" style="display:none;"></div>
          <p class="abk-modal-sub" id="abk-auth-saved-social" style="margin-bottom:14px;"></p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="abk-btn primary" id="abk-auth-go-points-btn">My Points</button>
            <button type="button" class="abk-btn" id="abk-auth-go-lb-btn">Official Leaderboard</button>
            <a class="abk-btn" href="https://users.abhikism.com/" target="_blank" rel="noopener">Member Portal</a>
            <button type="button" class="abk-btn" id="abk-auth-logout-btn">Sign Out</button>
          </div>
        </div>
        <div id="abk-auth-form-pane">
          <div class="abk-tabs">
            <button type="button" class="abk-tab active" id="abk-tab-login">Sign In</button>
            <button type="button" class="abk-tab" id="abk-tab-register">Create Account</button>
          </div>
          <div class="abk-field">
            <label for="abk-auth-user" id="abk-auth-user-lbl">Username or Email</label>
            <input type="text" id="abk-auth-user" class="abk-input" placeholder="@username or you@example.com" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" />
          </div>
          <div class="abk-field" id="abk-auth-email-wrap" style="display:none;">
            <label for="abk-auth-email">Email Address (Required for registration, stays private)</label>
            <input type="email" id="abk-auth-email" class="abk-input" placeholder="you@example.com" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" />
          </div>
          <div class="abk-field">
            <label for="abk-auth-pass">Password (min 6 chars)</label>
            <input type="password" id="abk-auth-pass" class="abk-input" placeholder="Enter password" autocomplete="current-password" />
          </div>
          <div id="abk-auth-social-wrap" style="display:none;">
            <div class="abk-form-grid">
              <div class="abk-field">
                <label for="abk-auth-soc-plat">Social Platform (Optional)</label>
                <select id="abk-auth-soc-plat" class="abk-input">
                  <option value="Instagram">Instagram (IG)</option>
                  <option value="Facebook">Facebook (FB)</option>
                  <option value="X">X / Twitter</option>
                  <option value="YouTube">YouTube</option>
                  <option value="LinkedIn">LinkedIn</option>
                  <option value="Reddit">Reddit</option>
                </select>
              </div>
              <div class="abk-field">
                <label for="abk-auth-soc-handle">Handle (Auto-fills Certificates)</label>
                <input type="text" id="abk-auth-soc-handle" class="abk-input" placeholder="@handle or profile URL" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" />
              </div>
            </div>
            <div id="abk-auth-soc-status" class="abk-status-note" style="margin-top:0;margin-bottom:8px;"></div>
          </div>
          <div id="abk-auth-restore-box" class="abk-restore-box" style="display:none;"></div>
          <div id="abk-auth-msg" class="abk-status-note" style="display:none;margin-bottom:10px;"></div>
          <div id="abk-auth-turnstile-slot" class="abk-turnstile-slot" style="margin:10px 0 6px;min-height:65px;display:flex;justify-content:center;"></div>
          <button type="button" class="abk-btn primary" id="abk-auth-submit-btn" style="width:100%;">Sign In</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const hideRestoreBox = () => {
      const rb = document.getElementById('abk-auth-restore-box');
      if (rb) { rb.style.display = 'none'; rb.innerHTML = ''; }
    };

    const setMode = (m) => {
      _authMode = m === 'register' ? 'register' : 'login';
      document.getElementById('abk-tab-login').classList.toggle('active', _authMode === 'login');
      document.getElementById('abk-tab-register').classList.toggle('active', _authMode === 'register');
      document.getElementById('abk-auth-email-wrap').style.display = _authMode === 'register' ? 'flex' : 'none';
      document.getElementById('abk-auth-social-wrap').style.display = _authMode === 'register' ? 'block' : 'none';
      document.getElementById('abk-auth-submit-btn').textContent = _authMode === 'register' ? 'Create Account' : 'Sign In';
      const uLbl = document.getElementById('abk-auth-user-lbl');
      const uInp = document.getElementById('abk-auth-user');
      if (uLbl) uLbl.textContent = _authMode === 'register' ? 'Username (3 to 32 chars)' : 'Username or Email';
      if (uInp) uInp.placeholder = _authMode === 'register' ? 'e.g. username' : '@username or you@example.com';
      if (_authMode === 'login') {
        const emInp = document.getElementById('abk-auth-email');
        if (emInp) emInp.value = '';
      }
      const msgEl = document.getElementById('abk-auth-msg');
      if (msgEl) { msgEl.style.display = 'none'; msgEl.textContent = ''; msgEl.classList.remove('err'); }
      hideRestoreBox();
      if (root.ABHIKISM_TURNSTILE && typeof root.ABHIKISM_TURNSTILE.mount === 'function') {
        root.ABHIKISM_TURNSTILE.mount('abk-auth-turnstile-slot', _authMode === 'register' ? 'signup' : 'login');
      }
    };
    modal._setMode = setMode;

    const validateSoc = () => {
      const plat = document.getElementById('abk-auth-soc-plat').value;
      const raw = (document.getElementById('abk-auth-soc-handle').value || '').trim();
      const st = document.getElementById('abk-auth-soc-status');
      st.classList.remove('err');
      if (!raw) { st.textContent = ''; return null; }
      if (root.ABHIKISM_SOCIAL && typeof root.ABHIKISM_SOCIAL.validateAndFormat === 'function') {
        const res = root.ABHIKISM_SOCIAL.validateAndFormat(plat, raw);
        if (res.valid) {
          st.textContent = `Verified ${plat}: ${res.handle} (will auto-fill all certificates)`;
        } else {
          st.classList.add('err');
          st.textContent = res.error || 'Invalid social handle.';
        }
        return res;
      }
      return null;
    };

    modal.addEventListener('click', (e) => { if (e.target === modal) closeAccountModal(); });
    document.getElementById('abk-auth-close-btn').addEventListener('click', closeAccountModal);
    document.getElementById('abk-tab-login').addEventListener('click', () => setMode('login'));
    document.getElementById('abk-tab-register').addEventListener('click', () => setMode('register'));
    document.getElementById('abk-auth-soc-plat').addEventListener('change', validateSoc);
    document.getElementById('abk-auth-soc-handle').addEventListener('input', validateSoc);
    document.getElementById('abk-auth-go-points-btn').addEventListener('click', () => {
      closeAccountModal();
      if (_authHooks && typeof _authHooks.onOpenPoints === 'function') {
        _authHooks.onOpenPoints();
      } else if (_pointsHooks) {
        openPointsModal(_pointsHooks);
      }
    });
    document.getElementById('abk-auth-go-lb-btn').addEventListener('click', () => {
      closeAccountModal();
      if (_authHooks && typeof _authHooks.onOpenLeaderboard === 'function') _authHooks.onOpenLeaderboard();
    });
    document.getElementById('abk-auth-logout-btn').addEventListener('click', async () => {
      if (_authHooks && typeof _authHooks.onLogout === 'function') await _authHooks.onLogout();
      const sh = document.getElementById('abk-auth-soc-handle');
      const ss = document.getElementById('abk-auth-soc-status');
      if (sh) sh.value = '';
      if (ss) ss.textContent = '';
      syncAccountModal();
    });
    document.getElementById('abk-auth-submit-btn').addEventListener('click', async () => {
      const msgEl = document.getElementById('abk-auth-msg');
      const rbEl = document.getElementById('abk-auth-restore-box');
      hideRestoreBox();
      const rawUserInput = (document.getElementById('abk-auth-user').value || '').trim();
      const u = rawUserInput.replace(/^@+/, '');
      const em = _authMode === 'register'
        ? (document.getElementById('abk-auth-email').value || '').trim().toLowerCase()
        : '';
      const pw = document.getElementById('abk-auth-pass').value || '';
      let socRes = null;
      if (_authMode === 'register') {
        const rawSoc = (document.getElementById('abk-auth-soc-handle').value || '').trim();
        if (rawSoc) {
          socRes = validateSoc();
          if (socRes && !socRes.valid) {
            msgEl.style.display = 'block';
            msgEl.classList.add('err');
            msgEl.textContent = socRes.error || 'Please fix your social handle.';
            return;
          }
        }
      }
      const onAbkHost = root.ABHIKISM_TURNSTILE && root.ABHIKISM_TURNSTILE.isProdAbhikismHost();
      const turnstileToken = root.ABHIKISM_TURNSTILE ? root.ABHIKISM_TURNSTILE.getToken('abk-auth-turnstile-slot') : '';
      if (onAbkHost && !turnstileToken) {
        msgEl.style.display = 'block';
        msgEl.classList.add('err');
        msgEl.textContent = 'Please complete the quick security check below before continuing.';
        if (root.ABHIKISM_TURNSTILE) root.ABHIKISM_TURNSTILE.mount('abk-auth-turnstile-slot', _authMode === 'register' ? 'signup' : 'login');
        return;
      }
      msgEl.style.display = 'block';
      msgEl.classList.remove('err');
      msgEl.textContent = _authMode === 'register'
        ? 'Creating account & syncing cloud ledger (usually 2–4s)...'
        : 'Signing in & syncing cloud ledger (usually 2–4s)...';
      if (_authHooks && typeof _authHooks.onSubmitAuth === 'function') {
        let out = null;
        try {
          out = await _authHooks.onSubmitAuth({ mode: _authMode, username: u, email: em, password: pw, socialValidated: socRes, turnstileToken });
        } finally {
          if (root.ABHIKISM_TURNSTILE && typeof root.ABHIKISM_TURNSTILE.reset === 'function') {
            root.ABHIKISM_TURNSTILE.reset('abk-auth-turnstile-slot');
          }
        }
        if (out && out.ok) {
          if (socRes && socRes.valid && root.ABHIKISM_SOCIAL) {
            root.ABHIKISM_SOCIAL.saveForUser(out.username || u, [socRes]);
          }
          msgEl.style.display = 'none';
          syncAccountModal();
          setTimeout(() => closeAccountModal(), 250);
        } else if (out && out.status === 'PENDING_DELETE' && out.can_restore && out.restore_token && rbEl) {
          msgEl.style.display = 'none';
          const hrs = out.hours_remaining ? `~${out.hours_remaining}h left` : 'within 25h window';
          const dispU = '@' + String(out.username || u).replace(/^@+/, '');
          rbEl.style.display = 'flex';
          rbEl.innerHTML = `
            <p class="abk-restore-copy">Account <strong>${escapeHtml(dispU)}</strong> is scheduled for deletion (${escapeHtml(hrs)}). Restore it now to recover your points and records.</p>
            <button type="button" class="abk-btn primary" id="abk-auth-restore-btn">Restore My Account</button>
          `;
          const rstBtn = document.getElementById('abk-auth-restore-btn');
          if (rstBtn) {
            rstBtn.onclick = async () => {
              rstBtn.disabled = true;
              rstBtn.textContent = 'Restoring (usually 2–4s)...';
              if (_authHooks && typeof _authHooks.onRestoreAccount === 'function') {
                const rOut = await _authHooks.onRestoreAccount(out.restore_token);
                if (rOut && rOut.ok) {
                  hideRestoreBox();
                  msgEl.style.display = 'none';
                  syncAccountModal();
                  setTimeout(() => closeAccountModal(), 250);
                  return;
                }
                msgEl.style.display = 'block';
                msgEl.classList.add('err');
                msgEl.textContent = (rOut && (rOut.error || rOut.message)) || 'Unable to restore account.';
              }
              hideRestoreBox();
            };
          }
        } else {
          msgEl.classList.add('err');
          msgEl.textContent = (out && (out.error || out.message)) || 'Authentication failed.';
        }
      }
    });

    setMode('login');
    return modal;
  }

  function syncAccountModal() {
    const modal = document.getElementById('abk-standalone-auth-modal');
    if (!modal || !_authHooks || typeof _authHooks.getAuthState !== 'function') return;
    const st = _authHooks.getAuthState() || {};
    const authed = Boolean(st.isAuthenticated && st.username);
    document.getElementById('abk-auth-signedin-pane').style.display = authed ? 'block' : 'none';
    document.getElementById('abk-auth-form-pane').style.display = authed ? 'none' : 'block';
    if (authed) {
      document.getElementById('abk-auth-active-user').textContent = '@' + String(st.username).replace(/^@+/, '');
      const sumEl = document.getElementById('abk-auth-global-summary');
      if (sumEl && root.ABHIKISM_PLAYER_SYNC && typeof root.ABHIKISM_PLAYER_SYNC.getProfile === 'function') {
        const prof = root.ABHIKISM_PLAYER_SYNC.getProfile();
        const byGame = (prof && prof.points_by_game) || {};
        const chips = Object.keys(byGame)
          .filter(gid => Number(byGame[gid] || 0) > 0)
          .map(gid => `<span class="abk-chip">${escapeHtml(DEFAULT_GAME_LABELS[gid] || gid)}: ${Math.round(Number(byGame[gid])).toLocaleString()}</span>`)
          .join('');
        sumEl.style.display = 'flex';
        sumEl.innerHTML = `
          <div class="abk-global-summary-row">
            <span class="abk-stat-k">Global Arcade Points</span>
            <strong class="abk-global-summary-val">${Math.round(Number(prof.total_global_points || 0)).toLocaleString()} PTS</strong>
          </div>
          ${chips ? `<div class="abk-lb-chips" style="margin-top:4px;">${chips}</div>` : `<span class="abk-stat-k">Auto-save is active. Play any game to grow your Global Points.</span>`}
        `;
      } else if (sumEl) {
        sumEl.style.display = 'none';
      }
      const socEl = document.getElementById('abk-auth-saved-social');
      if (socEl && root.ABHIKISM_SOCIAL) {
        const rec = root.ABHIKISM_SOCIAL.getForUser(st.username);
        socEl.textContent = (rec && rec.profiles && rec.profiles.length)
          ? `Saved handles (auto-filled across all games): ${rec.profiles.map(p => `${p.platform} ${p.handle}`).join(', ')}`
          : 'No social handle saved yet; your next verified certificate will auto-save across all games.';
      }
    }
  }

  function openAccountModal(hooks) {
    const modal = ensureStandaloneAuthModal(hooks);
    if (hooks && hooks.initialMode && typeof modal._setMode === 'function') {
      modal._setMode(hooks.initialMode);
    }
    syncAccountModal();
    if (_authHooks && typeof _authHooks.onOpen === 'function') {
      try { _authHooks.onOpen(); } catch (_) {}
    }
    const authSt = (_authHooks && typeof _authHooks.getAuthState === 'function') ? (_authHooks.getAuthState() || {}) : {};
    if (!authSt.isAuthenticated && root.ABHIKISM_TURNSTILE && typeof root.ABHIKISM_TURNSTILE.mount === 'function') {
      root.ABHIKISM_TURNSTILE.mount('abk-auth-turnstile-slot', _authMode === 'register' ? 'signup' : 'login');
    }
    modal.classList.add('open');
  }

  function closeAccountModal() {
    const modal = document.getElementById('abk-standalone-auth-modal');
    if (modal && modal.classList.contains('open')) {
      modal.classList.remove('open');
      if (_authHooks && typeof _authHooks.onClose === 'function') {
        try { _authHooks.onClose(); } catch (_) {}
      }
    }
  }

  /* ==================== 5. HALLMARK MY POINTS MODAL (CROSS-GAME SCORECARD) ==================== */
  let _pointsHooks = null;
  let _pointsEscBound = false;

  const DEFAULT_LIVE_GAMES_META = [
    {
      game_id: 'daakbaksher-gaan',
      game_title: 'DaakBaksher Gaan',
      play_rel: '../daakbaksher-gaan/index.html',
      hub_rel: './daakbaksher-gaan/index.html'
    },
    {
      game_id: 'taar-kata-ektara',
      game_title: 'Taar Kata Ektara',
      play_rel: '../taar-kata-ektara/index.html',
      hub_rel: './taar-kata-ektara/index.html'
    }
  ];

  function getLiveGamesListForPoints(hooks) {
    const raw = (hooks && typeof hooks.getLiveGames === 'function') ? hooks.getLiveGames() : null;
    if (Array.isArray(raw) && raw.length > 0) {
      const filtered = raw.filter(g => {
        if (!g) return false;
        const st = String(g.status || 'live').toLowerCase();
        return st === 'live' || (isEngineStageActive() && st === 'staging');
      });
      if (filtered.length > 0) return filtered;
    }
    return DEFAULT_LIVE_GAMES_META;
  }

  function resolvePlayHrefForPoints(gameObj, currentGameId, isHub) {
    const gid = String((gameObj && gameObj.game_id) || '');
    if (isHub) {
      if (gid === 'er-kom-jabo-na') return './er-kom-jabo-na/index.html';
      if (gid === 'daakbaksher-gaan') return './daakbaksher-gaan/index.html';
      if (gid === 'taar-kata-ektara') return './taar-kata-ektara/index.html';
      return safeHttpUrl(gameObj && (gameObj.play_url || gameObj.game_url), './index.html');
    }
    if (gid === 'er-kom-jabo-na') return '../er-kom-jabo-na/index.html';
    if (gid === 'daakbaksher-gaan') return '../daakbaksher-gaan/index.html';
    if (gid === 'taar-kata-ektara') return '../taar-kata-ektara/index.html';
    return safeHttpUrl(gameObj && (gameObj.play_url || gameObj.game_url), '../index.html');
  }

  function ensurePointsModal(hooks) {
    if (hooks) _pointsHooks = Object.assign({}, _pointsHooks || {}, hooks);
    let modal = document.getElementById('abk-points-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'abk-points-modal';
    modal.className = 'abk-modal-bg';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'abk-pts-title');
    modal.innerHTML = `
      <div class="abk-modal-card narrow abk-pts-card">
        <div class="abk-modal-head abk-pts-head">
          <div>
            <h2 class="abk-modal-title" id="abk-pts-title">My Arcade Points</h2>
            <p class="abk-modal-sub" id="abk-pts-sub">Guest session</p>
          </div>
          <button type="button" class="abk-btn compact" id="abk-pts-close-btn">Close</button>
        </div>
        <div class="abk-pts-hero" id="abk-pts-hero"></div>
        <div class="abk-pts-rows" id="abk-pts-rows"></div>
        <div class="abk-pts-foot" id="abk-pts-foot"></div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => { if (e.target === modal) closePointsModal(); });
    document.getElementById('abk-pts-close-btn').addEventListener('click', closePointsModal);
    if (!_pointsEscBound) {
      _pointsEscBound = true;
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const pm = document.getElementById('abk-points-modal');
          if (pm && pm.classList.contains('open')) closePointsModal();
        }
      });
    }
    return modal;
  }

  function syncPointsModal() {
    const modal = document.getElementById('abk-points-modal');
    if (!modal) return;
    const hooks = _pointsHooks || {};
    const auth = (typeof hooks.getAuthState === 'function' ? hooks.getAuthState() : null) || {};
    const authed = Boolean(auth.isAuthenticated && auth.username);
    const uname = authed ? ('@' + String(auth.username).replace(/^@+/, '')) : '';
    const currentGameId = String(hooks.currentGameId || '').trim().toLowerCase();
    const isHub = Boolean(hooks.isHub);

    const syncApi = root.ABHIKISM_PLAYER_SYNC;
    const prof = (syncApi && typeof syncApi.getProfile === 'function')
      ? syncApi.getProfile()
      : { is_guest: !authed, total_global_points: 0, points_by_game: {}, saved_progress: {} };
    const liveRun = (typeof hooks.getCurrentRun === 'function' ? hooks.getCurrentRun() : null) || null;
    const pendingGuest = (syncApi && typeof syncApi.getPendingGuestRun === 'function')
      ? syncApi.getPendingGuestRun()
      : null;

    const liveGames = getLiveGamesListForPoints(hooks);
    const subEl = document.getElementById('abk-pts-sub');
    const heroEl = document.getElementById('abk-pts-hero');
    const rowsEl = document.getElementById('abk-pts-rows');
    const footEl = document.getElementById('abk-pts-foot');

    const guestLiveScore = Math.max(
      Math.round(Number((liveRun && liveRun.score) || 0) || 0),
      Math.round(Number((pendingGuest && pendingGuest.score) || 0) || 0)
    );
    const guestLiveLevel = Number((liveRun && liveRun.level) || (pendingGuest && pendingGuest.level) || 1);
    const guestLiveCollected = Number((liveRun && liveRun.collectedCount) || (pendingGuest && pendingGuest.progress_snapshot && pendingGuest.progress_snapshot.collected_count) || 0);
    const guestLiveTarget = Number((liveRun && liveRun.targetWords) || (pendingGuest && pendingGuest.progress_snapshot && pendingGuest.progress_snapshot.target_words) || 5);

    const byGame = {};
    liveGames.forEach(g => {
      const gid = String(g.game_id || '').toLowerCase();
      if (authed) {
        let sc = Math.round(Number((prof.points_by_game && prof.points_by_game[gid]) || 0) || 0);
        if (gid === currentGameId && liveRun && Number(liveRun.score || 0) > sc) {
          sc = Math.round(Number(liveRun.score));
        }
        byGame[gid] = sc;
      } else {
        byGame[gid] = (gid === currentGameId) ? guestLiveScore : 0;
      }
    });

    const totalPts = Object.keys(byGame).reduce((acc, k) => acc + byGame[k], 0);
    const maxRowPts = Math.max(1, ...Object.values(byGame));

    const isHydrating = Boolean(
      syncApi && typeof syncApi.isHydrating === 'function' && syncApi.isHydrating()
    );
    if (subEl) {
      subEl.textContent = authed
        ? (isHydrating
            ? `Signed in as ${uname} · Syncing live cloud totals (usually 3–6s)...`
            : `Signed in as ${uname}`)
        : (guestLiveScore > 0 ? 'Guest session (unsaved)' : 'Guest session');
    }

    if (heroEl) {
      if (authed) {
        heroEl.innerHTML = `
          <div class="abk-pts-figure">
            <span class="abk-pts-num">${totalPts.toLocaleString()}</span>
            <span class="abk-pts-unit">PTS</span>
            ${isHydrating ? '<span class="abk-pts-sync-badge">Syncing live…</span>' : ''}
          </div>
          <p class="abk-pts-caption">${isHydrating ? 'Showing saved points while syncing latest cloud totals (usually 3–6s)...' : 'Total Global Points across live #abhikism games (Best-Run Sum). Your progress auto-saves as you play.'}</p>
        `;
      } else if (guestLiveScore > 0) {
        heroEl.innerHTML = `
          <div class="abk-pts-figure">
            <span class="abk-pts-num">${guestLiveScore.toLocaleString()}</span>
            <span class="abk-pts-unit">PTS</span>
          </div>
          <p class="abk-pts-caption">Unsaved points in your current run. Create a free account right now to transfer and keep them without losing your place.</p>
          <div class="abk-pts-guest-actions">
            <button type="button" class="abk-btn primary" id="abk-pts-signup-btn">Create Free Account &amp; Transfer</button>
            <button type="button" class="abk-btn" id="abk-pts-signin-btn">Sign In</button>
          </div>
        `;
      } else {
        heroEl.innerHTML = `
          <div class="abk-pts-figure">
            <span class="abk-pts-num">0</span>
            <span class="abk-pts-unit">PTS</span>
          </div>
          <p class="abk-pts-caption">Play any #abhikism game to earn points, or create a free account so every score and checkpoint auto-saves.</p>
          <div class="abk-pts-guest-actions">
            <button type="button" class="abk-btn primary" id="abk-pts-signup-btn">Create Free Account</button>
            <button type="button" class="abk-btn" id="abk-pts-signin-btn">Sign In</button>
          </div>
        `;
      }
      const signupBtn = document.getElementById('abk-pts-signup-btn');
      const signinBtn = document.getElementById('abk-pts-signin-btn');
      if (signupBtn) {
        signupBtn.onclick = () => {
          closePointsModal(true);
          if (typeof hooks.onOpenAuth === 'function') hooks.onOpenAuth('register');
        };
      }
      if (signinBtn) {
        signinBtn.onclick = () => {
          closePointsModal(true);
          if (typeof hooks.onOpenAuth === 'function') hooks.onOpenAuth('login');
        };
      }
    }

    if (rowsEl) {
      const sortedGames = liveGames.slice().sort((a, b) => {
        const ga = String(a.game_id || '').toLowerCase();
        const gb = String(b.game_id || '').toLowerCase();
        if (byGame[gb] !== byGame[ga]) return byGame[gb] - byGame[ga];
        if (ga === currentGameId) return -1;
        if (gb === currentGameId) return 1;
        return 0;
      });
      rowsEl.innerHTML = sortedGames.map(g => {
        const gid = String(g.game_id || '').toLowerCase();
        const title = DEFAULT_GAME_LABELS[gid] || g.song_title || g.game_title || gid;
        const pts = byGame[gid] || 0;
        const isCurrent = gid === currentGameId;
        const saved = authed && prof.saved_progress ? prof.saved_progress[gid] : null;
        let detail = 'Not played yet';
        if (!authed) {
          if (isCurrent && (guestLiveScore > 0 || guestLiveCollected > 0)) {
            detail = `Unsaved run: Level ${guestLiveLevel}/5 (${guestLiveCollected}/${guestLiveTarget} lyrics)`;
          } else if (isCurrent) {
            detail = 'Playing now (guest)';
          }
        } else if (saved && (Number(saved.level || 1) > 1 || Number(saved.collected_count || 0) > 0)) {
          detail = `Saved checkpoint: Level ${Number(saved.level || 1)}/5 (${Number(saved.collected_count || 0)}/${Number(saved.target_words || 5)} lyrics)`;
        } else if (pts > 0) {
          detail = isCurrent ? 'Playing now (personal best saved)' : 'Personal best saved';
        } else if (isCurrent) {
          detail = 'Playing now (auto-save active)';
        }
        const ratio = totalPts > 0 ? Math.max(pts > 0 ? 0.04 : 0, pts / maxRowPts) : 0;
        const playHref = resolvePlayHrefForPoints(g, currentGameId, isHub);
        const actionHtml = isCurrent
          ? `<span class="abk-pts-state-tag">Playing now</span>`
          : `<a class="abk-pts-play-link" href="${escapeHtml(playHref)}">Play</a>`;

        return `
          <div class="abk-pts-row">
            <div class="abk-pts-row-top">
              <div class="abk-pts-row-name">
                <strong>${escapeHtml(title)}</strong>
                <span class="abk-pts-row-detail">${escapeHtml(detail)}</span>
              </div>
              <div class="abk-pts-row-right">
                <span class="abk-pts-row-score">${pts.toLocaleString()} PTS</span>
                ${actionHtml}
              </div>
            </div>
            <div class="abk-pts-bar-track" aria-hidden="true">
              <div class="abk-pts-bar-fill" style="transform:scaleX(${ratio.toFixed(4)})"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    if (footEl) {
      const lbBtn = `<button type="button" class="abk-btn" id="abk-pts-open-glb-btn">Global Leaderboard</button>`;
      const acctBtn = authed
        ? `<button type="button" class="abk-btn" id="abk-pts-open-acct-btn">Account</button>`
        : (isHub ? '' : `<a class="abk-btn" href="../index.html">All Games</a>`);
      footEl.innerHTML = lbBtn + acctBtn;
      const glbBtn = document.getElementById('abk-pts-open-glb-btn');
      if (glbBtn) {
        glbBtn.onclick = () => {
          closePointsModal(true);
          if (typeof hooks.onOpenGlobalLeaderboard === 'function') hooks.onOpenGlobalLeaderboard();
        };
      }
      const accBtn = document.getElementById('abk-pts-open-acct-btn');
      if (accBtn) {
        accBtn.onclick = () => {
          closePointsModal(true);
          if (typeof hooks.onOpenAccount === 'function') hooks.onOpenAccount();
        };
      }
    }
  }

  function openPointsModal(hooks) {
    const modal = ensurePointsModal(hooks);
    syncPointsModal();
    if (_pointsHooks && typeof _pointsHooks.onOpen === 'function') {
      try { _pointsHooks.onOpen(); } catch (_) {}
    }
    modal.classList.add('open');
  }

  function closePointsModal(suppressOnClose) {
    const modal = document.getElementById('abk-points-modal');
    if (modal && modal.classList.contains('open')) {
      modal.classList.remove('open');
      if (!suppressOnClose && _pointsHooks && typeof _pointsHooks.onClose === 'function') {
        try { _pointsHooks.onClose(); } catch (_) {}
      }
    }
  }

  function syncHudPointsButtons(liveScoreFallback) {
    const syncApi = root.ABHIKISM_PLAYER_SYNC;
    const prof = (syncApi && typeof syncApi.getProfile === 'function') ? syncApi.getProfile() : null;
    const pending = (syncApi && typeof syncApi.getPendingGuestRun === 'function') ? syncApi.getPendingGuestRun() : null;
    const isAuthed = Boolean(prof && !prof.is_guest && prof.username);
    const fallbackNum = Math.round(Math.max(0, Number(liveScoreFallback || 0) || 0));
    let displayPts = 0;
    if (isAuthed) {
      displayPts = Math.max(Math.round(Number(prof.total_global_points || 0) || 0), fallbackNum);
    } else {
      displayPts = Math.max(Math.round(Number((pending && pending.score) || 0) || 0), fallbackNum);
    }
    const label = (isAuthed || displayPts > 0) ? `${displayPts.toLocaleString()} PTS` : 'Points';
    document.querySelectorAll('[data-abk-points-lbl="1"]').forEach(el => {
      el.textContent = label;
    });
    const pm = document.getElementById('abk-points-modal');
    if (pm && pm.classList.contains('open')) syncPointsModal();
  }

  /* ==================== 5. SHARED RESUME SAVED RUN TOAST ==================== */
  function hideResumeToast() {
    const el = document.getElementById('abk-resume-toast');
    if (el) el.remove();
  }

  function showResumeToast(opts) {
    hideResumeToast();
    if (!opts) return;
    const el = document.createElement('div');
    el.id = 'abk-resume-toast';
    el.className = 'abk-resume-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    const lvl = Number(opts.level || 1);
    const col = Number(opts.collectedCount || 0);
    const tgt = Number(opts.targetWords || 5);
    const sc = Math.round(Number(opts.score || 0));
    const msg = opts.message || `Resumed saved run: Level ${lvl} (${col}/${tgt} lyrics, ${sc.toLocaleString()} PTS)`;
    el.innerHTML = `
      <span class="abk-resume-toast-copy">${escapeHtml(msg)}</span>
      <span class="abk-resume-toast-actions">
        ${typeof opts.onStartFresh === 'function' ? `<button type="button" class="abk-btn compact" id="abk-resume-fresh-btn">Start Fresh</button>` : ''}
        <button type="button" class="abk-btn compact primary" id="abk-resume-ok-btn">Continue</button>
      </span>
    `;
    document.body.appendChild(el);
    const okBtn = document.getElementById('abk-resume-ok-btn');
    const freshBtn = document.getElementById('abk-resume-fresh-btn');
    if (okBtn) okBtn.onclick = () => { hideResumeToast(); if (typeof opts.onContinue === 'function') opts.onContinue(); };
    if (freshBtn) freshBtn.onclick = () => { hideResumeToast(); opts.onStartFresh(); };
    if (opts.autoHideMs && opts.autoHideMs > 0) {
      setTimeout(() => {
        if (document.getElementById('abk-resume-toast') === el) hideResumeToast();
      }, opts.autoHideMs);
    }
  }

  function buildPortalHandoffUrl(baseHref) {
    const raw = String(baseHref || '').trim();
    if (!raw) return raw;
    try {
      const parsedUrl = new URL(raw, root.location ? root.location.origin : 'https://games.abhikism.com');
      if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== 'users.abhikism.com') return raw;
      const cleanBase = raw.split('#')[0];
      try {
        const curHost = String((root.location && root.location.hostname) || '').toLowerCase();
        if (/(^|\.)abhikism\.com$/i.test(curHost)) return cleanBase;
      } catch (_) {}
      const sessRaw = sessionStorage.getItem('abhikism_dbg_active_session') || localStorage.getItem('abhikism_dbg_active_session');
      if (!sessRaw) return cleanBase;
      const parsed = JSON.parse(sessRaw);
      if (!parsed || !parsed.session_token || !parsed.username) return cleanBase;
      const payload = JSON.stringify({
        username: String(parsed.username).replace(/^@+/, ''),
        role: String(parsed.role || 'member').toLowerCase(),
        email_masked: String(parsed.email_masked || ''),
        session_token: String(parsed.session_token).trim()
      });
      const b64 = btoa(unescape(encodeURIComponent(payload)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
      return `${cleanBase}#abk_sso=${b64}`;
    } catch (_) {
      return raw.split('#')[0];
    }
  }

  function bindPortalSsoHandoff() {
    if (root.__abkPortalSsoBound) return;
    root.__abkPortalSsoBound = true;
    document.addEventListener('click', (e) => {
      const link = e.target && e.target.closest ? e.target.closest('a[href*="users.abhikism.com"]') : null;
      if (!link) return;
      const origHref = link.getAttribute('href');
      if (!origHref) return;
      const ssoHref = buildPortalHandoffUrl(origHref);
      if (!ssoHref || ssoHref === origHref) return;
      if (link.target === '_blank' && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        window.open(ssoHref, '_blank', 'noopener');
      } else {
        link.setAttribute('href', ssoHref);
        setTimeout(() => {
          try { link.setAttribute('href', origHref.split('#')[0]); } catch (_) {}
        }, 120);
      }
    });
  }

  function onDomReadyShellInit() {
    restoreContrast();
    bindPortalSsoHandoff();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onDomReadyShellInit);
  } else {
    onDomReadyShellInit();
  }

  root.ABHIKISM_SHELL = {
    version: VERSION,
    VERSION: VERSION,
    THEME_STORAGE_KEY: THEME_STORAGE_KEY,
    DEFAULT_GAME_LABELS: DEFAULT_GAME_LABELS,
    escapeHtml: escapeHtml,
    safeHttpUrl: safeHttpUrl,
    buildPortalHandoffUrl: buildPortalHandoffUrl,
    parseSocialHandle: parseSocialHandle,
    restoreContrast: restoreContrast,
    toggleContrast: toggleContrast,
    applyContrast: applyContrast,
    syncContrastButtons: syncContrastButtons,
    scanFeedbackSecurity: scanFeedbackSecurity,
    renderLoadingWaveHtml: renderLoadingWaveHtml,
    renderLeaderboardSkeletonHtml: renderLeaderboardSkeletonHtml,
    buildUnifiedLeaderboardRowHtml: buildUnifiedLeaderboardRowHtml,
    buildGlobalPointsRowHtml: buildGlobalPointsRowHtml,
    renderGameSwitcher: renderGameSwitcher,
    renderLevelFilters: renderLevelFilters,
    renderAdminChangelog: renderAdminChangelog,
    ensureStandaloneAuthModal: ensureStandaloneAuthModal,
    openAccountModal: openAccountModal,
    closeAccountModal: closeAccountModal,
    syncAccountModal: syncAccountModal,
    openPointsModal: openPointsModal,
    closePointsModal: closePointsModal,
    syncPointsModal: syncPointsModal,
    syncHudPointsButtons: syncHudPointsButtons,
    showResumeToast: showResumeToast,
    hideResumeToast: hideResumeToast
  };
})(window);
