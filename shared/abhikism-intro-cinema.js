/* #abhikism Shared Cinematic Intro Cinema Player v1.0.0
 * Hybrid 3-10s in-game intro player:
 *  - Default: YouTube IFrame Embed (zero page exit; auto-closes 0.35s before end to avoid suggested videos)
 *  - Fallback: Native HTML5 <video playsinline>
 *  - Plays automatically ONLY once per (game_id, intro_version) via ABHIKISM_PLAYER_SYNC
 *  - Always rewatchable via "Watch Intro" CTA on Cover Slate & Dock
 *  - Gracefully dormant when no media URL/ID is configured yet (zero blank overlays),
 *    while supporting ?test_intro=1 (and optional ?test_intro_yt=<id>) for QA verification.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  let _cfg = {
    gameId: '',
    title: '',
    tagline: '',
    introConfig: null,
    onBeforeOpen: null,
    onAfterClose: null
  };
  let _overlayEl = null;
  let _ytApiPromise = null;
  let _activeCleanup = null;
  let _isOpen = false;

  function getQueryParams() {
    try {
      return new URLSearchParams(window.location.search || '');
    } catch (_) {
      return new URLSearchParams('');
    }
  }

  function isNonProdHost() {
    try {
      const h = String(root.location && root.location.hostname || '').toLowerCase();
      return ['localhost', '127.0.0.1', '[::1]'].includes(h) || h.endsWith('.pages.dev');
    } catch (_) {
      return false;
    }
  }

  function isTestMode() {
    if (!isNonProdHost()) return false;
    const qp = getQueryParams();
    const testYt = (qp.get('test_intro_yt') || '').trim();
    return qp.get('test_intro') === '1' || /^[A-Za-z0-9_-]{11}$/.test(testYt);
  }

  function detectOrientation(qp) {
    if (isNonProdHost()) {
      const forced = (qp && qp.get('test_intro_orient') || '').trim().toLowerCase();
      if (forced === 'vertical' || forced === 'portrait') return 'vertical';
      if (forced === 'horizontal' || forced === 'landscape') return 'horizontal';
    }
    return (window.innerHeight > window.innerWidth) ? 'vertical' : 'horizontal';
  }

  function resolveConfig() {
    const base = (_cfg.introConfig && typeof _cfg.introConfig === 'object') ? _cfg.introConfig : {};
    const qp = getQueryParams();
    const orient = detectOrientation(qp);
    const nonProd = isNonProdHost();
    const rawTestYt = nonProd ? (qp.get('test_intro_yt') || '').trim() : '';
    const testYt = /^[A-Za-z0-9_-]{11}$/.test(rawTestYt) ? rawTestYt : '';
    const testFlag = nonProd && qp.get('test_intro') === '1';

    if (testYt) {
      return {
        version: String(base.version || 'v1') + '_test',
        source: 'youtube',
        youtube_id: testYt,
        video_url: '',
        duration_sec: Number(base.duration_sec || 8) || 8,
        orientation: orient,
        mode: 'youtube'
      };
    }

    const ytHoriz = String(base.youtube_id_horizontal || base.youtube_id || '').trim();
    const ytVert = String(base.youtube_id_vertical || '').trim();
    const vidHoriz = String(base.video_url_horizontal || base.video_url || '').trim();
    const vidVert = String(base.video_url_vertical || '').trim();

    const preferVert = (orient === 'vertical');
    const ytId = preferVert ? (ytVert || ytHoriz) : (ytHoriz || ytVert);
    const vidUrl = preferVert ? (vidVert || vidHoriz) : (vidHoriz || vidVert);
    const chosenOrient = (preferVert && (ytVert || vidVert))
      ? 'vertical'
      : ((!preferVert && (ytHoriz || vidHoriz)) ? 'horizontal' : ((ytVert || vidVert) && !(ytHoriz || vidHoriz) ? 'vertical' : orient));
    const src = String(base.source || 'youtube').trim().toLowerCase();

    if (src === 'video' && vidUrl) {
      return {
        version: String(base.version || 'v1'),
        source: 'video',
        youtube_id: '',
        video_url: vidUrl,
        duration_sec: Number(base.duration_sec || 8) || 8,
        orientation: chosenOrient,
        mode: 'video'
      };
    }
    if (ytId) {
      return {
        version: String(base.version || 'v1'),
        source: 'youtube',
        youtube_id: ytId,
        video_url: vidUrl,
        duration_sec: Number(base.duration_sec || 8) || 8,
        orientation: chosenOrient,
        mode: 'youtube'
      };
    }
    if (vidUrl) {
      return {
        version: String(base.version || 'v1'),
        source: 'video',
        youtube_id: '',
        video_url: vidUrl,
        duration_sec: Number(base.duration_sec || 8) || 8,
        orientation: chosenOrient,
        mode: 'video'
      };
    }
    if (testFlag) {
      return {
        version: String(base.version || 'v1') + '_test',
        source: 'preview_card',
        youtube_id: '',
        video_url: '',
        duration_sec: 5,
        orientation: orient,
        mode: 'preview_card'
      };
    }
    return null;
  }

  function hasConfiguredIntro() {
    return Boolean(resolveConfig());
  }

  function syncWatchIntroButtons() {
    const visible = hasConfiguredIntro();
    document.querySelectorAll('[data-abk-watch-intro="1"]').forEach(el => {
      el.style.display = visible ? '' : 'none';
    });
  }

  function configure(opts) {
    _cfg = Object.assign({}, _cfg, opts || {});
    syncWatchIntroButtons();
  }

  function loadYouTubeIframeApi() {
    if (root.YT && root.YT.Player) return Promise.resolve(root.YT);
    if (_ytApiPromise) return _ytApiPromise;
    _ytApiPromise = new Promise((resolve, reject) => {
      const prev = root.onYouTubeIframeAPIReady;
      const timer = setTimeout(() => reject(new Error('YouTube IFrame API timeout')), 8000);
      root.onYouTubeIframeAPIReady = function () {
        clearTimeout(timer);
        if (typeof prev === 'function') {
          try { prev(); } catch (_) {}
        }
        resolve(root.YT);
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Failed to load YouTube IFrame API'));
      };
      document.head.appendChild(tag);
    });
    return _ytApiPromise;
  }

  function ensureOverlay() {
    if (_overlayEl) return _overlayEl;
    const el = document.createElement('div');
    el.id = 'abk-intro-cinema-overlay';
    el.className = 'abk-intro-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Game Cinematic Intro');
    el.innerHTML = `
      <div class="abk-intro-frame">
        <div class="abk-intro-stage" id="abk-intro-stage"></div>
        <div class="abk-intro-bar">
          <div class="abk-intro-meta">
            <span class="abk-intro-label" id="abk-intro-label">Game Intro</span>
            <div class="abk-intro-progress"><div class="abk-intro-progress-fill" id="abk-intro-progress-fill"></div></div>
          </div>
          <div class="abk-intro-controls">
            <button type="button" class="abk-btn compact" id="abk-intro-sound-btn" style="display:none;">Unmute</button>
            <button type="button" class="abk-btn compact primary abk-intro-skip" id="abk-intro-skip-btn">Skip Intro</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(el);
    _overlayEl = el;
    return el;
  }

  function escapeHtml(raw) {
    return String(raw ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function playInternal(conf) {
    if (_isOpen) return Promise.resolve(false);
    _isOpen = true;

    const overlay = ensureOverlay();
    const frameEl = overlay.querySelector('.abk-intro-frame');
    if (frameEl) {
      frameEl.classList.toggle('is-vertical', conf.orientation === 'vertical');
    }
    const stage = document.getElementById('abk-intro-stage');
    const skipBtn = document.getElementById('abk-intro-skip-btn');
    const soundBtn = document.getElementById('abk-intro-sound-btn');
    const labelEl = document.getElementById('abk-intro-label');
    const fillEl = document.getElementById('abk-intro-progress-fill');

    labelEl.textContent = (_cfg.title ? (_cfg.title + ' Intro') : 'Game Intro');
    fillEl.style.transform = 'scaleX(0)';
    soundBtn.style.display = 'none';
    stage.innerHTML = '';

    if (typeof _cfg.onBeforeOpen === 'function') {
      try { _cfg.onBeforeOpen(); } catch (_) {}
    }

    overlay.classList.add('open');

    return new Promise(resolve => {
      let settled = false;
      let pollId = null;
      let safetyId = null;
      let ytPlayer = null;
      let vidEl = null;

      const onKey = (e) => {
        if (e.key === 'Escape') finish('skipped');
      };
      document.addEventListener('keydown', onKey);

      const finish = (reason) => {
        if (settled) return;
        settled = true;
        _isOpen = false;
        _activeCleanup = null;
        document.removeEventListener('keydown', onKey);
        if (pollId) clearInterval(pollId);
        if (safetyId) clearTimeout(safetyId);
        if (ytPlayer && typeof ytPlayer.destroy === 'function') {
          try { ytPlayer.destroy(); } catch (_) {}
        }
        if (vidEl) {
          try { vidEl.pause(); vidEl.src = ''; } catch (_) {}
        }
        stage.innerHTML = '';
        overlay.classList.remove('open');

        if (root.ABHIKISM_PLAYER_SYNC && typeof root.ABHIKISM_PLAYER_SYNC.markIntroWatched === 'function') {
          root.ABHIKISM_PLAYER_SYNC.markIntroWatched(_cfg.gameId, conf.version);
        }
        if (typeof _cfg.onAfterClose === 'function') {
          try { _cfg.onAfterClose(reason); } catch (_) {}
        }
        resolve(true);
      };

      _activeCleanup = () => finish('closed');
      skipBtn.onclick = () => finish('skipped');
      skipBtn.focus();

      const maxDurationMs = Math.max(4000, ((Number(conf.duration_sec) || 8) + 6) * 1000);

      if (conf.mode === 'preview_card') {
        const durMs = Math.max(3000, (Number(conf.duration_sec) || 5) * 1000);
        const started = Date.now();
        stage.innerHTML = `
          <div class="abk-intro-test-card">
            <div class="abk-intro-test-kicker">#abhikism Cinema Intro Preview</div>
            <h3 class="abk-intro-test-title">${escapeHtml(_cfg.title || 'Game World')}</h3>
            <p class="abk-intro-test-sub">${escapeHtml(_cfg.tagline || 'First-time intro playback verified. Attach YouTube ID in games_registry.json when ready.')}</p>
            <div class="abk-intro-test-timer" id="abk-intro-test-timer">00:05</div>
          </div>
        `;
        const timerEl = document.getElementById('abk-intro-test-timer');
        pollId = setInterval(() => {
          const elapsed = Date.now() - started;
          const pct = Math.min(1, elapsed / durMs);
          fillEl.style.transform = `scaleX(${pct.toFixed(4)})`;
          const rem = Math.max(0, Math.ceil((durMs - elapsed) / 1000));
          if (timerEl) timerEl.textContent = `00:0${rem}`;
          if (elapsed >= durMs) finish('ended');
        }, 60);
        return;
      }

      if (conf.mode === 'video' && conf.video_url) {
        vidEl = document.createElement('video');
        vidEl.className = 'abk-intro-video';
        vidEl.src = conf.video_url;
        vidEl.playsInline = true;
        vidEl.setAttribute('playsinline', '');
        vidEl.autoplay = true;
        vidEl.controls = false;
        vidEl.preload = 'auto';
        stage.appendChild(vidEl);

        vidEl.onended = () => finish('ended');
        vidEl.onerror = () => finish('error');
        vidEl.ontimeupdate = () => {
          if (vidEl.duration > 0) {
            fillEl.style.transform = `scaleX(${Math.min(1, vidEl.currentTime / vidEl.duration).toFixed(4)})`;
          }
        };

        const p = vidEl.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            vidEl.muted = true;
            soundBtn.style.display = 'inline-flex';
            soundBtn.textContent = 'Unmute';
            soundBtn.onclick = () => {
              vidEl.muted = false;
              soundBtn.style.display = 'none';
            };
            vidEl.play().catch(() => finish('autoplay_blocked'));
          });
        }
        safetyId = setTimeout(() => finish('timeout'), maxDurationMs);
        return;
      }

      // Default mode: YouTube IFrame Embed
      const holder = document.createElement('div');
      holder.id = 'abk-intro-yt-mount-' + Date.now();
      holder.className = 'abk-intro-yt-mount';
      stage.appendChild(holder);

      safetyId = setTimeout(() => finish('timeout'), maxDurationMs);

      loadYouTubeIframeApi().then(YT => {
        if (settled) return;
        ytPlayer = new YT.Player(holder.id, {
          videoId: conf.youtube_id,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            controls: 0,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            iv_load_policy: 3,
            disablekb: 1,
            fs: 0,
            origin: window.location.origin
          },
          events: {
            onReady: function (ev) {
              try {
                ev.target.playVideo();
                // Show unmute toggle if browser starts muted
                setTimeout(() => {
                  if (settled || !ytPlayer) return;
                  try {
                    if (typeof ytPlayer.isMuted === 'function' && ytPlayer.isMuted()) {
                      soundBtn.style.display = 'inline-flex';
                      soundBtn.textContent = 'Unmute';
                      soundBtn.onclick = () => {
                        try { ytPlayer.unMute(); } catch (_) {}
                        soundBtn.style.display = 'none';
                      };
                    }
                  } catch (_) {}
                }, 450);
              } catch (_) {}
            },
            onStateChange: function (ev) {
              if (ev.data === YT.PlayerState.ENDED) {
                finish('ended');
              }
            },
            onError: function () {
              finish('yt_error');
            }
          }
        });

        pollId = setInterval(() => {
          if (settled || !ytPlayer || typeof ytPlayer.getCurrentTime !== 'function') return;
          try {
            const cur = Number(ytPlayer.getCurrentTime() || 0);
            const dur = Number(ytPlayer.getDuration() || conf.duration_sec || 0);
            if (dur > 0) {
              fillEl.style.transform = `scaleX(${Math.min(1, cur / dur).toFixed(4)})`;
              // Close cleanly 0.35s before end so YouTube related-videos grid never flashes
              if (cur > 1 && (dur - cur) <= 0.35) {
                finish('ended_early');
              }
            }
          } catch (_) {}
        }, 120);
      }).catch(() => {
        finish('yt_api_unavailable');
      });
    });
  }

  async function maybePlayOnStart() {
    const conf = resolveConfig();
    if (!conf) return false;
    const alreadyWatched = (root.ABHIKISM_PLAYER_SYNC && typeof root.ABHIKISM_PLAYER_SYNC.hasWatchedIntro === 'function')
      ? root.ABHIKISM_PLAYER_SYNC.hasWatchedIntro(_cfg.gameId, conf.version)
      : false;
    if (alreadyWatched) return false;
    return await playInternal(conf);
  }

  async function replay() {
    const conf = resolveConfig();
    if (!conf) return false;
    return await playInternal(conf);
  }

  function close() {
    if (typeof _activeCleanup === 'function') _activeCleanup();
  }

  root.ABHIKISM_INTRO = {
    version: VERSION,
    VERSION: VERSION,
    configure: configure,
    hasConfiguredIntro: hasConfiguredIntro,
    isTestMode: isTestMode,
    syncWatchIntroButtons: syncWatchIntroButtons,
    maybePlayOnStart: maybePlayOnStart,
    replay: replay,
    close: close
  };
})(window);
