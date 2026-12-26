/* #abhikism Shared Player Sync, Auto-Save & Global Points Runtime v1.2.0
 * Works across Taar Kata Ektara, DaakBaksher Gaan, Arcade Hub, and every future #abhikism game:
 *  - Cloud-Authoritative Leaderboard <-> Progress Sync (clearing leaderboard resets saved progress & localStorage)
 *  - Best-Run Sum Global Points (differentiable by game_id; Credits-ready)
 *  - Mid-level + level-boundary auto-save for signed-in players (localStorage + debounced cloud sync + live leaderboard upsert)
 *  - Zero-loss guest-to-member session handover when a guest signs in
 *  - First-time intro watch state tracking (cloud + localStorage)
 *  - Explicit ensureHydrated() guard so resumes always wait for cloud reconciliation first
 */
(function (root) {
  'use strict';

  const VERSION = '1.2.0';
  const CANONICAL_WEBHOOK = 'https://api.abhikism.com/';
  const GUEST_STATE_KEY = 'abhikism_v5_guest_state';
  const USER_PREFIX = 'abhikism_v5_global_profile_';
  const DEBOUNCE_MS = 2500;

  function isLocalhostEnv() {
    try {
      const h = String(root.location && root.location.hostname || '').toLowerCase();
      return ['localhost', '127.0.0.1', '[::1]'].includes(h);
    } catch (_) {
      return false;
    }
  }

  function resolveSafeWebhookUrl(rawUrl) {
    const candidate = String(rawUrl || _cfg.webhookUrl || '').trim();
    if (!isLocalhostEnv()) return CANONICAL_WEBHOOK;
    return candidate || CANONICAL_WEBHOOK;
  }

  let _cfg = {
    gameId: '',
    gameTitle: '',
    gameVersion: 'v1.0.0',
    webhookUrl: '',
    getAuth: function () { return { isAuthenticated: false, username: '', sessionToken: '' }; }
  };

  let _profile = createEmptyProfile(true, '');
  let _pendingGuestRun = null;
  let _pendingTimer = null;
  let _pendingSavePayload = null;
  let _listeners = [];
  let _lifecycleBound = false;
  let _hydrating = false;
  let _cloudHydratedUserKey = '';
  let _activeHydratePromise = null;

  function isSandboxMode() {
    return Boolean(root.__ABHIKISM_STAGE__ && root.__ABHIKISM_STAGE__.sandbox);
  }

  function createEmptyProfile(isGuest, username) {
    return {
      is_guest: Boolean(isGuest),
      user_key: String(username || '').trim().toLowerCase().replace(/^@+/, ''),
      username: String(username || '').trim().replace(/^@+/, ''),
      total_global_points: 0,
      points_by_game: {},
      credits_balance: 0,
      saved_progress: {},
      watched_intros: {},
      updated_at_utc: ''
    };
  }

  function safeParse(raw, fallback) {
    if (!raw || typeof raw !== 'string') return fallback;
    try {
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function readStorage(key, fallback) {
    try {
      return safeParse(localStorage.getItem(key), fallback);
    } catch (_) {
      return fallback;
    }
  }

  function writeStorage(key, obj) {
    try {
      localStorage.setItem(key, JSON.stringify(obj));
    } catch (_) {}
  }

  function sumPointsMap(map) {
    if (!map || typeof map !== 'object') return 0;
    let total = 0;
    Object.keys(map).forEach(k => {
      const n = Number(map[k] || 0);
      if (isFinite(n) && n > 0) total += Math.round(n);
    });
    return total;
  }

  function getAuthState() {
    try {
      const st = (_cfg.getAuth && _cfg.getAuth()) || {};
      const user = String(st.username || '').trim().replace(/^@+/, '');
      const tok = String(st.sessionToken || st.session_token || '').trim();
      const authed = Boolean(st.isAuthenticated && user);
      return { isAuthenticated: authed, username: user, userKey: user.toLowerCase(), sessionToken: tok };
    } catch (_) {
      return { isAuthenticated: false, username: '', userKey: '', sessionToken: '' };
    }
  }

  function notifyListeners() {
    const snap = getProfile();
    _listeners.forEach(fn => {
      try { fn(snap); } catch (_) {}
    });
  }

  function loadLocalGuestState() {
    const raw = readStorage(GUEST_STATE_KEY, { watched_intros: {} });
    return {
      watched_intros: (raw && raw.watched_intros && typeof raw.watched_intros === 'object') ? raw.watched_intros : {}
    };
  }

  function saveLocalGuestState(state) {
    writeStorage(GUEST_STATE_KEY, {
      watched_intros: (state && state.watched_intros) || {}
    });
  }

  function loadLocalUserProfile(userKey, username) {
    const base = createEmptyProfile(false, username);
    if (!userKey) return base;
    const saved = readStorage(USER_PREFIX + userKey, null);
    if (!saved) return base;
    base.points_by_game = (saved.points_by_game && typeof saved.points_by_game === 'object') ? Object.assign({}, saved.points_by_game) : {};
    base.total_global_points = sumPointsMap(base.points_by_game);
    base.credits_balance = Number(saved.credits_balance || 0) || 0;
    base.saved_progress = (saved.saved_progress && typeof saved.saved_progress === 'object') ? Object.assign({}, saved.saved_progress) : {};
    base.watched_intros = (saved.watched_intros && typeof saved.watched_intros === 'object') ? Object.assign({}, saved.watched_intros) : {};
    base.updated_at_utc = String(saved.updated_at_utc || '');
    return base;
  }

  function persistLocalUserProfile(prof) {
    if (!prof || prof.is_guest || !prof.user_key) return;
    writeStorage(USER_PREFIX + prof.user_key, {
      user_key: prof.user_key,
      username: prof.username,
      total_global_points: sumPointsMap(prof.points_by_game),
      points_by_game: prof.points_by_game || {},
      credits_balance: Number(prof.credits_balance || 0) || 0,
      saved_progress: prof.saved_progress || {},
      watched_intros: prof.watched_intros || {},
      updated_at_utc: prof.updated_at_utc || new Date().toISOString()
    });
  }

  function mergeProfiles(localProf, cloudProf) {
    const out = createEmptyProfile(false, (cloudProf && cloudProf.username) || localProf.username);
    // v1.2.0: Cloud is authoritative for scores & saved_progress so admin resets / Sheet deletions
    // immediately clear stale browser localStorage instead of resurrecting deleted runs.
    const cpbg = (cloudProf && cloudProf.points_by_game && typeof cloudProf.points_by_game === 'object') ? cloudProf.points_by_game : {};
    const pbg = {};
    Object.keys(cpbg).forEach(gid => {
      const val = Math.round(Number(cpbg[gid] || 0) || 0);
      if (val > 0) pbg[gid] = val;
    });
    out.points_by_game = pbg;
    out.total_global_points = sumPointsMap(pbg);
    out.credits_balance = Number((cloudProf && cloudProf.credits_balance) || 0) || 0;

    // Union watched intros (never force re-watch if watched on either device)
    out.watched_intros = Object.assign({}, localProf.watched_intros || {}, (cloudProf && cloudProf.watched_intros) || {});

    // Per-game saved_progress: strictly trust cloud authority (wipes stale local checkpoints on reset)
    const csp = (cloudProf && cloudProf.saved_progress && typeof cloudProf.saved_progress === 'object') ? cloudProf.saved_progress : {};
    const sp = {};
    Object.keys(csp).forEach(gid => {
      const cSnap = csp[gid];
      if (cSnap && typeof cSnap === 'object') sp[gid] = Object.assign({}, cSnap);
    });
    out.saved_progress = sp;
    out.reset_epoch_utc = String((cloudProf && cloudProf.reset_epoch_utc) || '');
    out.updated_at_utc = (cloudProf && cloudProf.updated_at_utc) || new Date().toISOString();
    return out;
  }

  function normalizeSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return null;
    const words = Array.isArray(snap.collected_word_ids) ? snap.collected_word_ids.slice(0, 150).map(x => String(x || '')) : [];
    return {
      game_version: String(snap.game_version || _cfg.gameVersion || 'v1.0.0'),
      level: Math.max(1, Math.min(5, Number(snap.level || 1) || 1)),
      highest_level_cleared: Math.max(0, Math.min(5, Number(snap.highest_level_cleared || 0) || 0)),
      collected_word_ids: words,
      collected_count: Math.max(0, Math.min(125, Number(snap.collected_count != null ? snap.collected_count : words.length) || 0)),
      target_words: Math.max(5, Math.min(125, Number(snap.target_words || 5) || 5)),
      score: Math.round(Math.max(0, Number(snap.score || 0) || 0)),
      raw_word_score: Math.round(Math.max(0, Number(snap.raw_word_score || 0) || 0)),
      streak: Math.max(0, Number(snap.streak || 0) || 0),
      elapsed_ms: Math.max(0, Math.round(Number(snap.elapsed_ms || 0) || 0)),
      script_mode: String(snap.script_mode || 'bilingual'),
      updated_at_utc: new Date().toISOString()
    };
  }

  async function postJson(payload, keepalive) {
    const url = resolveSafeWebhookUrl(_cfg.webhookUrl);
    if (!url) return null;
    const isCf = url.startsWith('https://api.abhikism.com/');
    try {
      const resp = await fetch(url, {
        method: 'POST',
        credentials: isCf ? 'include' : 'omit',
        headers: { 'Content-Type': isCf ? 'application/json' : 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        keepalive: Boolean(keepalive)
      });
      if (!resp || !resp.ok) return null;
      return await resp.json().catch(() => null);
    } catch (_) {
      return null;
    }
  }

  function bindLifecycleFlush() {
    if (_lifecycleBound) return;
    _lifecycleBound = true;
    const flushPending = () => {
      if (_pendingTimer) {
        clearTimeout(_pendingTimer);
        _pendingTimer = null;
      }
      if (_pendingSavePayload) {
        const p = _pendingSavePayload;
        _pendingSavePayload = null;
        postJson(p, true);
      }
    };
    window.addEventListener('pagehide', flushPending);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushPending();
    });
  }

  function configure(opts) {
    _cfg = Object.assign({}, _cfg, opts || {});
    _cfg.webhookUrl = resolveSafeWebhookUrl(_cfg.webhookUrl);
    bindLifecycleFlush();
    const auth = getAuthState();
    if (auth.isAuthenticated) {
      _profile = loadLocalUserProfile(auth.userKey, auth.username);
    } else {
      const g = loadLocalGuestState();
      _profile = createEmptyProfile(true, '');
      _profile.watched_intros = g.watched_intros;
    }
    notifyListeners();
    return getProfile();
  }

  async function hydrate(forceCloud) {
    const auth = getAuthState();
    if (!auth.isAuthenticated) {
      _cloudHydratedUserKey = '';
      _activeHydratePromise = null;
      const g = loadLocalGuestState();
      _profile = createEmptyProfile(true, '');
      _profile.watched_intros = g.watched_intros;
      notifyListeners();
      return getProfile();
    }

    const localProf = loadLocalUserProfile(auth.userKey, auth.username);
    // Carry over any intros already watched as guest in this browser so user doesn't re-watch
    const guestState = loadLocalGuestState();
    localProf.watched_intros = Object.assign({}, guestState.watched_intros, localProf.watched_intros);
    _profile = localProf;
    persistLocalUserProfile(_profile);
    notifyListeners();

    if (_cfg.webhookUrl && forceCloud !== false) {
      _hydrating = true;
      notifyListeners();
      const reqPromise = (async () => {
        try {
          const payload = { action: 'player_get_state' };
          if (auth.sessionToken) payload.session_token = auth.sessionToken;
          const data = await postJson(payload, false);
          if (data && data.ok && data.global_profile) {
            _profile = mergeProfiles(_profile, data.global_profile);
            _cloudHydratedUserKey = auth.userKey;
            persistLocalUserProfile(_profile);
          }
        } finally {
          _hydrating = false;
          _activeHydratePromise = null;
          notifyListeners();
        }
        return getProfile();
      })();
      _activeHydratePromise = reqPromise;
      return await reqPromise;
    }
    return getProfile();
  }

  async function ensureHydrated(timeoutMs) {
    const auth = getAuthState();
    if (!auth.isAuthenticated) return getProfile();
    if (_cloudHydratedUserKey === auth.userKey && !_hydrating) return getProfile();
    const waitMs = Math.max(500, Math.min(8000, Number(timeoutMs || 3500)));
    const p = _activeHydratePromise || hydrate(true);
    try {
      await Promise.race([p, new Promise(resolve => setTimeout(resolve, waitMs))]);
    } catch (_) {}
    return getProfile();
  }

  function applyLocalUpdate(gameId, snapshot, score, clearProgress) {
    const gid = String(gameId || _cfg.gameId || '').trim().toLowerCase();
    if (!gid) return { newPersonalBest: false, pointsDelta: 0 };
    const cleanScore = Math.round(Math.max(0, Number(score || 0) || 0));
    const prevBest = Math.round(Number(_profile.points_by_game[gid] || 0));
    let delta = 0;
    let isPb = false;
    if (cleanScore > prevBest) {
      delta = cleanScore - prevBest;
      _profile.points_by_game[gid] = cleanScore;
      _profile.total_global_points = sumPointsMap(_profile.points_by_game);
      isPb = true;
    }
    if (clearProgress) {
      delete _profile.saved_progress[gid];
    } else if (snapshot) {
      _profile.saved_progress[gid] = normalizeSnapshot(snapshot);
    }
    _profile.updated_at_utc = new Date().toISOString();
    persistLocalUserProfile(_profile);
    notifyListeners();
    return { newPersonalBest: isPb, pointsDelta: delta };
  }

  function recordGuestRun(snapshot, score) {
    const gid = String(_cfg.gameId || '').trim().toLowerCase();
    if (!gid) return;
    const cleanSnap = normalizeSnapshot(snapshot);
    const cleanScore = Math.round(Math.max(0, Number(score != null ? score : (cleanSnap && cleanSnap.score) || 0) || 0));
    _pendingGuestRun = {
      game_id: gid,
      game_title: _cfg.gameTitle || gid,
      game_version: _cfg.gameVersion || 'v1.0.0',
      level: cleanSnap ? cleanSnap.level : 1,
      score: cleanScore,
      progress_snapshot: cleanSnap
    };
    notifyListeners();
  }

  function getPendingGuestRun() {
    if (!_pendingGuestRun) return null;
    return Object.assign({}, _pendingGuestRun, {
      progress_snapshot: _pendingGuestRun.progress_snapshot ? Object.assign({}, _pendingGuestRun.progress_snapshot) : null
    });
  }

  function scheduleSave(snapshot, score, eventType) {
    const auth = getAuthState();
    const gid = String(_cfg.gameId || '').trim().toLowerCase();
    if (!gid) return { saved: false, guest: !auth.isAuthenticated };

    const cleanSnap = normalizeSnapshot(snapshot);
    const cleanScore = Math.round(Math.max(0, Number(score != null ? score : (cleanSnap && cleanSnap.score) || 0) || 0));

    if (!auth.isAuthenticated) {
      // Guest runs are NOT persisted across reloads, but tracked in-memory for instant zero-loss claim on sign-in
      recordGuestRun(cleanSnap, cleanScore);
      return { saved: false, guest: true };
    }

    if (_profile.is_guest || _profile.user_key !== auth.userKey) {
      _profile = loadLocalUserProfile(auth.userKey, auth.username);
    }
    const localRes = applyLocalUpdate(gid, cleanSnap, cleanScore, false);

    if (_cfg.webhookUrl) {
      _pendingSavePayload = {
        action: 'player_sync_state',
        game_id: gid,
        game_title: _cfg.gameTitle || gid,
        game_version: _cfg.gameVersion || 'v1.0.0',
        level: cleanSnap ? cleanSnap.level : 1,
        score: cleanScore,
        event_type: String(eventType || 'AUTOSAVE').toUpperCase(),
        progress_snapshot: cleanSnap,
        clear_progress: false
      };
      if (auth.sessionToken) _pendingSavePayload.session_token = auth.sessionToken;
      if (_pendingTimer) clearTimeout(_pendingTimer);
      _pendingTimer = setTimeout(async () => {
        _pendingTimer = null;
        const p = _pendingSavePayload;
        _pendingSavePayload = null;
        if (!p) return;
        const resp = await postJson(p, false);
        if (resp && resp.ok && resp.global_profile) {
          _profile = mergeProfiles(_profile, resp.global_profile);
          persistLocalUserProfile(_profile);
          notifyListeners();
        }
      }, DEBOUNCE_MS);
    }

    return { saved: true, guest: false, newPersonalBest: localRes.newPersonalBest, pointsDelta: localRes.pointsDelta };
  }

  async function flushNow(snapshot, score, eventType, clearProgress) {
    const auth = getAuthState();
    const gid = String(_cfg.gameId || '').trim().toLowerCase();
    if (!gid) return { saved: false, guest: !auth.isAuthenticated };

    const cleanSnap = clearProgress ? null : normalizeSnapshot(snapshot);
    const cleanScore = Math.round(Math.max(0, Number(score != null ? score : (cleanSnap && cleanSnap.score) || 0) || 0));

    if (!auth.isAuthenticated) {
      recordGuestRun(snapshot, cleanScore);
      return { saved: false, guest: true };
    }

    if (_pendingTimer) {
      clearTimeout(_pendingTimer);
      _pendingTimer = null;
      _pendingSavePayload = null;
    }

    if (_profile.is_guest || _profile.user_key !== auth.userKey) {
      _profile = loadLocalUserProfile(auth.userKey, auth.username);
    }
    const localRes = applyLocalUpdate(gid, cleanSnap, cleanScore, Boolean(clearProgress));

    if (_cfg.webhookUrl) {
      const flushPayload = {
        action: 'player_sync_state',
        game_id: gid,
        game_title: _cfg.gameTitle || gid,
        game_version: _cfg.gameVersion || 'v1.0.0',
        level: (snapshot && snapshot.level) ? Number(snapshot.level) : 1,
        score: cleanScore,
        event_type: String(eventType || (clearProgress ? 'RUN_COMPLETE' : 'LEVEL_CLEAR')).toUpperCase(),
        progress_snapshot: cleanSnap,
        clear_progress: Boolean(clearProgress)
      };
      if (auth.sessionToken) flushPayload.session_token = auth.sessionToken;
      const resp = await postJson(flushPayload, false);
      if (resp && resp.ok && resp.global_profile) {
        _profile = mergeProfiles(_profile, resp.global_profile);
        if (clearProgress) delete _profile.saved_progress[gid];
        persistLocalUserProfile(_profile);
        notifyListeners();
      }
    }

    return { saved: true, guest: false, newPersonalBest: localRes.newPersonalBest, pointsDelta: localRes.pointsDelta };
  }

  async function clearSavedProgress(gameId, finalScore, eventType) {
    const gid = String(gameId || _cfg.gameId || '').trim().toLowerCase();
    const prevCfgGid = _cfg.gameId;
    if (gid) _cfg.gameId = gid;
    const out = await flushNow(null, finalScore || 0, eventType || 'CLEAR_PROGRESS', true);
    _cfg.gameId = prevCfgGid;
    return out;
  }

  async function claimPendingGuestRun(liveFallback) {
    const auth = getAuthState();
    if (!auth.isAuthenticated) return { claimed: false, score: 0 };
    await hydrate(true);
    let run = _pendingGuestRun;
    const fbScore = liveFallback ? Math.round(Math.max(0, Number(liveFallback.score || 0) || 0)) : 0;
    const fbHasSnap = Boolean(liveFallback && liveFallback.progress_snapshot);
    if (liveFallback && (fbScore > 0 || fbHasSnap) && (!run || fbScore > Number(run.score || 0) || (!run.progress_snapshot && fbHasSnap))) {
      run = {
        game_id: String(liveFallback.game_id || _cfg.gameId || '').trim().toLowerCase(),
        game_title: liveFallback.game_title || _cfg.gameTitle || '',
        game_version: liveFallback.game_version || _cfg.gameVersion || 'v1.0.0',
        level: Number(liveFallback.level || (liveFallback.progress_snapshot && liveFallback.progress_snapshot.level) || 1),
        score: fbScore,
        progress_snapshot: normalizeSnapshot(liveFallback.progress_snapshot)
      };
    }
    if (!run || (run.score <= 0 && !run.progress_snapshot)) {
      return { claimed: false, score: 0 };
    }
    _pendingGuestRun = null;
    const gid = run.game_id || String(_cfg.gameId || '').trim().toLowerCase();
    const isFinished = Boolean(run.progress_snapshot && run.progress_snapshot.highest_level_cleared >= 5);

    // Protect deeper existing cloud checkpoints for returning accounts while always crediting any higher Best-Run score
    const existingSaved = (_profile && _profile.saved_progress && gid) ? _profile.saved_progress[gid] : null;
    let snapshotToPersist = run.progress_snapshot;
    let clearFlag = isFinished;
    if (existingSaved && run.progress_snapshot && !isFinished) {
      const exLvl = Number(existingSaved.level || 1);
      const exCnt = Number(existingSaved.collected_count || 0);
      const gLvl = Number(run.progress_snapshot.level || 1);
      const gCnt = Number(run.progress_snapshot.collected_count || 0);
      if (exLvl > gLvl || (exLvl === gLvl && exCnt > gCnt)) {
        snapshotToPersist = existingSaved;
      }
    }

    const res = await flushNow(snapshotToPersist, run.score, 'GUEST_HANDOVER', clearFlag);
    return {
      claimed: true,
      score: run.score,
      newPersonalBest: Boolean(res && res.newPersonalBest),
      pointsDelta: Number((res && res.pointsDelta) || 0),
      preservedDeeperCheckpoint: Boolean(existingSaved && snapshotToPersist === existingSaved)
    };
  }

  function hasWatchedIntro(gameId, introVersion) {
    const gid = String(gameId || _cfg.gameId || '').trim().toLowerCase();
    const ver = String(introVersion || 'v1').trim();
    if (!gid || !ver) return false;
    const watchedMap = _profile && _profile.watched_intros ? _profile.watched_intros : {};
    if (watchedMap[gid] === ver) return true;
    const guest = loadLocalGuestState();
    return Boolean(guest.watched_intros && guest.watched_intros[gid] === ver);
  }

  async function markIntroWatched(gameId, introVersion) {
    const gid = String(gameId || _cfg.gameId || '').trim().toLowerCase();
    const ver = String(introVersion || 'v1').trim();
    if (!gid || !ver) return;

    // Always persist in local guest/browser cache so returning on same browser never re-triggers
    const g = loadLocalGuestState();
    g.watched_intros[gid] = ver;
    saveLocalGuestState(g);

    if (!_profile.watched_intros) _profile.watched_intros = {};
    _profile.watched_intros[gid] = ver;

    const auth = getAuthState();
    if (auth.isAuthenticated) {
      persistLocalUserProfile(_profile);
      if (_cfg.webhookUrl) {
        const introPayload = {
          action: 'player_mark_intro_watched',
          game_id: gid,
          intro_version: ver
        };
        if (auth.sessionToken) introPayload.session_token = auth.sessionToken;
        const resp = await postJson(introPayload, false);
        if (resp && resp.ok && resp.global_profile) {
          _profile = mergeProfiles(_profile, resp.global_profile);
          persistLocalUserProfile(_profile);
        }
      }
    }
    notifyListeners();
  }

  function getSavedProgress(gameId) {
    const auth = getAuthState();
    if (!auth.isAuthenticated) return null;
    const gid = String(gameId || _cfg.gameId || '').trim().toLowerCase();
    if (!gid || !_profile || !_profile.saved_progress) return null;
    const snap = _profile.saved_progress[gid];
    if (!snap || typeof snap !== 'object') return null;
    // Ignore empty level-1 zero-progress snapshots
    if (Number(snap.level || 1) <= 1 && Number(snap.collected_count || 0) <= 0 && Number(snap.score || 0) <= 0) {
      return null;
    }
    return Object.assign({}, snap);
  }

  function getProfile() {
    return {
      is_guest: Boolean(_profile.is_guest),
      user_key: _profile.user_key || '',
      username: _profile.username || '',
      total_global_points: sumPointsMap(_profile.points_by_game),
      points_by_game: Object.assign({}, _profile.points_by_game || {}),
      credits_balance: Number(_profile.credits_balance || 0) || 0,
      saved_progress: Object.assign({}, _profile.saved_progress || {}),
      watched_intros: Object.assign({}, _profile.watched_intros || {}),
      updated_at_utc: _profile.updated_at_utc || ''
    };
  }

  function aggregateRowsToGlobal(rows) {
    const byUser = {};
    (Array.isArray(rows) ? rows : []).forEach(r => {
      if (!r) return;
      const rawUser = String(r.username || r.player_name || '').trim().replace(/^@+/, '');
      if (!rawUser) return;
      const uKey = rawUser.toLowerCase();
      const gid = String(r.game_id || 'daakbaksher-gaan').trim().toLowerCase();
      const sc = Math.round(Math.max(0, Number(r.score || 0) || 0));
      if (!byUser[uKey]) {
        byUser[uKey] = { username: rawUser, points_by_game: {}, credits_balance: 0 };
      }
      if (sc > Number(byUser[uKey].points_by_game[gid] || 0)) {
        byUser[uKey].points_by_game[gid] = sc;
      }
    });
    // Merge signed-in viewer's local profile so recent staging/local best runs show immediately
    const cur = getProfile();
    if (!cur.is_guest && cur.user_key && cur.total_global_points > 0) {
      if (!byUser[cur.user_key]) {
        byUser[cur.user_key] = { username: cur.username, points_by_game: {}, credits_balance: cur.credits_balance || 0 };
      }
      Object.keys(cur.points_by_game).forEach(gid => {
        const sc = Number(cur.points_by_game[gid] || 0);
        if (sc > Number(byUser[cur.user_key].points_by_game[gid] || 0)) {
          byUser[cur.user_key].points_by_game[gid] = sc;
        }
      });
    }
    const list = Object.keys(byUser).map(k => {
      const item = byUser[k];
      const tot = sumPointsMap(item.points_by_game);
      return {
        username: item.username,
        player_name: '@' + item.username,
        total_global_points: tot,
        score: tot,
        points_by_game: item.points_by_game,
        credits_balance: item.credits_balance || 0,
        games_played: Object.keys(item.points_by_game).length
      };
    }).filter(x => x.total_global_points > 0);

    list.sort((a, b) => {
      if (b.total_global_points !== a.total_global_points) return b.total_global_points - a.total_global_points;
      if (b.games_played !== a.games_played) return b.games_played - a.games_played;
      return a.username.localeCompare(b.username);
    });
    return list;
  }

  async function fetchGlobalLeaderboard(webhookUrl, username) {
    const url = resolveSafeWebhookUrl(webhookUrl || _cfg.webhookUrl);
    const auth = getAuthState();
    const uname = String(username || auth.username || '').trim();
    if (!url || !uname) return { ok: false, auth_required: true, leaderboard: [] };
    try {
      const isCf = url.startsWith('https://api.abhikism.com/');
      let data = null;
      if (auth.sessionToken || isCf) {
        const gpPayload = {
          action: 'global_points_leaderboard',
          game_id: 'global_points',
          username: uname,
          dry_run: true
        };
        if (auth.sessionToken) gpPayload.session_token = auth.sessionToken;
        data = await postJson(gpPayload, false);
        if (data && data.status === 'AUTH_REQUIRED') {
          return { ok: false, auth_required: true, leaderboard: [] };
        }
      }
      if (data && data.action === 'global_points_leaderboard' && Array.isArray(data.leaderboard)) {
        const merged = mergeLocalIntoGlobalList(data.leaderboard);
        return { ok: true, mode: 'global_points', schema_version: data.schema_version || '6.0-cf-d1', leaderboard: merged, live_games: data.live_games || [] };
      }
      if (isCf) {
        return { ok: false, auth_required: true, leaderboard: [] };
      }
      // Backwards-compat fallback while live GAS is still v5.5 (v5.5 answers dry_run:true without leaderboard array)
      const sep = url.includes('?') ? '&' : '?';
      const resp = await fetch(`${url}${sep}action=global_points_leaderboard&game_id=global_points&username=${encodeURIComponent(uname)}&t=${Date.now()}`, { cache: 'no-store' });
      data = await resp.json();
      if (data && data.status === 'AUTH_REQUIRED') {
        return { ok: false, auth_required: true, leaderboard: [] };
      }
      if (data && data.action === 'global_points_leaderboard' && Array.isArray(data.leaderboard)) {
        const merged = mergeLocalIntoGlobalList(data.leaderboard);
        return { ok: true, mode: 'global_points', schema_version: data.schema_version || '5.5', leaderboard: merged, live_games: data.live_games || [] };
      }
      const fallbackResp = await fetch(`${url}${sep}game_id=all&username=${encodeURIComponent(uname)}&t=${Date.now()}`, { cache: 'no-store' });
      const fbData = await fallbackResp.json();
      const aggregated = aggregateRowsToGlobal((fbData && fbData.leaderboard) || []);
      return { ok: true, mode: 'global_points', schema_version: '4.3-aggregated', leaderboard: aggregated, live_games: (fbData && fbData.live_games) || [] };
    } catch (err) {
      return { ok: false, error: String(err && err.message ? err.message : err), leaderboard: [] };
    }
  }

  function mergeLocalIntoGlobalList(rows) {
    const list = Array.isArray(rows) ? rows.map(r => Object.assign({}, r, { points_by_game: Object.assign({}, r.points_by_game || {}) })) : [];
    // v1.2.0: Only overlay local profile in Engine Sandbox mode (where live writes are blocked);
    // on Frame/Live, trust the authoritative cloud leaderboard so cleared scores never reappear.
    if (!isSandboxMode()) return list;
    const cur = getProfile();
    if (cur.is_guest || !cur.user_key || cur.total_global_points <= 0) return list;
    let found = list.find(r => String(r.username || '').trim().toLowerCase().replace(/^@+/, '') === cur.user_key);
    if (!found) {
      found = {
        username: cur.username,
        player_name: '@' + cur.username,
        total_global_points: 0,
        score: 0,
        points_by_game: {},
        credits_balance: cur.credits_balance || 0,
        games_played: 0
      };
      list.push(found);
    }
    Object.keys(cur.points_by_game).forEach(gid => {
      const sc = Number(cur.points_by_game[gid] || 0);
      if (sc > Number(found.points_by_game[gid] || 0)) found.points_by_game[gid] = sc;
    });
    found.total_global_points = sumPointsMap(found.points_by_game);
    found.score = found.total_global_points;
    found.games_played = Object.keys(found.points_by_game).length;
    list.sort((a, b) => {
      if (b.total_global_points !== a.total_global_points) return b.total_global_points - a.total_global_points;
      return String(a.username || '').localeCompare(String(b.username || ''));
    });
    return list;
  }

  function onChange(fn) {
    if (typeof fn === 'function') _listeners.push(fn);
  }

  function hasPendingGuestRun() {
    return Boolean(_pendingGuestRun && (_pendingGuestRun.score > 0 || _pendingGuestRun.progress_snapshot));
  }

  root.ABHIKISM_PLAYER_SYNC = {
    version: VERSION,
    VERSION: VERSION,
    configure: configure,
    hydrate: hydrate,
    ensureHydrated: ensureHydrated,
    getProfile: getProfile,
    getSavedProgress: getSavedProgress,
    scheduleSave: scheduleSave,
    flushNow: flushNow,
    clearSavedProgress: clearSavedProgress,
    claimPendingGuestRun: claimPendingGuestRun,
    getPendingGuestRun: getPendingGuestRun,
    hasPendingGuestRun: hasPendingGuestRun,
    hasWatchedIntro: hasWatchedIntro,
    markIntroWatched: markIntroWatched,
    fetchGlobalLeaderboard: fetchGlobalLeaderboard,
    isHydrating: function () { return _hydrating; },
    onChange: onChange
  };
})(window);
