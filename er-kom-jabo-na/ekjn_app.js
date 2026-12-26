import { createEKJNGameEngine, EKJN_REALMS, EKJN_TRUE_LYRICS } from './ekjn_engine.js?v=1.0.0';

/* =========================================================================
 * #abhikism — Er Kom Jabo Na: Five Realms of Sound (v1.0.0)
 * Production Game Shell Controller
 *   - Direct YouTube Music YT.Player (Es8vNStdDZA) + seamless .m4a fallback
 *   - Adaptive older-phone/iOS governance (ABHIKISM_PERF)
 *   - Unified Cloud Auth + Player Sync + Cross-Game Leaderboard
 *   - 9:16 Collector Certificate (1080x1920) + iOS Blob Export + DPDP Step 2
 *   - Hover-Expanding Security-Screened Feedback + 5-Realms Codex
 * ========================================================================= */

const CURRENT_GAME_ID = 'er-kom-jabo-na';
const CURRENT_GAME_TITLE = 'Er Kom Jabo Na: Five Realms of Sound';
const CURRENT_SONG_ID = 'er-kom-jabo-na';
const CURRENT_GAME_CATEGORY = 'song';
const GAME_VERSION = 'v1.0.0';
const SESSION_STORAGE_KEY = 'abhikism_dbg_active_session';
const LEGACY_SESSION_STORAGE_KEY = 'abhikism_dbg_auth_session_v1';
const DEFAULT_CLOUD_WEBHOOK_URL = 'https://api.abhikism.com/';

function isLocalhostHost() {
  const h = String(window.location.hostname || '').toLowerCase();
  return ['localhost', '127.0.0.1', '[::1]'].includes(h);
}

function isNonProdHost() {
  const h = String(window.location.hostname || '').toLowerCase();
  return isLocalhostHost() || h.endsWith('.pages.dev');
}

const EKJN_DSP = {
  youtubeMusicId: 'Es8vNStdDZA',
  youtubeLyricVideoId: 'yFreERQQyFQ',
  appleMusicUrl: 'https://music.apple.com/us/album/er-kom-jabo-na-feat-shadaab-hashmi/1183617846?i=1183617981&uo=4',
  appleMusicEmbed: 'https://embed.music.apple.com/us/album/er-kom-jabo-na-feat-shadaab-hashmi/1183617846?i=1183617981&theme=dark',
  spotifyUrl: 'https://open.spotify.com/search/isrc:QZ22B1934358'
};

const GAME_VERSION_CHANGELOG = [
  {
    version: 'v1.0.0',
    date: '2026-12-25',
    summary: 'Launch release: unified 5-realm single-WebGL engine (Under Earth, Underwater, Mountain A-Ridge, Silky Fresnel Helix, Velvet Eclipse Mirage), Option A Smoked Obsidian Glass pills, E-Minor resonant WebAudio laser SFX, direct YouTube Music streaming (Es8vNStdDZA), Sonic Velocity Index scoring, and 3-strike Level 1 reset.'
  }
];

const EKJN_LIVE_GAMES = [
  { game_id: 'er-kom-jabo-na', game_title: 'Er Kom Jabo Na', song_title: 'Er Kom Jabo Na', current_version: GAME_VERSION, status: 'live', play_url: '../er-kom-jabo-na/index.html', song_url: 'https://songs.abhikism.com/er-kom-jabo-na/' },
  { game_id: 'taar-kata-ektara', game_title: 'Taar Kata Ektara', song_title: 'Taar Kata Ektara', current_version: 'v2.2.1', status: 'live', play_url: '../taar-kata-ektara/index.html', song_url: 'https://songs.abhikism.com/taar-kata-ektara/' },
  { game_id: 'daakbaksher-gaan', game_title: 'DaakBaksher Gaan', song_title: 'DaakBaksher Gaan', current_version: 'v9.2.1', status: 'live', play_url: '../daakbaksher-gaan/index.html', song_url: 'https://songs.abhikism.com/daakbaksher-gaan/' }
];

const IS_AUTOTEST_ENV = isNonProdHost() && /(?:[?&]autotest=1(?:&|$))/.test(window.location.search);

const perfGov = (window.ABHIKISM_PERF && typeof window.ABHIKISM_PERF.createGovernor === 'function')
  ? window.ABHIKISM_PERF.createGovernor({ gameId: CURRENT_GAME_ID, isAutotest: IS_AUTOTEST_ENV })
  : {
      getTier: () => 3,
      getProfile: () => ({
        tier: 3, tierName: 'ULTRA', maxDpr: 2, maxPixels: 1850000, canvasFps: 60,
        isTouchMobile: false, isIOS: false, isLite: false, isUltraLite: false, ytQuality: 'small',
        computeDpr: () => Math.min(window.devicePixelRatio || 1, 2)
      }),
      recordFrame: () => {},
      onTierChange: () => () => {},
      forceTier: () => {},
      getTelemetry: () => ({ tier: 3, tierName: 'ULTRA' }),
      simulateStress: () => ({ tier: 0, tierName: 'LITE' })
    };

const appState = {
  started: false,
  calibrated: false,
  level: 1,
  highestLevelCleared: 0,
  wordsCollected: 0,
  targetWords: 5,
  wrongStreak: 0,
  score: 0,
  bestRunScore: 0,
  elapsedMs: 0,
  scriptMode: 'bilingual',
  sfxOn: true,
  levelCompleteOpen: false,
  threeStrikeOpen: false,
  completedAchievement: null,
  activeCertificateId: '',
  certificateIssued: false,
  isAuthenticated: false,
  loggedInUser: '',
  userRole: 'member',
  emailMasked: '',
  sessionToken: '',
  authMode: 'login',
  selectedLbGameId: CURRENT_GAME_ID,
  lbLevelFilter: 'all',
  lbVersionFilter: 'all',
  lbCachedRows: [],
  selectedFeedbackCategory: 'feedback',
  pendingFeedbackAfterAuth: false,
  pendingCertAfterAuth: false,
  autoAdvanceTimerId: null,
  autoAdvanceCountdownId: null,
  echoTimerId: null,
  resumeChecked: false
};

/* =========================================================================
 * 1. DIRECT YOUTUBE MUSIC STREAMING (Es8vNStdDZA) + SEAMLESS .M4A FALLBACK
 * ========================================================================= */
const fallbackAudioEl = document.getElementById('ekjn-audio-loop');
let audioEngineMode = 'youtube';
let ytApiInjected = false;
let ytPlayer = null;
let ytReady = false;
let ytWantedPlay = false;
let ytActuallyPlaying = false;
let ytSawBuffering = false;
let ytWatchdogTimer = null;
let songMuted = false;
let activeEmbed = 'youtube';
let fallbackAudioUnlocked = false;
let fallbackNeedsGesture = false;
let fallbackReason = '';
let lastGesturePlayRetryTs = 0;

function isTrayExternalAudioActive() {
  const tray = document.getElementById('soundtrackTray');
  return Boolean(tray && tray.classList.contains('open') && activeEmbed !== 'youtube');
}

function isAnySoundtrackPlaying() {
  if (audioEngineMode === 'fallback') return Boolean(fallbackAudioEl && !fallbackAudioEl.paused);
  return ytActuallyPlaying;
}

function postYtCommand(funcName, args) {
  try {
    const ifr = (ytPlayer && typeof ytPlayer.getIframe === 'function')
      ? ytPlayer.getIframe()
      : document.querySelector('#ytApiHost iframe');
    if (ifr && ifr.contentWindow) {
      ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: funcName, args: args || [] }), '*');
    }
  } catch (_) {}
}

function silenceYouTubePlayer() {
  try {
    if (ytPlayer) {
      if (typeof ytPlayer.mute === 'function') ytPlayer.mute();
      if (typeof ytPlayer.pauseVideo === 'function') ytPlayer.pauseVideo();
    }
  } catch (_) {}
  postYtCommand('mute', []);
  postYtCommand('pauseVideo', []);
  ytActuallyPlaying = false;
}

function stopFallbackProbeIfIdle() {
  if (audioEngineMode !== 'fallback' && fallbackAudioEl && !fallbackAudioEl.paused) {
    try { fallbackAudioEl.pause(); } catch (_) {}
  }
}

function unlockFallbackAudioInGesture() {
  if (!fallbackAudioEl || fallbackAudioUnlocked || IS_AUTOTEST_ENV) return;
  try {
    fallbackAudioEl.muted = true;
    fallbackAudioEl.volume = 0;
    const p = fallbackAudioEl.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        fallbackAudioUnlocked = true;
        if (audioEngineMode !== 'fallback') {
          try { fallbackAudioEl.pause(); fallbackAudioEl.currentTime = 0; } catch (_) {}
        }
      }).catch(() => {});
    }
  } catch (_) {}
}

function activateFallbackSoundtrack(reason) {
  if (ytWatchdogTimer) { clearTimeout(ytWatchdogTimer); ytWatchdogTimer = null; }
  fallbackReason = reason || fallbackReason || 'fallback';
  audioEngineMode = 'fallback';
  silenceYouTubePlayer();
  if (!fallbackAudioEl || IS_AUTOTEST_ENV) return audioEngineMode;
  try {
    fallbackAudioEl.loop = true;
    fallbackAudioEl.volume = 1;
    fallbackAudioEl.muted = Boolean(songMuted);
    if (ytWantedPlay && !songMuted && !isTrayExternalAudioActive()) {
      const p = fallbackAudioEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { fallbackAudioUnlocked = true; fallbackNeedsGesture = false; })
          .catch(() => { fallbackNeedsGesture = true; });
      }
    }
  } catch (_) {
    fallbackNeedsGesture = true;
  }
  return audioEngineMode;
}

function armYouTubePlaybackWatchdog(delayMs) {
  if (IS_AUTOTEST_ENV || audioEngineMode !== 'youtube') return;
  if (ytWatchdogTimer) clearTimeout(ytWatchdogTimer);
  ytWatchdogTimer = setTimeout(() => {
    ytWatchdogTimer = null;
    if (audioEngineMode !== 'youtube' || !ytWantedPlay || songMuted || isTrayExternalAudioActive()) return;
    let st = -99;
    try {
      if (ytReady && ytPlayer && typeof ytPlayer.getPlayerState === 'function') st = ytPlayer.getPlayerState();
    } catch (_) {}
    if (st !== 1 && !ytActuallyPlaying) {
      activateFallbackSoundtrack(ytReady ? ('yt_play_timeout_state_' + st) : 'yt_ready_timeout');
    }
  }, delayMs || 3200);
}

function ensureSoundtrackOnGesture() {
  if (!ytWantedPlay || songMuted || isTrayExternalAudioActive() || IS_AUTOTEST_ENV) return;
  if (audioEngineMode === 'fallback') {
    if (fallbackAudioEl && (fallbackAudioEl.paused || fallbackNeedsGesture)) {
      try {
        fallbackAudioEl.loop = true;
        fallbackAudioEl.volume = 1;
        fallbackAudioEl.muted = false;
        const p = fallbackAudioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => { fallbackAudioUnlocked = true; fallbackNeedsGesture = false; }).catch(() => {});
        }
      } catch (_) {}
    }
    return;
  }
  unlockFallbackAudioInGesture();
  if (ytActuallyPlaying) return;
  const now = performance.now();
  if (now - lastGesturePlayRetryTs < 900) return;
  lastGesturePlayRetryTs = now;
  if (ytReady && ytPlayer && typeof ytPlayer.playVideo === 'function') {
    try {
      ytPlayer.unMute();
      if (typeof ytPlayer.setVolume === 'function') ytPlayer.setVolume(100);
      ytPlayer.playVideo();
    } catch (_) {}
  }
  postYtCommand('unMute', []);
  postYtCommand('playVideo', []);
  if (!ytWatchdogTimer) armYouTubePlaybackWatchdog(2800);
}

function preloadYouTubeSoundtrack() {
  if (IS_AUTOTEST_ENV || ytApiInjected) return;
  if (navigator.onLine === false) {
    fallbackReason = 'navigator_offline';
    audioEngineMode = 'fallback';
    return;
  }
  ytApiInjected = true;
  const mountPlayer = () => {
    if (ytPlayer || audioEngineMode !== 'youtube') return;
    try {
      ytPlayer = new window.YT.Player('ytPlayerMount', {
        height: '113',
        width: '200',
        videoId: EKJN_DSP.youtubeMusicId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          loop: 1,
          playlist: EKJN_DSP.youtubeMusicId,
          playsinline: 1,
          rel: 0,
          enablejsapi: 1,
          origin: window.location.origin
        },
        events: {
          onReady: (ev) => {
            ytReady = true;
            try {
              const ifr = ev.target && typeof ev.target.getIframe === 'function'
                ? ev.target.getIframe()
                : document.querySelector('#ytApiHost iframe');
              if (ifr) {
                ifr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
                ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
              }
              const qHint = (perfGov.getProfile && perfGov.getProfile().ytQuality) || 'small';
              if (ev.target && typeof ev.target.setPlaybackQuality === 'function') {
                ev.target.setPlaybackQuality(qHint);
              }
            } catch (_) {}
            if (audioEngineMode !== 'youtube') {
              silenceYouTubePlayer();
              return;
            }
            if (ytWantedPlay && !isTrayExternalAudioActive()) {
              try {
                if (songMuted) ev.target.mute();
                else {
                  ev.target.unMute();
                  if (typeof ev.target.setVolume === 'function') ev.target.setVolume(100);
                }
                ev.target.playVideo();
              } catch (_) {
                activateFallbackSoundtrack('yt_onready_exception');
                return;
              }
              armYouTubePlaybackWatchdog(2600);
            }
          },
          onStateChange: (ev) => {
            if (audioEngineMode !== 'youtube') {
              silenceYouTubePlayer();
              return;
            }
            const st = ev ? ev.data : null;
            if (st === 1) {
              ytActuallyPlaying = true;
              if (ytWatchdogTimer) { clearTimeout(ytWatchdogTimer); ytWatchdogTimer = null; }
              stopFallbackProbeIfIdle();
            } else if (st === 0 && ytPlayer) {
              try { ytPlayer.seekTo(0, true); ytPlayer.playVideo(); } catch (_) {}
            } else if (st === 3) {
              ytSawBuffering = true;
              if (ytWantedPlay && !ytWatchdogTimer) armYouTubePlaybackWatchdog(4800);
            } else if (st === -1 && ytWantedPlay && ytSawBuffering && !songMuted && !isTrayExternalAudioActive()) {
              activateFallbackSoundtrack('yt_autoplay_rejected');
            } else if (st === 2) {
              ytActuallyPlaying = false;
              if (ytWantedPlay && !songMuted && !isTrayExternalAudioActive() && !document.hidden) {
                try { ytPlayer.playVideo(); } catch (_) {}
              }
            }
          },
          onError: (ev) => {
            const code = (ev && ev.data !== undefined) ? ev.data : 'unknown';
            activateFallbackSoundtrack('yt_error_' + String(code));
          }
        }
      });
    } catch (_) {
      if (ytWantedPlay) activateFallbackSoundtrack('yt_init_exception');
    }
  };
  if (window.YT && typeof window.YT.Player === 'function') {
    mountPlayer();
    return;
  }
  window.onYouTubeIframeAPIReady = mountPlayer;
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  tag.async = true;
  tag.onerror = () => {
    if (ytWantedPlay) activateFallbackSoundtrack('yt_api_script_error');
    else audioEngineMode = 'fallback';
  };
  document.head.appendChild(tag);
}

function initYouTubeSoundtrack() {
  if (IS_AUTOTEST_ENV) return;
  ytWantedPlay = true;
  if (audioEngineMode === 'fallback') {
    activateFallbackSoundtrack(fallbackReason || 'fallback_mode');
    return;
  }
  unlockFallbackAudioInGesture();
  preloadYouTubeSoundtrack();
  if (ytReady && ytPlayer && typeof ytPlayer.playVideo === 'function') {
    try {
      if (songMuted) ytPlayer.mute();
      else {
        ytPlayer.unMute();
        if (typeof ytPlayer.setVolume === 'function') ytPlayer.setVolume(100);
      }
      ytPlayer.playVideo();
    } catch (_) {
      activateFallbackSoundtrack('yt_play_exception');
      return;
    }
  }
  postYtCommand(songMuted ? 'mute' : 'unMute', []);
  postYtCommand('playVideo', []);
  armYouTubePlaybackWatchdog(3200);
}

function getAudioHealthSnapshot() {
  let ytState = null;
  let ytTime = null;
  try {
    if (ytReady && ytPlayer) {
      if (typeof ytPlayer.getPlayerState === 'function') ytState = ytPlayer.getPlayerState();
      if (typeof ytPlayer.getCurrentTime === 'function') ytTime = +Number(ytPlayer.getCurrentTime() || 0).toFixed(2);
    }
  } catch (_) {}
  return {
    youtubeMusicId: EKJN_DSP.youtubeMusicId,
    mode: audioEngineMode,
    wantedPlay: ytWantedPlay,
    muted: songMuted,
    ytReady,
    ytActuallyPlaying,
    ytState,
    ytTime,
    fallbackUnlocked: fallbackAudioUnlocked,
    fallbackPaused: fallbackAudioEl ? fallbackAudioEl.paused : true,
    fallbackTime: fallbackAudioEl ? +Number(fallbackAudioEl.currentTime || 0).toFixed(2) : 0,
    fallbackDuration: fallbackAudioEl && isFinite(fallbackAudioEl.duration) ? +fallbackAudioEl.duration.toFixed(2) : null,
    fallbackReason
  };
}

function syncTrayIframes(isOpen, provider) {
  const map = {
    youtube: 'youtube-embed-iframe',
    lyric: 'lyric-embed-iframe',
    apple: 'apple-music-embed-iframe'
  };
  for (const [k, id] of Object.entries(map)) {
    const ifr = document.getElementById(id);
    if (!ifr) continue;
    const src = ifr.getAttribute('data-src');
    if (isOpen && k === provider && src) {
      if (ifr.getAttribute('src') !== src) ifr.setAttribute('src', src);
    } else if (ifr.getAttribute('src') !== 'about:blank') {
      ifr.setAttribute('src', 'about:blank');
    }
  }
  if (isOpen && provider !== 'youtube') {
    if (audioEngineMode === 'youtube' && ytReady && ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
      try { ytPlayer.pauseVideo(); } catch (_) {}
    }
    if (fallbackAudioEl && !fallbackAudioEl.paused) {
      try { fallbackAudioEl.pause(); } catch (_) {}
    }
  } else if (!isOpen && ytWantedPlay && !songMuted) {
    if (audioEngineMode === 'youtube' && ytReady && ytPlayer && typeof ytPlayer.playVideo === 'function') {
      try { ytPlayer.unMute(); ytPlayer.playVideo(); } catch (_) {}
    } else if (audioEngineMode === 'fallback' && fallbackAudioEl && fallbackAudioEl.paused) {
      try { fallbackAudioEl.muted = false; fallbackAudioEl.play().catch(() => {}); } catch (_) {}
    }
  }
}

window.toggleSoundtrackTray = function () {
  const tray = document.getElementById('soundtrackTray');
  const open = tray.classList.toggle('open');
  syncTrayIframes(open, activeEmbed);
};

window.switchEmbedProvider = function (p) {
  activeEmbed = p;
  ['youtube', 'lyric', 'apple', 'spotify'].forEach((k) => {
    const t = document.getElementById('tab-embed-' + k);
    const pane = document.getElementById('embed-pane-' + k);
    if (t) t.classList.toggle('active', k === p);
    if (pane) pane.style.display = (k === p) ? 'block' : 'none';
  });
  const open = document.getElementById('soundtrackTray').classList.contains('open');
  syncTrayIframes(open, p);
};

window.restartSongFromBeginning = function () {
  if (audioEngineMode === 'fallback' && fallbackAudioEl) {
    try {
      fallbackAudioEl.currentTime = 0;
      fallbackAudioEl.muted = Boolean(songMuted);
      if (!songMuted) fallbackAudioEl.play().catch(() => {});
    } catch (_) {}
  } else if (ytReady && ytPlayer && typeof ytPlayer.seekTo === 'function') {
    try { ytPlayer.seekTo(0, true); ytPlayer.playVideo(); } catch (_) {}
  }
  showEcho('Er Kom Jabo Na restarted from 0:00');
};

function syncMuteSongUi() {
  const trayBtn = document.getElementById('btnMuteSong');
  if (trayBtn) trayBtn.textContent = `Song: ${songMuted ? 'OFF' : 'ON'}`;
  const hudBtn = document.getElementById('btnHudMuteSong');
  const hudLbl = document.getElementById('btnHudMuteLbl');
  const icoOn = document.getElementById('icoHudMuteOn');
  const icoOff = document.getElementById('icoHudMuteOff');
  if (hudBtn) {
    hudBtn.classList.toggle('is-muted', Boolean(songMuted));
    hudBtn.setAttribute('aria-pressed', songMuted ? 'true' : 'false');
    hudBtn.setAttribute('title', songMuted ? 'Unmute Song (Shortcut: M)' : 'Mute Song (Shortcut: M)');
  }
  if (hudLbl) hudLbl.textContent = songMuted ? 'Muted' : 'Mute';
  if (icoOn) icoOn.style.display = songMuted ? 'none' : '';
  if (icoOff) icoOff.style.display = songMuted ? '' : 'none';
}

window.toggleSongMute = function () {
  songMuted = !songMuted;
  if (songMuted) stopFallbackProbeIfIdle();
  syncMuteSongUi();
  if (audioEngineMode === 'fallback' && fallbackAudioEl) {
    fallbackAudioEl.muted = Boolean(songMuted);
    if (!songMuted && ytWantedPlay && fallbackAudioEl.paused) {
      fallbackAudioEl.play().catch(() => {});
    }
  } else if (ytReady && ytPlayer) {
    try {
      if (songMuted) ytPlayer.mute();
      else {
        ytPlayer.unMute();
        if (ytWantedPlay && !ytActuallyPlaying) ytPlayer.playVideo();
      }
    } catch (_) {}
  }
  return songMuted;
};

window.toggleSfx = function () {
  appState.sfxOn = !appState.sfxOn;
  engine.setSfxEnabled(appState.sfxOn);
  const btn = document.getElementById('btnSfxToggle');
  if (btn) btn.textContent = `Sonic SFX: ${appState.sfxOn ? 'ON' : 'OFF'}`;
};

/* =========================================================================
 * 2. UTILITIES, ECHO TOAST & VIEWPORT / MOBILE SAFARI CALIBRATION
 * ========================================================================= */
function formatElapsedTime(ms) {
  const clamped = Math.max(0, Math.round(Number(ms) || 0));
  const totalSec = Math.floor(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor((clamped % 1000) / 100);
  return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}.${tenths}`;
}

function showEcho(html, isPenalty = false) {
  const el = document.getElementById('lyricEcho');
  const center = document.getElementById('hudCenter');
  if (!el) return;
  el.innerHTML = html;
  el.classList.toggle('penalty', Boolean(isPenalty));
  el.classList.add('show');
  if (center) center.classList.add('echo-active');
  if (appState.echoTimerId) clearTimeout(appState.echoTimerId);
  appState.echoTimerId = setTimeout(() => {
    el.classList.remove('show');
    if (center) center.classList.remove('echo-active');
  }, 2100);
}

function flashPenaltyEdge() {
  const pf = document.getElementById('penaltyFlash');
  if (!pf) return;
  pf.classList.add('hit');
  setTimeout(() => pf.classList.remove('hit'), 260);
}

function anyModalOpen() {
  if (appState.threeStrikeOpen) return true;
  return ['authModal', 'leaderboardModal', 'certModal', 'codexModal', 'feedbackModal', 'abk-points-modal'].some((id) => {
    const el = document.getElementById(id);
    return Boolean(el && el.classList.contains('open'));
  });
}

function isTypingInFormField() {
  const ae = document.activeElement;
  return Boolean(ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT'));
}

function isTouchDevice() {
  return Boolean(
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window ||
    (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
    window.innerWidth <= 820 ||
    window.innerHeight <= 520
  );
}

function syncTouchControlsVisibility() {
  const layer = document.getElementById('touchLayer');
  if (layer) layer.classList.toggle('visible', isTouchDevice());
}

function syncViewportBounds() {
  const vv = window.visualViewport;
  const top = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
  const h = Math.max(240, Math.round(vv ? vv.height : window.innerHeight));
  const bottom = vv ? Math.max(0, Math.round(window.innerHeight - (top + h))) : 0;
  const root = document.documentElement.style;
  root.setProperty('--vv-top', `${top}px`);
  root.setProperty('--vv-height', `${h}px`);
  root.setProperty('--vv-bottom', `${bottom}px`);
  if (!isTypingInFormField() && (window.scrollY !== 0 || window.scrollX !== 0)) {
    try { window.scrollTo(0, 0); } catch (_) {}
  }
}

window.recalibrateUI = function (opts = {}) {
  const manual = Boolean(opts && opts.manual);
  if (manual) {
    resetTouchInputs();
    ensureSoundtrackOnGesture();
  }
  syncViewportBounds();
  syncTouchControlsVisibility();
  engine.resizeAll();
  if (manual) showEcho('Display and touch controls calibrated');
};

function syncFullscreenLabel() {
  const lbl = document.getElementById('btnFullscreenLbl');
  if (!lbl) return;
  const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement || document.body.classList.contains('cinema-focus'));
  lbl.textContent = active ? 'Exit' : 'Full';
}

window.toggleFullscreenView = async function () {
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  const docEl = document.documentElement;
  const canNativeFs = Boolean(
    (document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
    (docEl.requestFullscreen || docEl.webkitRequestFullscreen)
  );
  if (canNativeFs) {
    try {
      if (fsEl) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        if (docEl.requestFullscreen) await docEl.requestFullscreen();
        else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
      }
      syncFullscreenLabel();
      setTimeout(() => engine.resizeAll(), 120);
      return;
    } catch (_) {}
  }
  document.body.classList.toggle('cinema-focus');
  syncFullscreenLabel();
  engine.resizeAll();
};

function resolveGamesHubHref() {
  const host = (window.location.hostname || '').toLowerCase();
  if (host === 'games.abhikism.com') return '/';
  if (host === 'songs.abhikism.com' || host.endsWith('.abhikism.com')) return 'https://games.abhikism.com/';
  return '../index.html';
}

window.navigateToGamesHub = function (ev) {
  const targetEl = ev && ev.currentTarget ? ev.currentTarget : document.getElementById('linkAllGames');
  const href = resolveGamesHubHref();
  if (targetEl) targetEl.setAttribute('href', href);
  return true;
};

/* =========================================================================
 * 3. BOOT SINGLE-WEBGL 5-REALM ENGINE & WIRE LIVE HUD TELEMETRY
 * ========================================================================= */
function syncHudFromSnapshot(snap) {
  if (!snap) return;
  appState.level = snap.level;
  appState.highestLevelCleared = snap.highestLevelCleared;
  appState.wordsCollected = snap.wordsCollected;
  appState.targetWords = snap.targetWords;
  appState.wrongStreak = snap.wrongStreak;
  appState.score = snap.score;
  appState.bestRunScore = Math.max(appState.bestRunScore, snap.bestRunScore);
  appState.elapsedMs = snap.totalElapsedMs;

  const realm = EKJN_REALMS[Math.max(0, Math.min(4, snap.level - 1))];
  const crest = document.getElementById('worldCrest');
  const rule = document.getElementById('worldRule');
  if (crest) crest.textContent = realm.crest;
  if (rule) rule.textContent = snap.stuckTimer > 0 ? `Frozen ${snap.stuckTimer.toFixed(1)}s — Strafe away or zap right lyrics!` : realm.whisper;

  const stLvl = document.getElementById('stLvl');
  const stProg = document.getElementById('stProg');
  const stSpeedWrong = document.getElementById('stSpeedWrong');
  const stScore = document.getElementById('stScore');
  const stTimer = document.getElementById('stTimer');
  const bar = document.getElementById('realmBar');

  if (stLvl) stLvl.textContent = String(snap.level);
  if (stProg) stProg.textContent = `${snap.wordsCollected} / ${snap.targetWords}`;
  if (stSpeedWrong) {
    const spdStr = snap.surgeMult > 1.5 ? `${snap.forwardVel} m/s (${snap.surgeMult}x)` : `${snap.forwardVel} m/s`;
    stSpeedWrong.textContent = `${spdStr} | ${snap.wrongStreak}/3`;
  }
  if (stScore) stScore.textContent = Number(snap.score || 0).toLocaleString();
  if (stTimer) stTimer.textContent = formatElapsedTime(snap.totalElapsedMs);
  if (bar) {
    const pct = Math.max(0.05, Math.min(1, snap.wordsCollected / Math.max(1, snap.targetWords)));
    bar.style.transform = `scaleX(${pct.toFixed(4)})`;
  }

  const boostBadge = document.getElementById('boostBadge');
  if (boostBadge) {
    boostBadge.classList.toggle('active', Boolean(snap.boosting || snap.surgeMult > 1.6));
    boostBadge.textContent = `25x BOOST (${snap.forwardVel} m/s)`;
  }

  if (window.ABHIKISM_SHELL && typeof window.ABHIKISM_SHELL.syncHudPointsButtons === 'function') {
    window.ABHIKISM_SHELL.syncHudPointsButtons(appState.score);
  }
}

function buildProgressSnapshot(levelJustCleared) {
  const snap = engine.getTelemetry();
  const lvl = snap.level;
  const cleared = levelJustCleared ? Math.max(snap.highestLevelCleared, lvl) : Math.max(snap.highestLevelCleared, lvl - 1);
  const nextLvl = (levelJustCleared && lvl < 5) ? (lvl + 1) : lvl;
  const nextRealm = EKJN_REALMS[nextLvl - 1] || EKJN_REALMS[0];
  return {
    game_version: GAME_VERSION,
    level: nextLvl,
    highest_level_cleared: cleared,
    collected_word_ids: levelJustCleared ? [] : (snap.collectedWordIds || []),
    collected_count: levelJustCleared ? 0 : snap.wordsCollected,
    target_words: nextRealm.words,
    score: Math.round(snap.score || 0),
    raw_word_score: Math.round(snap.rawWordScore || 0),
    streak: Math.round(snap.accurateStreak || 0),
    elapsed_ms: Math.round(snap.totalElapsedMs || 0),
    script_mode: snap.scriptMode || 'bilingual'
  };
}

const engine = createEKJNGameEngine({
  mountEl: document.getElementById('stageMount'),
  fxCanvas: document.getElementById('fxCanvas'),
  perfGov,
  onTelemetry: (snap) => syncHudFromSnapshot(snap),
  onStatus: (msg, isWarn) => {
    showEcho(msg, Boolean(isWarn));
    if (isWarn) flashPenaltyEdge();
  },
  onWordHit: ({ word, wordPts, snapshot }) => {
    syncHudFromSnapshot(snapshot);
    showEcho(`<span class="bn">${word.bn}</span> (${word.rom}) +${wordPts} PTS`, false);
    if (window.ABHIKISM_PLAYER_SYNC && !IS_AUTOTEST_ENV) {
      window.ABHIKISM_PLAYER_SYNC.scheduleSave(buildProgressSnapshot(false), snapshot.score, 'WORD_HIT');
    }
  },
  onWrongHit: ({ word, wrongStreak, snapshot }) => {
    syncHudFromSnapshot(snapshot);
    flashPenaltyEdge();
    if (wrongStreak < 3) {
      showEcho(`Wrong lyric <span class="bn">${word.bn}</span> — Strike ${wrongStreak}/3`, true);
    }
  },
  onLevelComplete: ({ level, realm, speedBonus, snapshot }) => {
    syncHudFromSnapshot(snapshot);
    appState.levelCompleteOpen = true;
    const fmtTime = formatElapsedTime(snapshot.totalElapsedMs);
    appState.completedAchievement = {
      level,
      realmName: realm.name,
      wordsCollected: realm.words,
      targetWords: realm.words,
      score: snapshot.score,
      speedBonus,
      completionTimeMs: snapshot.totalElapsedMs,
      completionTimeFormatted: fmtTime,
      speedLabel: `${realm.cruiseSpeed} m/s`
    };
    if (window.ABHIKISM_PLAYER_SYNC && !IS_AUTOTEST_ENV) {
      const isFinal = level >= 5;
      window.ABHIKISM_PLAYER_SYNC.flushNow(buildProgressSnapshot(true), snapshot.score, isFinal ? 'RUN_COMPLETE' : 'LEVEL_COMPLETE', isFinal);
    }
    showBreakthroughInterlude(realm, fmtTime, speedBonus);
  },
  onThreeStrikeReset: ({ failedLevel, word, preservedBestScore, snapshot }) => {
    syncHudFromSnapshot(snapshot);
    appState.threeStrikeOpen = true;
    flashPenaltyEdge();
    const bestKeep = Math.max(preservedBestScore || 0, appState.bestRunScore || 0);
    appState.bestRunScore = bestKeep;
    if (window.ABHIKISM_PLAYER_SYNC && !IS_AUTOTEST_ENV) {
      window.ABHIKISM_PLAYER_SYNC.clearSavedProgress(CURRENT_GAME_ID, bestKeep, 'THREE_STRIKE_RESET');
    }
    showThreeStrikeOverlay(failedLevel, word, bestKeep, formatElapsedTime(snapshot.totalElapsedMs));
  },
  onCalibProgress: (pct, label) => {
    const fill = document.getElementById('calibFill');
    const txt = document.getElementById('calibText');
    if (fill) fill.style.transform = `scaleX(${Math.max(0.04, pct / 100).toFixed(3)})`;
    if (txt) txt.textContent = label;
  },
  onCalibDone: (snap) => {
    appState.calibrated = true;
    const prof = perfGov.getProfile();
    const wrap = document.getElementById('calibStrip');
    const txt = document.getElementById('calibText');
    const fill = document.getElementById('calibFill');
    const cta = document.getElementById('btnEnterWorld');
    if (fill) fill.style.transform = 'scaleX(1)';
    if (txt) txt.textContent = `Calibrated: ${prof.tierName || 'HIGH'} (${prof.canvasFps || 60}fps, ${Number(snap.dpr || 1).toFixed(1)}x DPR)`;
    if (wrap) wrap.classList.add('ready');
    if (cta) {
      cta.disabled = false;
      cta.textContent = 'Enter Under Earth';
    }
  }
});

perfGov.onTierChange((prof) => {
  if (audioEngineMode === 'youtube' && ytReady && ytPlayer && typeof ytPlayer.setPlaybackQuality === 'function') {
    try { ytPlayer.setPlaybackQuality(prof.ytQuality || 'tiny'); } catch (_) {}
  }
});

/* =========================================================================
 * 4. AUTO-ADVANCE (L1–L4), LEVEL 5 GRAND FINALE & 3-STRIKE RESET OVERLAY
 * ========================================================================= */
function cancelAutoAdvance() {
  if (appState.autoAdvanceTimerId) { clearTimeout(appState.autoAdvanceTimerId); appState.autoAdvanceTimerId = null; }
  if (appState.autoAdvanceCountdownId) { clearInterval(appState.autoAdvanceCountdownId); appState.autoAdvanceCountdownId = null; }
}

function startAutoAdvance(durationMs = 3000) {
  cancelAutoAdvance();
  const totalMs = Math.max(250, Number(durationMs) || 3000);
  const nextLv = appState.level + 1;
  const nextRealm = EKJN_REALMS[nextLv - 1];
  const fillEl = document.getElementById('interludeCountdownFill');
  const textEl = document.getElementById('interludeCountdownText');
  const startedAt = performance.now();
  if (fillEl) fillEl.style.transform = 'scaleX(1)';
  if (textEl) textEl.textContent = `Auto-entering Layer ${nextLv} (${nextRealm.name}) in ${Math.ceil(totalMs / 1000)}s…`;

  appState.autoAdvanceCountdownId = setInterval(() => {
    const rem = Math.max(0, totalMs - (performance.now() - startedAt));
    if (fillEl) fillEl.style.transform = `scaleX(${Math.max(0, Math.min(1, rem / totalMs)).toFixed(4)})`;
    if (textEl) textEl.textContent = `Auto-entering Layer ${nextLv} (${nextRealm.name}) in ${Math.max(1, Math.ceil(rem / 1000))}s…`;
  }, 80);

  appState.autoAdvanceTimerId = setTimeout(() => {
    cancelAutoAdvance();
    if (appState.levelCompleteOpen && appState.level < 5 && !anyModalOpen()) {
      window.proceedNextRealm();
    }
  }, totalMs);
}

function syncFinaleAuthCta() {
  const igBanner = document.getElementById('interludeGuestBanner');
  if (igBanner) igBanner.style.display = appState.isAuthenticated ? 'none' : 'flex';
  const isFinale = appState.levelCompleteOpen && appState.level >= 5;
  if (!isFinale) return;
  const certBtn = document.getElementById('btnInterludeCert');
  const hint = document.getElementById('finaleHint');
  if (certBtn) {
    certBtn.textContent = appState.isAuthenticated ? 'Claim & Download 9:16 Certificate' : 'Download 9:16 Certificate';
  }
  if (hint) {
    hint.textContent = appState.isAuthenticated
      ? `Signed in as @${appState.loggedInUser}. Your score is saved to your Global Points profile. Claim and download your official 9:16 Collector Certificate below, or explore more #abhikism games.`
      : 'You cleared all five realms. Download your 9:16 Collector Certificate below, or sign in to save your progress and carry your points onto the Global Arcade Leaderboard.';
  }
}

function showBreakthroughInterlude(realm, fmtTime, speedBonus) {
  const overlay = document.getElementById('breakthroughOverlay');
  const eyebrow = document.getElementById('interludeEyebrow');
  const title = document.getElementById('interludeTitle');
  const quote = document.getElementById('interludeQuote');
  const meta = document.getElementById('interludeMeta');
  const cdWrap = document.getElementById('interludeCountdownWrap');
  const finaleHint = document.getElementById('finaleHint');
  const finaleLinks = document.getElementById('finaleLinksWrap');
  const btnNext = document.getElementById('btnNextRealm');
  const btnCert = document.getElementById('btnInterludeCert');
  const isFinale = realm.level >= 5;

  overlay.classList.toggle('finale-mode', isFinale);
  if (isFinale) {
    cancelAutoAdvance();
    eyebrow.textContent = 'All 5 Realms Cleared, Velvet Eclipse Conquered';
    title.textContent = 'You Finished Er Kom Jabo Na';
    quote.textContent = realm.quoteBn;
    meta.textContent = `All 5 Realms Complete | Score ${appState.score.toLocaleString()} PTS | Time ${fmtTime}`;
    cdWrap.style.display = 'none';
    finaleHint.style.display = 'block';
    finaleLinks.style.display = 'block';
    btnNext.style.display = 'none';
    btnCert.className = 'cover-cta';
    syncFinaleAuthCta();
  } else {
    const nextR = EKJN_REALMS[realm.level];
    eyebrow.textContent = `Layer ${realm.level}/5 Breakthrough (+${speedBonus} Speed Bonus)`;
    title.textContent = `${realm.name} Cleared`;
    quote.textContent = realm.quoteBn;
    meta.textContent = `Layer ${realm.level}/5 Complete | Score ${appState.score.toLocaleString()} PTS | Time ${fmtTime}`;
    cdWrap.style.display = 'block';
    finaleHint.style.display = 'none';
    finaleLinks.style.display = 'none';
    btnNext.style.display = 'inline-block';
    btnNext.textContent = `Enter Layer ${nextR.level}: ${nextR.name} Now`;
    btnCert.className = 'cover-sub-btn solid-dark';
    btnCert.textContent = `Claim Layer ${realm.level} Certificate`;
    if (!IS_AUTOTEST_ENV) {
      startAutoAdvance(3000);
    } else {
      const fillEl = document.getElementById('interludeCountdownFill');
      const textEl = document.getElementById('interludeCountdownText');
      if (fillEl) fillEl.style.transform = 'scaleX(1)';
      if (textEl) textEl.textContent = `Auto-entering Layer ${nextR.level} (${nextR.name}) in 3s…`;
    }
  }
  const igBanner = document.getElementById('interludeGuestBanner');
  if (igBanner) igBanner.style.display = appState.isAuthenticated ? 'none' : 'flex';
  overlay.classList.add('show');
}

function showThreeStrikeOverlay(failedLevel, word, preservedBestScore, fmtTime) {
  const ov = document.getElementById('threeStrikeOverlay');
  const sub = document.getElementById('strikeSub');
  const copy = document.getElementById('strikeCopy');
  const meta = document.getElementById('strikeMeta');
  if (sub) sub.textContent = `Layer ${failedLevel}/5, 3 Consecutive Wrong Lyrics`;
  if (copy) {
    copy.innerHTML = `Third consecutive decoy (<span class="bn">${word ? word.bn : ''}</span>) resets your active run to Layer 1 (Under Earth). Your highest prior leaderboard score remains safely preserved.`;
  }
  if (meta) meta.textContent = `Preserved Best: ${Number(preservedBestScore || 0).toLocaleString()} PTS | Run Time ${fmtTime}`;
  if (ov) ov.classList.add('show');
}

window.proceedNextRealm = function () {
  cancelAutoAdvance();
  appState.levelCompleteOpen = false;
  document.getElementById('breakthroughOverlay').classList.remove('show', 'finale-mode');
  const wasFinal = appState.level >= 5;
  engine.enterNextLevel();
  if (window.ABHIKISM_PLAYER_SYNC && !IS_AUTOTEST_ENV) {
    if (wasFinal) {
      window.ABHIKISM_PLAYER_SYNC.clearSavedProgress(CURRENT_GAME_ID, appState.bestRunScore, 'REPLAY_START');
    } else {
      window.ABHIKISM_PLAYER_SYNC.scheduleSave(buildProgressSnapshot(false), appState.score, 'LEVEL_START');
    }
  }
};

window.restartFromThreeStrike = function () {
  appState.threeStrikeOpen = false;
  appState.levelCompleteOpen = false;
  document.getElementById('threeStrikeOverlay').classList.remove('show');
  engine.startNewRun(1);
  showEcho('Restarted in Layer 1: Under Earth');
};

window.openAuthFromInterlude = function () { cancelAutoAdvance(); window.openAuthModal(); };
window.openCertFromInterlude = function () { cancelAutoAdvance(); window.openCertModal(); };
window.openLeaderboardFromInterlude = function () { cancelAutoAdvance(); window.openLeaderboardModal(); };
window.openLeaderboardFromStrike = function () {
  appState.threeStrikeOpen = false;
  document.getElementById('threeStrikeOverlay').classList.remove('show');
  window.openLeaderboardModal();
};

/* =========================================================================
 * 5. DESKTOP KEYBOARD & MOBILE TOUCH CONTROLS (STRAFE + # FIRE + 25x BOOST)
 * ========================================================================= */
let _resetDpadFn = null;
function resetTouchInputs() {
  engine.setJoystick(0, 0);
  engine.setBoost(false);
  if (_resetDpadFn) _resetDpadFn();
  const boostBtn = document.getElementById('btnTouchBoost');
  if (boostBtn) boostBtn.classList.remove('active');
  const fireBtn = document.getElementById('btnTouchFire');
  if (fireBtn) fireBtn.classList.remove('active');
}

function bindTouchControls() {
  const dpad = document.getElementById('touchDpad');
  const btns = {
    up: document.getElementById('btnPadUp'),
    down: document.getElementById('btnPadDown'),
    left: document.getElementById('btnPadLeft'),
    right: document.getElementById('btnPadRight')
  };
  let dpadPtrId = null;
  let dpadPtrTs = 0;

  function applyAxes(jx, jy) {
    engine.setJoystick(jx, jy);
    if (btns.up) btns.up.classList.toggle('active', jy > 0.25);
    if (btns.down) btns.down.classList.toggle('active', jy < -0.25);
    if (btns.left) btns.left.classList.toggle('active', jx < -0.25);
    if (btns.right) btns.right.classList.toggle('active', jx > 0.25);
  }
  function clearDpad() {
    dpadPtrId = null;
    dpadPtrTs = 0;
    applyAxes(0, 0);
  }
  _resetDpadFn = clearDpad;

  function updateDpadFromPoint(cx, cy) {
    if (!dpad) return;
    dpadPtrTs = performance.now();
    const r = dpad.getBoundingClientRect();
    const dx = cx - (r.left + r.width / 2);
    const dy = cy - (r.top + r.height / 2);
    const maxR = Math.max(24, r.width * 0.42);
    const jx = Math.max(-1, Math.min(1, dx / maxR));
    const jy = Math.max(-1, Math.min(1, -dy / maxR));
    applyAxes(Math.abs(jx) < 0.14 ? 0 : jx, Math.abs(jy) < 0.14 ? 0 : jy);
  }

  if (dpad) {
    const release = (e) => {
      if (e && dpadPtrId !== null && e.pointerId !== undefined && e.pointerId !== dpadPtrId) return;
      clearDpad();
    };
    dpad.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (dpadPtrId !== null && (performance.now() - dpadPtrTs) < 1400) return;
      ensureSoundtrackOnGesture();
      dpadPtrId = e.pointerId;
      dpadPtrTs = performance.now();
      try { dpad.setPointerCapture(e.pointerId); } catch (_) {}
      updateDpadFromPoint(e.clientX, e.clientY);
    });
    dpad.addEventListener('pointermove', (e) => {
      if (dpadPtrId !== null && e.pointerId === dpadPtrId) {
        e.preventDefault(); e.stopPropagation();
        updateDpadFromPoint(e.clientX, e.clientY);
      }
    });
    dpad.addEventListener('pointerup', release);
    dpad.addEventListener('pointercancel', release);
    dpad.addEventListener('lostpointercapture', release);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  }

  const fireBtn = document.getElementById('btnTouchFire');
  if (fireBtn) {
    fireBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      ensureSoundtrackOnGesture();
      fireBtn.classList.add('active');
      engine.fireBestTarget();
    });
    const endFire = () => fireBtn.classList.remove('active');
    fireBtn.addEventListener('pointerup', endFire);
    fireBtn.addEventListener('pointercancel', endFire);
  }

  const boostBtn = document.getElementById('btnTouchBoost');
  if (boostBtn) {
    let boostPtrId = null;
    const stopBoost = (e) => {
      if (e && boostPtrId !== null && e.pointerId !== undefined && e.pointerId !== boostPtrId) return;
      boostPtrId = null;
      boostBtn.classList.remove('active');
      engine.setBoost(false);
    };
    boostBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      ensureSoundtrackOnGesture();
      boostPtrId = e.pointerId;
      try { boostBtn.setPointerCapture(e.pointerId); } catch (_) {}
      boostBtn.classList.add('active');
      engine.setBoost(true);
    });
    boostBtn.addEventListener('pointerup', stopBoost);
    boostBtn.addEventListener('pointercancel', stopBoost);
    boostBtn.addEventListener('lostpointercapture', stopBoost);
  }
}

function bindKeyboardAndLifecycle() {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      ['feedbackModal', 'authModal', 'certModal', 'leaderboardModal', 'codexModal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.classList.contains('open')) window.closeModal(id);
      });
      return;
    }
    if (anyModalOpen() || isTypingInFormField()) return;
    if (e.code === 'KeyM' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault(); window.toggleSongMute(); return;
    }
    if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault(); window.restartSongFromBeginning(); return;
    }
    if (e.code === 'KeyW' || e.code === 'ArrowUp') { e.preventDefault(); engine.setKey('up', true); }
    if (e.code === 'KeyS' || e.code === 'ArrowDown') { e.preventDefault(); engine.setKey('down', true); }
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') { e.preventDefault(); engine.setKey('left', true); }
    if (e.code === 'KeyD' || e.code === 'ArrowRight') { e.preventDefault(); engine.setKey('right', true); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { engine.setBoost(true); }
    if ((e.code === 'Space' || e.code === 'Enter' || e.key === '#') && appState.started && !appState.levelCompleteOpen) {
      e.preventDefault();
      engine.fireBestTarget();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') engine.setKey('up', false);
    if (e.code === 'KeyS' || e.code === 'ArrowDown') engine.setKey('down', false);
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') engine.setKey('left', false);
    if (e.code === 'KeyD' || e.code === 'ArrowRight') engine.setKey('right', false);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') engine.setBoost(false);
  });

  window.addEventListener('blur', () => {
    ['up', 'down', 'left', 'right'].forEach((k) => engine.setKey(k, false));
    resetTouchInputs();
  });

  window.addEventListener('touchend', (e) => {
    if (!e.touches || e.touches.length === 0) resetTouchInputs();
  }, { passive: true });
  window.addEventListener('touchcancel', (e) => {
    if (!e.touches || e.touches.length === 0) resetTouchInputs();
  }, { passive: true });

  ['pointerdown', 'touchend'].forEach((evName) => {
    document.addEventListener(evName, () => {
      if (ytWantedPlay && !songMuted && !isTrayExternalAudioActive() && !isAnySoundtrackPlaying()) {
        ensureSoundtrackOnGesture();
      }
    }, { passive: true, capture: true });
  });

  window.addEventListener('offline', () => {
    if (ytWantedPlay && audioEngineMode === 'youtube') activateFallbackSoundtrack('network_offline');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resetTouchInputs();
      engine.setPaused(true);
    } else {
      syncViewportBounds();
      if (appState.started && !appState.levelCompleteOpen && !anyModalOpen()) {
        engine.setPaused(false);
      }
      if (appState.started && ytWantedPlay && !songMuted && !isTrayExternalAudioActive()) {
        if (audioEngineMode === 'fallback' && fallbackAudioEl && fallbackAudioEl.paused) {
          try { fallbackAudioEl.play().catch(() => {}); } catch (_) {}
        } else if (audioEngineMode === 'youtube' && ytReady && ytPlayer && typeof ytPlayer.playVideo === 'function') {
          try { ytPlayer.unMute(); ytPlayer.playVideo(); } catch (_) {}
        }
      }
    }
  });

  let _resizeTimer = null;
  const onVpResize = () => {
    syncViewportBounds();
    syncTouchControlsVisibility();
    if (_resizeTimer) clearTimeout(_resizeTimer);
    _resizeTimer = setTimeout(() => { engine.resizeAll(); }, 160);
  };
  window.addEventListener('resize', onVpResize, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onVpResize);
    window.visualViewport.addEventListener('scroll', syncViewportBounds);
  }
  document.addEventListener('fullscreenchange', () => { syncFullscreenLabel(); setTimeout(() => engine.resizeAll(), 80); });
  document.addEventListener('webkitfullscreenchange', () => { syncFullscreenLabel(); setTimeout(() => engine.resizeAll(), 80); });
}

/* =========================================================================
 * 6. UNIFIED #abhikism CLOUD AUTH, PLAYER SYNC & LEADERBOARD
 * ========================================================================= */
function getWebhookUrl() {
  if (!isLocalhostHost()) return DEFAULT_CLOUD_WEBHOOK_URL;
  const p = new URLSearchParams(window.location.search);
  return p.get('webhook') || localStorage.getItem('abhikism_dbg_webhook_url') || DEFAULT_CLOUD_WEBHOOK_URL;
}

function isAdminUser() {
  return Boolean(
    appState.isAuthenticated &&
    appState.loggedInUser &&
    (String(appState.userRole || '').toLowerCase() === 'admin' ||
     String(appState.loggedInUser || '').trim().toLowerCase() === 'admin')
  );
}

function syncAuthGlobalSummary() {
  const box = document.getElementById('ekjnAuthGlobalSummary');
  if (!box) return;
  if (!appState.isAuthenticated || !window.ABHIKISM_PLAYER_SYNC) {
    box.style.display = 'none';
    return;
  }
  const prof = window.ABHIKISM_PLAYER_SYNC.getProfile();
  const byGame = (prof && prof.points_by_game) || {};
  const labels = Object.assign({ 'er-kom-jabo-na': 'Er Kom Jabo Na' }, (window.ABHIKISM_SHELL && window.ABHIKISM_SHELL.DEFAULT_GAME_LABELS) || {});
  const esc = (window.ABHIKISM_SHELL && window.ABHIKISM_SHELL.escapeHtml) || ((x) => String(x || ''));
  const chips = Object.keys(byGame)
    .filter((gid) => Number(byGame[gid] || 0) > 0)
    .map((gid) => `<span class="abk-chip">${esc(labels[gid] || gid)}: ${Math.round(Number(byGame[gid])).toLocaleString()}</span>`)
    .join('');
  box.style.display = 'flex';
  box.innerHTML = `
    <div class="abk-global-summary-row">
      <span class="abk-stat-k">Global Arcade Points</span>
      <strong class="abk-global-summary-val">${Math.round(Number(prof.total_global_points || 0)).toLocaleString()} PTS</strong>
    </div>
    ${chips ? `<div class="abk-lb-chips" style="margin-top:4px;">${chips}</div>` : `<span class="abk-stat-k">Auto-save is active for your account.</span>`}
  `;
}

function syncAuthUI() {
  const lbl = appState.isAuthenticated ? `@${appState.loggedInUser}` : 'Sign In';
  const hudBtn = document.getElementById('hudAuthBtn');
  const coverBtn = document.getElementById('btnCoverAuth');
  if (hudBtn) hudBtn.textContent = lbl;
  if (coverBtn) coverBtn.textContent = appState.isAuthenticated ? `@${appState.loggedInUser}` : 'Sign In / Register';
  document.getElementById('authSignedInPane').style.display = appState.isAuthenticated ? 'block' : 'none';
  document.getElementById('authFormPane').style.display = appState.isAuthenticated ? 'none' : 'block';
  if (appState.isAuthenticated) {
    document.getElementById('authSignedInUser').textContent = '@' + appState.loggedInUser;
    document.getElementById('authSignedInEmail').textContent = appState.emailMasked ? `(${appState.emailMasked})` : '';
  }
  syncAuthGlobalSummary();
  syncFinaleAuthCta();
  syncAdminLeaderboardUi();
  if (window.ABHIKISM_SHELL && typeof window.ABHIKISM_SHELL.syncHudPointsButtons === 'function') {
    window.ABHIKISM_SHELL.syncHudPointsButtons(appState.score);
  }
}

function validateSocialField(platElId, inputElId, msgElId, autoNormalize) {
  const platEl = document.getElementById(platElId);
  const inpEl = document.getElementById(inputElId);
  const msgEl = document.getElementById(msgElId);
  if (!platEl || !inpEl) return null;
  const raw = inpEl.value.trim();
  if (!raw) {
    inpEl.classList.remove('input-valid', 'input-invalid');
    if (msgEl) { msgEl.className = 'social-val-msg'; msgEl.textContent = ''; }
    return null;
  }
  const res = (window.ABHIKISM_SOCIAL && typeof window.ABHIKISM_SOCIAL.validateAndFormat === 'function')
    ? window.ABHIKISM_SOCIAL.validateAndFormat(platEl.value, raw)
    : { valid: raw.length >= 2, platform: platEl.value, handle: raw, url: raw };
  if (res.valid) {
    inpEl.classList.remove('input-invalid');
    inpEl.classList.add('input-valid');
    if (autoNormalize) inpEl.value = res.url;
    if (msgEl) {
      msgEl.className = 'social-val-msg ok';
      msgEl.textContent = `Valid ${res.platform}: ${res.handle}`;
    }
  } else {
    inpEl.classList.remove('input-valid');
    inpEl.classList.add('input-invalid');
    if (msgEl) {
      msgEl.className = 'social-val-msg err';
      msgEl.textContent = res.error || 'Enter a valid social handle or profile URL.';
    }
  }
  return res;
}

window.validateEkjnAuthSocialLive = function (autoNormalize) {
  return validateSocialField('authSocialPlatform', 'authSocialHandle', 'authSocialValidationMsg', Boolean(autoNormalize));
};

window.validateEkjnCertSocialLive = function (autoNormalize) {
  const res = validateSocialField('certPlatform', 'certSocialLink', 'certSocialValidationMsg', Boolean(autoNormalize));
  const ach = appState.completedAchievement;
  if (ach && res && res.valid) {
    renderCollectorCertificate({
      username: appState.loggedInUser || 'listener',
      displayName: appState.isAuthenticated ? '@' + appState.loggedInUser : 'GUEST COLLECTOR',
      platform: res.platform,
      socialHandle: res.handle,
      certId: appState.activeCertificateId || 'EKJN-PREVIEW',
      level: ach.level,
      score: ach.score,
      timeFormatted: ach.completionTimeFormatted,
      wordsCollected: ach.wordsCollected,
      targetWords: ach.targetWords
    });
  }
  return res;
};

function applySavedSocialToCert(record) {
  if (!record || !Array.isArray(record.profiles) || record.profiles.length === 0) return false;
  const primary = record.profiles.find((p) => p.platform === record.primaryPlatform) || record.profiles[0];
  if (!primary) return false;
  const platEl = document.getElementById('certPlatform');
  const inpEl = document.getElementById('certSocialLink');
  if (!platEl || !inpEl) return false;
  if (!inpEl.value.trim()) {
    const hasOpt = Array.from(platEl.options).some((o) => o.value === primary.platform);
    if (hasOpt) platEl.value = primary.platform;
    inpEl.value = primary.url || primary.handle;
    window.validateEkjnCertSocialLive(false);
    return true;
  }
  return false;
}

async function hydrateAndPrefillSocial() {
  if (!appState.isAuthenticated || !appState.loggedInUser || !window.ABHIKISM_SOCIAL) return null;
  let rec = window.ABHIKISM_SOCIAL.getForUser(appState.loggedInUser);
  if (rec) {
    applySavedSocialToCert(rec);
    return rec;
  }
  if (!IS_AUTOTEST_ENV) {
    rec = await window.ABHIKISM_SOCIAL.hydrateFromCloud(appState.loggedInUser, getWebhookUrl(), appState.sessionToken);
    if (rec) applySavedSocialToCert(rec);
  }
  return rec;
}

let ekjnCookieVerifyStarted = false;

function isCfEkjnApi(url) {
  return window.ABHIKISM_TURNSTILE ? window.ABHIKISM_TURNSTILE.isWorkerApiUrl(url) : String(url || '').trim().startsWith('https://api.abhikism.com/');
}

function saveSession(username, token, emailMasked, role) {
  appState.isAuthenticated = true;
  appState.loggedInUser = String(username || '').replace(/^@+/, '');
  const r = String(role || '').trim().toLowerCase();
  appState.userRole = r === 'admin' ? 'admin' : (r || (appState.loggedInUser.toLowerCase() === 'admin' ? 'admin' : 'member'));
  appState.sessionToken = token || '';
  appState.emailMasked = emailMasked || '';
  const onAbkHost = Boolean(window.ABHIKISM_TURNSTILE && window.ABHIKISM_TURNSTILE.isProdAbhikismHost());
  try {
    const storedObj = {
      username: appState.loggedInUser,
      role: appState.userRole,
      email_masked: appState.emailMasked,
      authenticated_at: new Date().toISOString()
    };
    if (onAbkHost) {
      storedObj.cookieSso = true;
    } else {
      storedObj.session_token = appState.sessionToken;
    }
    const sessPayload = JSON.stringify(storedObj);
    if (appState.userRole === 'admin') {
      sessionStorage.setItem(SESSION_STORAGE_KEY, sessPayload);
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(SESSION_STORAGE_KEY, sessPayload);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
    localStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
  } catch (_) {}
  syncAuthUI();
  hydrateAndPrefillSocial();
  if (window.ABHIKISM_PLAYER_SYNC) {
    const snap = engine.getTelemetry();
    const liveFallback = (snap.score > 0 || snap.wordsCollected > 0 || snap.level > 1)
      ? {
          game_id: CURRENT_GAME_ID,
          game_title: CURRENT_GAME_TITLE,
          game_version: GAME_VERSION,
          level: snap.level,
          score: snap.score,
          progress_snapshot: buildProgressSnapshot(appState.levelCompleteOpen)
        }
      : null;
    window.ABHIKISM_PLAYER_SYNC.claimPendingGuestRun(liveFallback).then((res) => {
      syncAuthGlobalSummary();
      if (window.ABHIKISM_SHELL && typeof window.ABHIKISM_SHELL.syncHudPointsButtons === 'function') {
        window.ABHIKISM_SHELL.syncHudPointsButtons(appState.score);
      }
      if (res && res.claimed && res.score > 0) {
        showEcho(`Signed in: ${res.score.toLocaleString()} guest PTS carried to your Global Profile.`);
      }
    });
  }
}

function restoreSession() {
  appState.isAuthenticated = false;
  appState.loggedInUser = '';
  appState.userRole = 'member';
  appState.emailMasked = '';
  appState.sessionToken = '';
  try {
    let raw = sessionStorage.getItem(SESSION_STORAGE_KEY) || localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      const legacyRaw = localStorage.getItem(LEGACY_SESSION_STORAGE_KEY);
      if (legacyRaw) {
        const leg = JSON.parse(legacyRaw);
        if (leg && leg.username) {
          const legRole = String(leg.role || '').trim().toLowerCase();
          if (legRole === 'admin' || String(leg.username).trim().toLowerCase() === 'admin') {
            sessionStorage.setItem(SESSION_STORAGE_KEY, legacyRaw);
          } else {
            localStorage.setItem(SESSION_STORAGE_KEY, legacyRaw);
          }
          raw = legacyRaw;
        }
        localStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
      }
    }
    if (raw) {
      const obj = JSON.parse(raw);
      if (obj && obj.username && (obj.session_token || obj.cookieSso)) {
        appState.isAuthenticated = true;
        appState.loggedInUser = String(obj.username).replace(/^@+/, '');
        const r = String(obj.role || '').trim().toLowerCase();
        appState.userRole = r === 'admin' ? 'admin' : (r || (appState.loggedInUser.toLowerCase() === 'admin' ? 'admin' : 'member'));
        appState.emailMasked = obj.email_masked || '';
        appState.sessionToken = obj.session_token || '';
      }
    }
  } catch (_) {}
  syncAuthUI();
  if (appState.isAuthenticated) hydrateAndPrefillSocial();
  const whEkjn = getWebhookUrl();
  if (!IS_AUTOTEST_ENV && !ekjnCookieVerifyStarted && isCfEkjnApi(whEkjn) && window.ABHIKISM_TURNSTILE && window.ABHIKISM_TURNSTILE.isProdAbhikismHost()) {
    ekjnCookieVerifyStarted = true;
    window.ABHIKISM_TURNSTILE.verifyCookieSession(whEkjn).then((d) => {
      if (d && d.authenticated && d.username && !appState.isAuthenticated) {
        saveSession(d.username, '', d.email_masked || '', d.role || 'member');
      }
    }).catch(() => {});
  }
}

window.addEventListener('storage', (ev) => {
  if (!ev || !ev.key || ev.key === SESSION_STORAGE_KEY || ev.key === LEGACY_SESSION_STORAGE_KEY) {
    restoreSession();
  }
});

window.setAuthMode = function (mode) {
  appState.authMode = mode === 'register' ? 'register' : 'login';
  document.getElementById('authTabLogin').classList.toggle('active', appState.authMode === 'login');
  document.getElementById('authTabReg').classList.toggle('active', appState.authMode === 'register');
  document.getElementById('authSubmitBtn').textContent = appState.authMode === 'register' ? 'Create Account' : 'Sign In';
  document.getElementById('authEmailRow').style.display = appState.authMode === 'register' ? 'block' : 'none';
  document.getElementById('authUsernameLabel').textContent = appState.authMode === 'register' ? 'Username (3 to 32 chars)' : 'Username or Email';
  document.getElementById('authUsername').placeholder = appState.authMode === 'register' ? 'your_handle' : '@username or you@example.com';
  document.getElementById('authOptInRow').style.display = appState.authMode === 'register' ? 'flex' : 'none';
  document.getElementById('authSocialRow').style.display = appState.authMode === 'register' ? 'block' : 'none';
  const rb = document.getElementById('authRestoreBox');
  if (rb) { rb.style.display = 'none'; rb.innerHTML = ''; }
  document.getElementById('authStatusMsg').textContent = '';
  if (!appState.isAuthenticated && !IS_AUTOTEST_ENV && window.ABHIKISM_TURNSTILE) {
    window.ABHIKISM_TURNSTILE.mount('ekjn-auth-turnstile-slot', appState.authMode === 'register' ? 'signup' : 'login');
  }
};

window.restorePendingAccount = async function (restoreToken) {
  const msg = document.getElementById('authStatusMsg');
  const rb = document.getElementById('authRestoreBox');
  const wh = getWebhookUrl();
  const isCf = isCfEkjnApi(wh);
  try {
    const res = await fetch(wh, {
      method: 'POST',
      credentials: isCf ? 'include' : 'omit',
      headers: { 'Content-Type': isCf ? 'application/json' : 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'user_account_restore',
        restore_token: restoreToken,
        source_origin: window.location.hostname || 'games.abhikism.com'
      })
    });
    const data = await res.json();
    if (data && data.ok && data.username) {
      if (rb) { rb.style.display = 'none'; rb.innerHTML = ''; }
      saveSession(data.username, data.session_token || '', data.email_masked || '', data.role || 'member');
      msg.className = 'status-note ok';
      msg.textContent = `Welcome back, @${appState.loggedInUser}! Account restored.`;
      setTimeout(() => window.closeModal('authModal', true), 450);
    } else {
      msg.className = 'status-note err';
      msg.textContent = (data && (data.error || data.message)) || 'Unable to restore account.';
    }
  } catch (_) {
    msg.className = 'status-note err';
    msg.textContent = 'Network error restoring account. Please retry.';
  }
};

window.submitAuthForm = async function () {
  const rawIdent = document.getElementById('authUsername').value.trim();
  const isEmailLogin = appState.authMode === 'login' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawIdent);
  const uname = isEmailLogin ? rawIdent.toLowerCase() : rawIdent.replace(/^@+/, '');
  const email = appState.authMode === 'register' ? document.getElementById('authEmail').value.trim().toLowerCase() : '';
  const pwd = document.getElementById('authPassword').value;
  const optIn = document.getElementById('authUpdatesOptIn').checked;
  const msg = document.getElementById('authStatusMsg');
  const rb = document.getElementById('authRestoreBox');
  if (rb) { rb.style.display = 'none'; rb.innerHTML = ''; }
  msg.className = 'status-note';

  if (appState.authMode === 'register') {
    if (!/^[A-Za-z0-9_.-]{3,32}$/.test(uname)) { msg.className = 'status-note err'; msg.textContent = 'Username must be 3 to 32 characters (letters, numbers, _, ., -).'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.className = 'status-note err'; msg.textContent = 'Please enter a valid email address.'; return; }
  } else if (!isEmailLogin && !/^[A-Za-z0-9_.-]{3,32}$/.test(uname)) {
    msg.className = 'status-note err'; msg.textContent = 'Enter a valid @username or registered email address.'; return;
  }
  if (pwd.length < 6) { msg.className = 'status-note err'; msg.textContent = 'Password must be at least 6 characters.'; return; }

  let regSocialValidated = null;
  if (appState.authMode === 'register') {
    const rawSoc = (document.getElementById('authSocialHandle')?.value || '').trim();
    if (rawSoc) {
      regSocialValidated = window.validateEkjnAuthSocialLive(true);
      if (!regSocialValidated || !regSocialValidated.valid) {
        msg.className = 'status-note err';
        msg.textContent = (regSocialValidated && regSocialValidated.error) || 'Please enter a valid social handle or leave it blank.';
        return;
      }
    }
  }

  const wh = getWebhookUrl();
  const isCf = isCfEkjnApi(wh);
  const onAbkHost = Boolean(window.ABHIKISM_TURNSTILE && window.ABHIKISM_TURNSTILE.isProdAbhikismHost());
  const turnstileToken = window.ABHIKISM_TURNSTILE ? window.ABHIKISM_TURNSTILE.getToken('ekjn-auth-turnstile-slot') : '';
  if (!IS_AUTOTEST_ENV && isCf && onAbkHost && !turnstileToken) {
    msg.className = 'status-note err';
    msg.textContent = 'Please complete the quick security check below before continuing.';
    if (window.ABHIKISM_TURNSTILE) window.ABHIKISM_TURNSTILE.mount('ekjn-auth-turnstile-slot', appState.authMode === 'register' ? 'signup' : 'login');
    return;
  }

  msg.textContent = appState.authMode === 'register' ? 'Creating #abhikism account…' : 'Signing in…';
  try {
    const payload = {
      action: appState.authMode === 'register' ? 'auth_register' : 'auth_login',
      identifier: uname,
      username: uname,
      email,
      password: pwd,
      updates_opt_in: optIn,
      cf_turnstile_token: turnstileToken,
      source_origin: window.location.hostname || 'games.abhikism.com'
    };
    if (regSocialValidated && regSocialValidated.valid) {
      payload.social_platform = regSocialValidated.platform;
      payload.social_link = regSocialValidated.url;
      payload.social_profiles = [regSocialValidated];
    }
    const res = await fetch(wh, {
      method: 'POST',
      credentials: isCf ? 'include' : 'omit',
      headers: { 'Content-Type': isCf ? 'application/json' : 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data && data.ok) {
      const finalUser = data.username || uname;
      saveSession(finalUser, data.session_token || '', data.email_masked || '', data.role || 'member');
      if (regSocialValidated && regSocialValidated.valid && window.ABHIKISM_SOCIAL) {
        window.ABHIKISM_SOCIAL.saveForUser(finalUser, [regSocialValidated]);
      }
      msg.className = 'status-note ok';
      msg.textContent = `Welcome, @${appState.loggedInUser}!`;
      if (appState.pendingFeedbackAfterAuth) {
        appState.pendingFeedbackAfterAuth = false;
        setTimeout(() => { window.closeModal('authModal', true); window.openFeedbackModal(); }, 280);
      } else if (appState.pendingCertAfterAuth) {
        appState.pendingCertAfterAuth = false;
        setTimeout(() => { window.closeModal('authModal', true); window.openCertModal(); }, 280);
      }
    } else if (data && data.status === 'PENDING_DELETE' && data.can_restore && data.restore_token && rb) {
      msg.textContent = '';
      const esc = (window.ABHIKISM_SHELL && window.ABHIKISM_SHELL.escapeHtml) || ((x) => String(x || ''));
      const hrs = data.hours_remaining ? `~${data.hours_remaining}h left` : 'within 25h window';
      const dispU = '@' + String(data.username || uname).replace(/^@+/, '');
      rb.style.display = 'flex';
      rb.innerHTML = `<p class="abk-restore-copy">Account <strong>${esc(dispU)}</strong> is scheduled for deletion (${esc(hrs)}). Restore it to recover your points and records.</p><button type="button" class="abk-btn primary" id="ekjnRestoreAcctBtn">Restore My Account</button>`;
      const rBtn = document.getElementById('ekjnRestoreAcctBtn');
      if (rBtn) rBtn.onclick = () => { rBtn.disabled = true; rBtn.textContent = 'Restoring…'; window.restorePendingAccount(data.restore_token); };
    } else {
      msg.className = 'status-note err';
      msg.textContent = (data && (data.error || data.message)) || 'Authentication failed.';
    }
  } catch (_) {
    msg.className = 'status-note err';
    msg.textContent = 'Unable to reach #abhikism cloud auth right now.';
  } finally {
    if (isCf && window.ABHIKISM_TURNSTILE && typeof window.ABHIKISM_TURNSTILE.reset === 'function') {
      window.ABHIKISM_TURNSTILE.reset('ekjn-auth-turnstile-slot');
    }
  }
};

window.logoutMember = async function () {
  const prevTok = appState.sessionToken;
  appState.isAuthenticated = false;
  appState.loggedInUser = '';
  appState.userRole = 'member';
  appState.lbVersionFilter = 'all';
  appState.sessionToken = '';
  appState.emailMasked = '';
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
  } catch (_) {}
  ['volName', 'volEmail', 'volPhone', 'volLocation', 'volFavSong', 'volMsg'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const volChk = document.getElementById('volFreeWillCheck');
  if (volChk) volChk.checked = false;
  syncAuthUI();
  if (window.ABHIKISM_PLAYER_SYNC) window.ABHIKISM_PLAYER_SYNC.hydrate(false);
  const whOut = getWebhookUrl();
  const isCfOut = isCfEkjnApi(whOut);
  if (prevTok || isCfOut) {
    fetch(whOut, {
      method: 'POST',
      credentials: isCfOut ? 'include' : 'omit',
      headers: { 'Content-Type': isCfOut ? 'application/json' : 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'auth_logout', session_token: prevTok || '' })
    }).catch(() => {});
  }
};

/* =========================================================================
 * 7. UNIFIED CROSS-GAME LEADERBOARD & ADMIN-ONLY VERSION HISTORY
 * ========================================================================= */
function syncAdminLeaderboardUi() {
  const bar = document.getElementById('lbAdminVersionFilters');
  const box = document.getElementById('lbVersionChangelogBox');
  const list = document.getElementById('lbVersionChangelogList');
  const lvBar = document.getElementById('lbLevelFilters');
  const swBar = document.getElementById('lbGameSwitcher');
  const actBar = document.getElementById('lbSelectedGameActions');
  const admin = isAdminUser();
  const isGlobal = appState.selectedLbGameId === 'global_points';
  if (!admin) appState.lbVersionFilter = 'all';

  if (window.ABHIKISM_SHELL) {
    window.ABHIKISM_SHELL.renderGameSwitcher({
      pillsEl: swBar,
      actionsEl: actBar,
      liveGames: EKJN_LIVE_GAMES,
      selectedGameId: appState.selectedLbGameId,
      currentGameId: CURRENT_GAME_ID,
      onSelectFnName: 'switchLeaderboardGame',
      onOpenPointsFnName: 'openEkjnPointsModal',
      includeGlobal: true
    });
    if (swBar && !swBar.querySelector('[data-lb-refresh="1"]')) {
      const refBtn = document.createElement('button');
      refBtn.type = 'button';
      refBtn.className = 'abk-btn compact';
      refBtn.style.marginLeft = 'auto';
      refBtn.setAttribute('data-lb-refresh', '1');
      refBtn.textContent = 'Refresh';
      refBtn.onclick = () => window.refreshLeaderboard();
      swBar.appendChild(refBtn);
    }
    if (lvBar) {
      lvBar.style.display = isGlobal ? 'none' : 'flex';
      if (!isGlobal) window.ABHIKISM_SHELL.renderLevelFilters(lvBar, appState.lbLevelFilter, 'filterEkjnLeaderboard');
    }
    const extraVers = Array.from(new Set(appState.lbCachedRows.map((r) => r.game_version).filter(Boolean)))
      .filter((v) => !GAME_VERSION_CHANGELOG.some((c) => c.version === v))
      .map((v) => ({ version: v, date: '', summary: 'Live leaderboard entries' }));
    window.ABHIKISM_SHELL.renderAdminChangelog({
      isAdmin: admin && !isGlobal,
      filtersEl: bar,
      boxEl: box,
      listEl: list,
      changelog: GAME_VERSION_CHANGELOG.concat(extraVers),
      activeVersion: appState.lbVersionFilter || 'all',
      onFilterFnName: 'filterEkjnLeaderboard'
    });
  }
}

window.filterEkjnLeaderboard = function (kind, val) {
  if (kind === 'level') appState.lbLevelFilter = String(val || 'all');
  else if (kind === 'version') appState.lbVersionFilter = isAdminUser() ? String(val || 'all') : 'all';
  syncAdminLeaderboardUi();
  renderLeaderboardRows();
};

function renderLeaderboardRows() {
  const note = document.getElementById('lbStatusNote');
  const listEl = document.getElementById('lbUnifiedList');
  const allRows = Array.isArray(appState.lbCachedRows) ? appState.lbCachedRows : [];
  if (appState.selectedLbGameId === 'global_points') {
    if (allRows.length === 0) {
      if (note) note.textContent = 'No Global Points entries yet. Complete a run while signed in to claim Rank #1.';
      if (listEl) listEl.innerHTML = '<div class="abk-lb-empty">No Global Points entries yet. Sign in and play any #abhikism game to rank globally.</div>';
      return;
    }
    if (note) note.textContent = `${allRows.length} players ranked by Best-Run Sum across all #abhikism games`;
    if (listEl && window.ABHIKISM_SHELL) {
      listEl.innerHTML = allRows.slice(0, 50).map((r, idx) => window.ABHIKISM_SHELL.buildGlobalPointsRowHtml(r, idx, { 'er-kom-jabo-na': 'Er Kom Jabo Na' })).join('');
    }
    return;
  }
  const verFilter = isAdminUser() ? (appState.lbVersionFilter || 'all') : 'all';
  const lvFilter = appState.lbLevelFilter || 'all';
  const rows = allRows.filter((r) => {
    if (lvFilter !== 'all' && String(Number(r.level) || 1) !== String(lvFilter)) return false;
    if (verFilter !== 'all' && String(r.game_version || '').toLowerCase() !== verFilter.toLowerCase()) return false;
    return true;
  });
  if (rows.length === 0) {
    if (note) note.textContent = appState.selectedLbGameId === CURRENT_GAME_ID
      ? 'Be the first to clear Under Earth and claim Rank #1 on Er Kom Jabo Na.'
      : 'No entries match this filter yet.';
    if (listEl) listEl.innerHTML = '<div class="abk-lb-empty">No entries match this filter yet. Clear a realm to post your score and time.</div>';
    return;
  }
  if (note) note.textContent = `${rows.length} verified runs ranked by Highest Level, Score, and Fastest Time`;
  if (listEl && window.ABHIKISM_SHELL) {
    listEl.innerHTML = rows.slice(0, 50).map((r, idx) => window.ABHIKISM_SHELL.buildUnifiedLeaderboardRowHtml(r, idx)).join('');
  }
}

window.switchLeaderboardGame = function (gid) {
  appState.selectedLbGameId = gid;
  appState.lbVersionFilter = 'all';
  appState.lbLevelFilter = 'all';
  syncAdminLeaderboardUi();
  window.refreshLeaderboard();
};

window.refreshLeaderboard = async function () {
  const gate = document.getElementById('lbAuthGate');
  const pane = document.getElementById('lbContentPane');
  if (!appState.isAuthenticated) {
    gate.style.display = 'block';
    pane.style.display = 'none';
    syncAdminLeaderboardUi();
    return;
  }
  gate.style.display = 'none';
  pane.style.display = 'block';
  syncAdminLeaderboardUi();
  const note = document.getElementById('lbStatusNote');
  const listEl = document.getElementById('lbUnifiedList');
  if (note) {
    note.className = 'status-note';
    note.innerHTML = '<span class="lb-loading-wave" role="status" aria-live="polite">Syncing live leaderboard (usually 3–6s)<span class="lb-dots" aria-hidden="true"><span></span><span></span><span></span></span></span>';
  }
  if (listEl && window.ABHIKISM_SHELL && typeof window.ABHIKISM_SHELL.renderLoadingWaveHtml === 'function') {
    listEl.innerHTML = window.ABHIKISM_SHELL.renderLoadingWaveHtml('Syncing live leaderboard');
  }
  try {
    if (appState.selectedLbGameId === 'global_points' && window.ABHIKISM_PLAYER_SYNC) {
      const gRes = await window.ABHIKISM_PLAYER_SYNC.fetchGlobalLeaderboard(getWebhookUrl(), appState.loggedInUser);
      appState.lbCachedRows = (gRes && Array.isArray(gRes.leaderboard)) ? gRes.leaderboard : [];
      syncAdminLeaderboardUi();
      renderLeaderboardRows();
      return;
    }
    let data = null;
    const whLb = getWebhookUrl();
    const isCfLb = isCfEkjnApi(whLb);
    if (appState.sessionToken || isCfLb) {
      const pRes = await fetch(whLb, {
        method: 'POST',
        credentials: isCfLb ? 'include' : 'omit',
        headers: { 'Content-Type': isCfLb ? 'application/json' : 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'leaderboard',
          game_id: appState.selectedLbGameId,
          session_token: appState.sessionToken || '',
          username: appState.loggedInUser,
          dry_run: true
        })
      });
      const pData = await pRes.json().catch(() => null);
      if (pData && (Array.isArray(pData.leaderboard) || pData.status === 'AUTH_REQUIRED')) {
        data = pData;
      }
    }
    if (!data && !isCfLb) {
      // Backwards-compat fallback while live GAS is still v5.5
      const url = `${whLb}?game_id=${encodeURIComponent(appState.selectedLbGameId)}&username=${encodeURIComponent(appState.loggedInUser)}`;
      const res = await fetch(url);
      data = await res.json();
    }
    appState.lbCachedRows = (data && Array.isArray(data.leaderboard)) ? data.leaderboard : [];
    if (window.ABHIKISM_SOCIAL && appState.loggedInUser) {
      window.ABHIKISM_SOCIAL.hydrateFromLeaderboardRows(appState.loggedInUser, appState.lbCachedRows);
    }
    syncAdminLeaderboardUi();
    renderLeaderboardRows();
  } catch (_) {
    if (note) {
      note.className = 'status-note err';
      note.textContent = 'Could not load live leaderboard right now.';
    }
  }
};

/* =========================================================================
 * 8. 9:16 VELVET OBSIDIAN COLLECTOR CERTIFICATE (1080x1920) & DPDP STEP 2
 * ========================================================================= */
const certCoverImage = new Image();
let certAssetsInit = false;
let lastCertMeta = null;

function ensureCertAssetsLoaded() {
  if (certAssetsInit) return;
  certAssetsInit = true;
  certCoverImage.onload = () => {
    const modal = document.getElementById('certModal');
    if (lastCertMeta && modal && modal.classList.contains('open')) {
      renderCollectorCertificate(lastCertMeta);
    }
  };
  if (window.location.protocol !== 'file:') certCoverImage.src = './og-cover.jpg';
}

function drawCertFitText(g, text, x, y, maxW, maxSize, weight, family, style) {
  let size = maxSize;
  const st = style ? style + ' ' : '';
  while (size >= 16) {
    g.font = `${st}${weight} ${size}px ${family}`;
    if (g.measureText(text).width <= maxW) break;
    size -= 2;
  }
  g.fillText(text, x, y, maxW);
}

function renderCollectorCertificate(meta) {
  ensureCertAssetsLoaded();
  lastCertMeta = meta;
  const c = document.getElementById('certCanvas');
  if (!c) return;
  const W = 1080;
  const H = 1920;
  if (c.width !== W || c.height !== H) {
    c.width = W;
    c.height = H;
  }
  const g = c.getContext('2d');
  const sansFam = '"Hanken Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const monoFam = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  const bnFam = '"Alkatra", "Tiro Bangla", "Kohinoor Bangla", serif';

  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#070410');
  bg.addColorStop(0.55, '#0F061C');
  bg.addColorStop(1, '#05040A');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // Subtle Synth Fractal corner hairline border
  const borderGrad = g.createLinearGradient(36, 36, W - 36, H - 36);
  borderGrad.addColorStop(0, '#00F0FF');
  borderGrad.addColorStop(0.5, '#7B00FF');
  borderGrad.addColorStop(1, '#FF0099');
  g.strokeStyle = borderGrad;
  g.lineWidth = 2;
  g.strokeRect(36, 36, W - 72, H - 72);

  // Running folio (strictly lowercase #abhikism)
  g.textAlign = 'left';
  g.fillStyle = '#00F0FF';
  g.font = `600 22px ${sansFam}`;
  g.fillText('#abhikism, Issue 03', 84, 88);
  g.textAlign = 'right';
  g.fillStyle = 'rgba(250, 247, 240, 0.72)';
  g.font = `500 20px ${monoFam}`;
  g.fillText(`WKS-004, ${GAME_VERSION}`, W - 84, 88);

  // Masthead
  g.textAlign = 'center';
  g.fillStyle = '#FAF7F0';
  g.font = `800 94px ${sansFam}`;
  g.fillText('ER KOM JABO NA', W / 2, 214);
  g.fillStyle = '#00F0FF';
  g.font = `600 42px ${bnFam}`;
  g.fillText('এর কম যাব না — শব্দের পাঁচ জগৎ', W / 2, 286);

  // 1:1 Archival Cover Plate
  const size = 740;
  const ax = (W - size) / 2;
  const ay = 336;
  g.save();
  g.beginPath();
  g.rect(ax, ay, size, size);
  g.clip();
  if (certCoverImage.complete && certCoverImage.naturalWidth > 0) {
    g.drawImage(certCoverImage, ax, ay, size, size);
  } else {
    g.fillStyle = '#0A0618';
    g.fillRect(ax, ay, size, size);
    g.fillStyle = '#FAF7F0';
    g.font = `700 66px ${bnFam}`;
    g.fillText('এর কম যাব না', ax + size * 0.5, ay + size * 0.5);
  }
  g.strokeStyle = 'rgba(0, 240, 255, 0.35)';
  g.lineWidth = 2;
  g.strokeRect(ax + 1, ay + 1, size - 2, size - 2);
  g.restore();

  g.textAlign = 'left';
  g.fillStyle = 'rgba(0, 240, 255, 0.85)';
  g.font = `500 19px ${sansFam}`;
  g.fillText('Plate 03, Er Kom Jabo Na (#abhikism)', ax, ay + size + 36);
  g.textAlign = 'right';
  g.fillStyle = 'rgba(250, 247, 240, 0.55)';
  g.font = `500 18px ${monoFam}`;
  g.fillText('Five Realms of Sound', ax + size, ay + size + 36);

  // Lower Collector Folio
  g.strokeStyle = 'rgba(255, 0, 153, 0.55)';
  g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(84, 1172); g.lineTo(W - 84, 1172); g.stroke();

  g.textAlign = 'center';
  g.fillStyle = '#FF0099';
  g.font = `600 26px ${sansFam}`;
  g.fillText('Collector Certificate of Resonance', W / 2, 1230);

  g.fillStyle = '#FAF7F0';
  const dispName = meta.displayName || ('@' + (meta.username || 'listener'));
  drawCertFitText(g, dispName, W / 2, 1326, W - 168, 82, '800', sansFam, '');

  if (meta.socialHandle) {
    g.fillStyle = '#00F0FF';
    const socialLine = meta.platform ? `${meta.platform}: ${meta.socialHandle}` : String(meta.socialHandle);
    drawCertFitText(g, socialLine, W / 2, 1378, W - 168, 24, '500', sansFam, '');
  }

  // 4-Column Telemetry Strip
  const stripY = 1428;
  const lvl = Math.max(1, Math.min(5, Number(meta.level || 1)));
  g.strokeStyle = 'rgba(0, 240, 255, 0.34)';
  g.lineWidth = 1;
  g.beginPath(); g.moveTo(84, stripY); g.lineTo(W - 84, stripY); g.stroke();
  g.beginPath(); g.moveTo(84, stripY + 132); g.lineTo(W - 84, stripY + 132); g.stroke();

  const cols = [
    ['Realm', `Layer ${lvl}/5`],
    ['Sonic score', Number(meta.score || 0).toLocaleString()],
    ['Time', meta.timeFormatted || '00:00.0'],
    ['True words', `${meta.wordsCollected || 0}/${meta.targetWords || 5}`]
  ];
  const cw = (W - 168) / 4;
  cols.forEach(([k, v], i) => {
    const cx = 84 + i * cw + cw / 2;
    if (i > 0) {
      g.beginPath(); g.moveTo(84 + i * cw, stripY + 18); g.lineTo(84 + i * cw, stripY + 114); g.stroke();
    }
    g.textAlign = 'center';
    g.fillStyle = 'rgba(0, 240, 255, 0.82)';
    g.font = `600 19px ${sansFam}`;
    g.fillText(k, cx, stripY + 46);
    g.fillStyle = '#FAF7F0';
    drawCertFitText(g, v, cx, stripY + 102, cw - 16, 36, '700', sansFam, '');
  });

  // Bengali Quote + Colophon + Eclipse Seal
  g.textAlign = 'left';
  g.fillStyle = '#FAF7F0';
  g.font = `600 36px ${bnFam}`;
  g.fillText('“দম নেব না, এর কম যাব না”', 84, 1656);

  const dateStr = new Date().toISOString().slice(0, 10);
  g.fillStyle = 'rgba(250, 247, 240, 0.68)';
  drawCertFitText(g, `Certificate ${meta.certId || 'EKJN-DRAFT'}, ${dateStr}`, 84, 1724, 660, 20, '500', monoFam, '');
  g.fillStyle = '#00F0FF';
  g.font = `600 22px ${sansFam}`;
  g.fillText('games.abhikism.com/er-kom-jabo-na', 84, 1770);

  // Synth Fractal Hash Eclipse Seal
  const sx = W - 156;
  const sy = 1696;
  g.save();
  g.beginPath(); g.arc(sx, sy, 68, 0, Math.PI * 2);
  g.fillStyle = '#0D0620'; g.fill();
  g.strokeStyle = '#00C853'; g.lineWidth = 4; g.stroke();
  g.beginPath(); g.arc(sx, sy, 54, 0, Math.PI * 2);
  g.strokeStyle = '#FF0099'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#FAF7F0';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 54px ${sansFam}`;
  g.fillText('#', sx, sy + 2);
  g.restore();

  const previewImg = document.getElementById('certPreviewImg');
  if (window.ABHIKISM_CERT_EXPORT && typeof window.ABHIKISM_CERT_EXPORT.syncLongPressPreview === 'function') {
    window.ABHIKISM_CERT_EXPORT.syncLongPressPreview(c, previewImg);
  }
}

async function postSubmission(payload) {
  if (IS_AUTOTEST_ENV) return { status: 'SUCCESS', dry_run: true };
  const wh = getWebhookUrl();
  const isCf = isCfEkjnApi(wh);
  try {
    const res = await fetch(wh, {
      method: 'POST',
      credentials: isCf ? 'include' : 'omit',
      headers: { 'Content-Type': isCf ? 'application/json' : 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    return await res.json().catch(() => null);
  } catch (_) {
    return null;
  }
}

window.issueCertificateAndPost = async function () {
  if (document.getElementById('certHpCheck').value.trim()) return;
  const msg = document.getElementById('certStep1Msg');
  msg.className = 'status-note';
  if (!appState.isAuthenticated) { msg.className = 'status-note err'; msg.textContent = 'Please sign in first.'; return; }
  const ach = appState.completedAchievement;
  if (!ach) { msg.className = 'status-note err'; msg.textContent = 'Clear at least Layer 1 first to earn your certificate.'; return; }
  const socialLinkRaw = document.getElementById('certSocialLink').value.trim();
  const socialCheck = window.validateEkjnCertSocialLive(true);
  if (!socialLinkRaw || !socialCheck || !socialCheck.valid) {
    msg.className = 'status-note err';
    msg.textContent = (socialCheck && socialCheck.error) || 'Please enter a valid social handle or profile link.';
    return;
  }
  if (!document.getElementById('certConsentCheck').checked) {
    msg.className = 'status-note err';
    msg.textContent = 'Please tick the leaderboard consent box.';
    return;
  }

  if (window.ABHIKISM_SOCIAL) window.ABHIKISM_SOCIAL.saveForUser(appState.loggedInUser, [socialCheck]);

  const certId = appState.activeCertificateId || `EKJN-${Date.now().toString(36).toUpperCase()}`;
  appState.activeCertificateId = certId;
  appState.certificateIssued = true;
  const nowIso = new Date().toISOString();

  renderCollectorCertificate({
    username: appState.loggedInUser,
    displayName: '@' + appState.loggedInUser,
    platform: socialCheck.platform,
    socialHandle: socialCheck.handle,
    certId,
    level: ach.level,
    score: ach.score,
    timeFormatted: ach.completionTimeFormatted,
    wordsCollected: ach.wordsCollected,
    targetWords: ach.targetWords
  });

  const dlBtn = document.getElementById('btnDownloadCert');
  const savePhotoBtn = document.getElementById('btnSavePhotoCert');
  if (dlBtn) dlBtn.style.display = 'inline-block';
  if (savePhotoBtn) {
    const showShare = Boolean(window.ABHIKISM_CERT_EXPORT && (window.ABHIKISM_CERT_EXPORT.canShareImageFile() || window.ABHIKISM_CERT_EXPORT.isTouchMobileDevice()));
    savePhotoBtn.style.display = showShare ? 'inline-block' : 'none';
  }
  document.getElementById('certStep2Box').classList.add('show');

  msg.innerHTML = '<span class="lb-loading-wave" role="status" aria-live="polite">Syncing certificate<span class="lb-dots" aria-hidden="true"><span></span><span></span><span></span></span></span>';
  const resp = await postSubmission({
    stage: 'certificate_credential',
    certificate_id: certId,
    game_id: CURRENT_GAME_ID,
    game_title: CURRENT_GAME_TITLE,
    song_id: CURRENT_SONG_ID,
    category: CURRENT_GAME_CATEGORY,
    submission_event_id: `evt_cred_${certId}_${Date.now()}`,
    username: appState.loggedInUser,
    session_token: appState.sessionToken,
    timestamp_utc: nowIso,
    game_version: GAME_VERSION,
    level: ach.level,
    wind_speed: ach.speedLabel,
    completion_time_ms: ach.completionTimeMs,
    completion_time_formatted: ach.completionTimeFormatted,
    score: ach.score,
    words_collected: ach.wordsCollected,
    target_words: ach.targetWords,
    completeness_pct: 100,
    script_mode: appState.scriptMode,
    social_platform: socialCheck.platform,
    social_link: socialCheck.url,
    social_profiles: [socialCheck],
    consent_given: true,
    consent_timestamp: nowIso
  });
  if (resp && resp.status === 'SUCCESS') {
    msg.className = 'status-note ok';
    msg.textContent = `Certificate ${certId} issued and ready to save.`;
  } else {
    msg.className = 'status-note err';
    msg.textContent = `Certificate ${certId} is ready to save locally, though cloud sync could not be confirmed.`;
  }
};

function logCertExportEvent(ach) {
  return postSubmission({
    stage: 'certificate_download',
    certificate_id: appState.activeCertificateId,
    game_id: CURRENT_GAME_ID,
    game_title: CURRENT_GAME_TITLE,
    song_id: CURRENT_SONG_ID,
    username: appState.loggedInUser,
    session_token: appState.sessionToken,
    game_version: GAME_VERSION,
    level: ach.level,
    score: ach.score,
    words_collected: ach.wordsCollected,
    target_words: ach.targetWords,
    completeness_pct: 100,
    completion_time_ms: ach.completionTimeMs,
    completion_time_formatted: ach.completionTimeFormatted
  });
}

window.saveCertificateToPhotos = async function () {
  const ach = appState.completedAchievement;
  if (!ach || !appState.certificateIssued) return null;
  const c = document.getElementById('certCanvas');
  const msg = document.getElementById('certStep1Msg');
  const filename = `abhikism_ErKomJaboNa_${appState.activeCertificateId}_${GAME_VERSION}_9x16.png`;
  let res = null;
  if (window.ABHIKISM_CERT_EXPORT && typeof window.ABHIKISM_CERT_EXPORT.saveOrSharePhoto === 'function') {
    res = await window.ABHIKISM_CERT_EXPORT.saveOrSharePhoto(c, {
      filename,
      title: 'Er Kom Jabo Na — 9:16 Collector Certificate',
      text: `#abhikism Er Kom Jabo Na, Layer ${ach.level}/5, ${ach.score.toLocaleString()} PTS`
    });
  } else {
    return window.downloadCertificatePng();
  }
  if (msg && res && res.method === 'web_share_photos') {
    msg.className = 'status-note ok';
    msg.textContent = 'Saved via Share Sheet (choose Save Image to store in Photos).';
  } else if (msg && res && res.method === 'blob_download') {
    msg.className = 'status-note ok';
    msg.textContent = 'Certificate PNG downloaded. On iPhone you can also press and hold the image to Save to Photos.';
  }
  if (res && res.method !== 'share_cancelled') await logCertExportEvent(ach);
  return res;
};

window.downloadCertificatePng = async function () {
  const ach = appState.completedAchievement;
  if (!ach || !appState.certificateIssued) return null;
  const c = document.getElementById('certCanvas');
  const msg = document.getElementById('certStep1Msg');
  const filename = `abhikism_ErKomJaboNa_${appState.activeCertificateId}_${GAME_VERSION}_9x16.png`;
  let res = null;
  if (window.ABHIKISM_CERT_EXPORT && typeof window.ABHIKISM_CERT_EXPORT.downloadPngFile === 'function') {
    res = await window.ABHIKISM_CERT_EXPORT.downloadPngFile(c, filename);
  } else {
    const a = document.createElement('a');
    a.download = filename;
    a.href = c.toDataURL('image/png');
    document.body.appendChild(a); a.click();
    setTimeout(() => { if (a.parentNode) a.parentNode.removeChild(a); }, 1000);
    res = { method: 'data_url_fallback', filename };
  }
  if (msg) {
    msg.className = 'status-note ok';
    msg.textContent = 'Certificate PNG downloaded.';
  }
  await logCertExportEvent(ach);
  return res;
};

window.refreshGuestCertPreview = function () {
  const ach = appState.completedAchievement;
  if (!ach || appState.isAuthenticated) return;
  const rawName = (document.getElementById('guestCertName')?.value || '').trim();
  renderCollectorCertificate({
    username: 'guest',
    displayName: rawName || 'GUEST COLLECTOR',
    platform: '',
    socialHandle: '',
    certId: `EKJN-GUEST-L${ach.level}`,
    level: ach.level,
    score: ach.score,
    timeFormatted: ach.completionTimeFormatted,
    wordsCollected: ach.wordsCollected,
    targetWords: ach.targetWords
  });
};

window.saveGuestCertificateToPhotos = async function () {
  const ach = appState.completedAchievement;
  if (!ach) return null;
  window.refreshGuestCertPreview();
  const c = document.getElementById('certCanvas');
  const msg = document.getElementById('certGuestMsg');
  const filename = `abhikism_ErKomJaboNa_Guest_L${ach.level}_${GAME_VERSION}_9x16.png`;
  const res = (window.ABHIKISM_CERT_EXPORT && typeof window.ABHIKISM_CERT_EXPORT.saveOrSharePhoto === 'function')
    ? await window.ABHIKISM_CERT_EXPORT.saveOrSharePhoto(c, {
        filename,
        title: 'Er Kom Jabo Na — 9:16 Collector Certificate',
        text: `#abhikism Er Kom Jabo Na, Layer ${ach.level}/5, ${ach.score.toLocaleString()} PTS`
      })
    : await window.downloadGuestCertificatePng();
  if (msg) {
    msg.className = 'status-note ok';
    msg.textContent = 'Guest certificate saved. Sign in to carry these points onto the Global Arcade Leaderboard.';
  }
  return res;
};

window.downloadGuestCertificatePng = async function () {
  const ach = appState.completedAchievement;
  if (!ach) return null;
  window.refreshGuestCertPreview();
  const c = document.getElementById('certCanvas');
  const msg = document.getElementById('certGuestMsg');
  const filename = `abhikism_ErKomJaboNa_Guest_L${ach.level}_${GAME_VERSION}_9x16.png`;
  const res = (window.ABHIKISM_CERT_EXPORT && typeof window.ABHIKISM_CERT_EXPORT.downloadPngFile === 'function')
    ? await window.ABHIKISM_CERT_EXPORT.downloadPngFile(c, filename)
    : { method: 'fallback', filename };
  if (msg) {
    msg.className = 'status-note ok';
    msg.textContent = 'Guest 9:16 PNG downloaded.';
  }
  return res;
};

window.submitVoluntaryNote = async function () {
  const msg = document.getElementById('certStep2Msg');
  const ach = appState.completedAchievement;
  if (!ach || !appState.isAuthenticated) return false;
  const volConsentEl = document.getElementById('volFreeWillCheck');
  if (!volConsentEl || !volConsentEl.checked) {
    msg.className = 'status-note err';
    msg.textContent = 'Please tick the consent checkbox above before submitting your optional details.';
    return false;
  }
  const volName = document.getElementById('volName').value.trim();
  if (volName) {
    renderCollectorCertificate({
      username: appState.loggedInUser,
      displayName: volName,
      platform: document.getElementById('certPlatform').value,
      socialHandle: document.getElementById('certSocialLink').value.trim(),
      certId: appState.activeCertificateId,
      level: ach.level,
      score: ach.score,
      timeFormatted: ach.completionTimeFormatted,
      wordsCollected: ach.wordsCollected,
      targetWords: ach.targetWords
    });
  }
  msg.className = 'status-note';
  msg.textContent = 'Sending optional note…';
  const resp = await postSubmission({
    stage: 'voluntary_freewill_info',
    certificate_id: appState.activeCertificateId || `EKJN-${Date.now().toString(36).toUpperCase()}`,
    game_id: CURRENT_GAME_ID,
    game_title: CURRENT_GAME_TITLE,
    song_id: CURRENT_SONG_ID,
    username: appState.loggedInUser,
    session_token: appState.sessionToken,
    game_version: GAME_VERSION,
    level: ach.level,
    score: ach.score,
    words_collected: ach.wordsCollected,
    target_words: ach.targetWords,
    completeness_pct: 100,
    completion_time_ms: ach.completionTimeMs,
    completion_time_formatted: ach.completionTimeFormatted,
    social_platform: document.getElementById('certPlatform').value,
    social_link: document.getElementById('certSocialLink').value.trim(),
    voluntary_freewill: true,
    voluntary_name: volName,
    voluntary_email: document.getElementById('volEmail').value.trim(),
    voluntary_phone: document.getElementById('volPhone').value.trim(),
    voluntary_location: document.getElementById('volLocation').value.trim(),
    voluntary_favorite_song: document.getElementById('volFavSong').value.trim(),
    voluntary_message: document.getElementById('volMsg').value.trim(),
    voluntary_newsletter_optin: true
  });
  if (resp && resp.ok !== false && (resp.ok === true || resp.status === 'SUCCESS')) {
    msg.className = 'status-note ok';
    msg.textContent = 'Thank you — your personal note has been shared with #abhikism.';
    return true;
  }
  msg.className = 'status-note err';
  msg.textContent = 'Could not verify server delivery right now. Please try again.';
  return false;
};

/* =========================================================================
 * 9. MODALS, 5-REALMS CODEX & ANTI-INJECTION FEEDBACK FIREWALL
 * ========================================================================= */
function pauseForOverlay() {
  cancelAutoAdvance();
  resetTouchInputs();
  engine.setPaused(true);
}

window.closeModal = function (id, keepPending = false) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
  if (id === 'certModal') {
    const cc = document.getElementById('certCanvas');
    if (cc) { cc.width = 1; cc.height = 1; }
  }
  if (!keepPending && appState.levelCompleteOpen && !anyModalOpen()) {
    if (appState.level < 5) {
      window.proceedNextRealm();
      return;
    }
    syncFinaleAuthCta();
    document.getElementById('breakthroughOverlay').classList.add('show');
    return;
  }
  if (appState.started && !appState.levelCompleteOpen && !anyModalOpen()) {
    engine.setPaused(false);
  }
};

window.openAuthModal = function () {
  pauseForOverlay();
  syncAuthUI();
  if (!appState.isAuthenticated && !IS_AUTOTEST_ENV && window.ABHIKISM_TURNSTILE) {
    window.ABHIKISM_TURNSTILE.mount('ekjn-auth-turnstile-slot', appState.authMode === 'register' ? 'signup' : 'login');
  }
  document.getElementById('authModal').classList.add('open');
};

window.openEkjnPointsModal = function () {
  if (window.ABHIKISM_SHELL && typeof window.ABHIKISM_SHELL.openPointsModal === 'function') {
    ['leaderboardModal', 'authModal'].forEach((id) => {
      const m = document.getElementById(id);
      if (m) m.classList.remove('open');
    });
    window.ABHIKISM_SHELL.openPointsModal({
      currentGameId: CURRENT_GAME_ID,
      getAuthState: () => ({ isAuthenticated: appState.isAuthenticated, username: appState.loggedInUser }),
      getLiveGames: () => EKJN_LIVE_GAMES,
      getCurrentRun: () => ({
        score: appState.score,
        level: appState.level,
        collectedCount: appState.wordsCollected,
        targetWords: appState.targetWords
      }),
      onOpen: pauseForOverlay,
      onClose: () => {
        if (appState.started && !appState.levelCompleteOpen && !anyModalOpen()) engine.setPaused(false);
      },
      onOpenAuth: (mode) => {
        window.setAuthMode(mode === 'register' ? 'register' : 'login');
        window.openAuthModal();
      },
      onOpenAccount: () => window.openAuthModal(),
      onOpenGlobalLeaderboard: () => {
        appState.selectedLbGameId = 'global_points';
        window.openLeaderboardModal();
      }
    });
  }
};

window.openLeaderboardModal = function () {
  pauseForOverlay();
  document.getElementById('leaderboardModal').classList.add('open');
  window.refreshLeaderboard();
};

window.openAuthForCert = function () {
  appState.pendingCertAfterAuth = true;
  window.closeModal('certModal', true);
  window.openAuthModal();
};

window.openCertModal = function () {
  pauseForOverlay();
  const gate = document.getElementById('certProgressGate');
  const pane = document.getElementById('certUnlockedPane');
  const ach = appState.completedAchievement;
  if (!ach) {
    gate.style.display = 'block';
    pane.style.display = 'none';
    document.getElementById('certGateSub').textContent = `Current Progress: Layer ${appState.level}/5 (${appState.wordsCollected} / ${appState.targetWords} words)`;
  } else {
    gate.style.display = 'none';
    pane.style.display = 'block';
    document.getElementById('certAchievementSummary').textContent =
      `Earned: Layer ${ach.level}/5 (${ach.realmName}) — ${ach.wordsCollected}/${ach.targetWords} Words, ${ach.score.toLocaleString()} PTS, Time ${ach.completionTimeFormatted}`;
    document.getElementById('certNeedAuthBox').style.display = appState.isAuthenticated ? 'none' : 'block';
    document.getElementById('certStep1Box').style.display = appState.isAuthenticated ? 'block' : 'none';
    let prefillPlat = document.getElementById('certPlatform').value || 'Instagram';
    let prefillHandle = document.getElementById('certSocialLink').value.trim();
    if (appState.isAuthenticated && window.ABHIKISM_SOCIAL) {
      const savedRec = window.ABHIKISM_SOCIAL.getForUser(appState.loggedInUser);
      if (savedRec && savedRec.profiles && savedRec.profiles.length > 0) {
        applySavedSocialToCert(savedRec);
        const primary = savedRec.profiles.find((p) => p.platform === savedRec.primaryPlatform) || savedRec.profiles[0];
        prefillPlat = primary.platform;
        prefillHandle = primary.handle;
      } else {
        hydrateAndPrefillSocial();
      }
    }
    renderCollectorCertificate({
      username: appState.loggedInUser || 'listener',
      displayName: appState.isAuthenticated ? '@' + appState.loggedInUser : 'GUEST COLLECTOR',
      platform: prefillPlat,
      socialHandle: prefillHandle,
      certId: appState.activeCertificateId || 'EKJN-PREVIEW',
      level: ach.level,
      score: ach.score,
      timeFormatted: ach.completionTimeFormatted,
      wordsCollected: ach.wordsCollected,
      targetWords: ach.targetWords
    });
  }
  document.getElementById('certModal').classList.add('open');
};

window.openCodexModal = function () {
  pauseForOverlay();
  const grid = document.getElementById('codexGrid');
  if (grid && !grid.children.length) {
    const esc = (window.ABHIKISM_SHELL && window.ABHIKISM_SHELL.escapeHtml) || ((x) => String(x || ''));
    grid.innerHTML = EKJN_REALMS.map((r) => `
      <article class="codex-card">
        <div class="codex-head">
          <span class="codex-tag">Layer ${r.level}/5</span>
          <span class="codex-meta">${r.cruiseSpeed} m/s | ${r.words} words</span>
        </div>
        <h3>${esc(r.name)}</h3>
        <p class="codex-bn">${esc(r.quoteBn)}</p>
        <p class="codex-desc">${esc(String(r.summary).replace(/\s*·\s*/g, ', '))}</p>
      </article>
    `).join('');
  }
  document.getElementById('codexModal').classList.add('open');
};

function scanFeedbackSecurityClient(rawText) {
  if (window.ABHIKISM_SHELL && typeof window.ABHIKISM_SHELL.scanFeedbackSecurity === 'function') {
    return window.ABHIKISM_SHELL.scanFeedbackSecurity(rawText);
  }
  const trimmed = String(rawText ?? '').trim();
  if (trimmed.length < 6) return { safe: false, code: 'TOO_SHORT', reason: 'Please write at least 6 characters.' };
  return { safe: true, code: 'PASSED_CLIENT', cleaned: trimmed.replace(/[<>]/g, '') };
}

window.selectFeedbackCategory = function (cat) {
  appState.selectedFeedbackCategory = ['bug', 'improvement', 'feedback'].includes(cat) ? cat : 'feedback';
  document.querySelectorAll('#fbCatRow .fb-cat-pill').forEach((b) => b.classList.toggle('active', b.dataset.fbCat === appState.selectedFeedbackCategory));
};

window.openFeedbackModal = function () {
  pauseForOverlay();
  const gate = document.getElementById('fbAuthGate');
  const form = document.getElementById('fbFormPane');
  const msg = document.getElementById('fbStatusMsg');
  msg.className = 'status-note';
  msg.textContent = '';
  gate.style.display = appState.isAuthenticated ? 'none' : 'block';
  form.style.display = appState.isAuthenticated ? 'block' : 'none';
  if (appState.isAuthenticated) {
    const realm = EKJN_REALMS[appState.level - 1] || EKJN_REALMS[0];
    const dev = `${window.innerWidth}x${window.innerHeight}, ${isTouchDevice() ? 'Mobile' : 'Desktop'}`;
    document.getElementById('fbMetaStrip').textContent = `User: @${appState.loggedInUser} | Er Kom Jabo Na (${GAME_VERSION}) | Layer ${realm.level}/5 (${realm.name}) | ${dev}`;
    if (!IS_AUTOTEST_ENV && window.ABHIKISM_TURNSTILE) {
      window.ABHIKISM_TURNSTILE.mount('ekjn-fb-turnstile-slot', 'feedback');
    }
  }
  document.getElementById('feedbackModal').classList.add('open');
};

window.openAuthForFeedback = function () {
  appState.pendingFeedbackAfterAuth = true;
  window.closeModal('feedbackModal', true);
  window.openAuthModal();
};

window.submitPlayerFeedback = async function () {
  const msg = document.getElementById('fbStatusMsg');
  const inp = document.getElementById('fbMessageInput');
  const btn = document.getElementById('btnSubmitFeedback');
  msg.className = 'status-note';
  if (!appState.isAuthenticated) { window.openFeedbackModal(); return { ok: false, status: 'AUTH_REQUIRED' }; }
  if (document.getElementById('fbHpCheck').value.trim()) return { ok: false, status: 'REJECTED_BOT' };
  const sec = scanFeedbackSecurityClient(inp.value);
  if (!sec.safe) {
    msg.className = 'status-note err';
    msg.textContent = `Security Check Blocked: ${sec.reason}`;
    return { ok: false, status: 'SECURITY_BLOCKED', code: sec.code };
  }
  if (IS_AUTOTEST_ENV) {
    msg.className = 'status-note ok';
    msg.textContent = 'Security check passed (dry-run mode).';
    return { ok: true, status: 'SUCCESS', dry_run: true };
  }
  const whFb = getWebhookUrl();
  const isCfFb = isCfEkjnApi(whFb);
  const onAbkFb = Boolean(window.ABHIKISM_TURNSTILE && window.ABHIKISM_TURNSTILE.isProdAbhikismHost());
  const turnstileToken = window.ABHIKISM_TURNSTILE ? window.ABHIKISM_TURNSTILE.getToken('ekjn-fb-turnstile-slot') : '';
  if (isCfFb && onAbkFb && !turnstileToken) {
    msg.className = 'status-note err';
    msg.textContent = 'Please complete the quick security check below before sending.';
    if (window.ABHIKISM_TURNSTILE) window.ABHIKISM_TURNSTILE.mount('ekjn-fb-turnstile-slot', 'feedback');
    return { ok: false, status: 'TURNSTILE_REQUIRED' };
  }
  btn.disabled = true;
  btn.textContent = 'Checking & Sending…';
  try {
    const dev = `${window.innerWidth}x${window.innerHeight} | ${isTouchDevice() ? 'Mobile' : 'Desktop'}`;
    const res = await fetch(whFb, {
      method: 'POST',
      credentials: isCfFb ? 'include' : 'omit',
      headers: { 'Content-Type': isCfFb ? 'application/json' : 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'submit_feedback',
        session_token: appState.sessionToken || '',
        feedback_category: appState.selectedFeedbackCategory || 'feedback',
        message: sec.cleaned,
        game_id: CURRENT_GAME_ID,
        game_title: CURRENT_GAME_TITLE,
        game_version: GAME_VERSION,
        level: appState.level,
        device_info: dev,
        cf_turnstile_token: turnstileToken,
        source_origin: window.location.hostname || 'games.abhikism.com'
      })
    });
    const data = await res.json().catch(() => null);
    if (data && data.ok) {
      inp.value = '';
      document.getElementById('fbCharCount').textContent = '0 / 1500';
      msg.className = 'status-note ok';
      msg.textContent = data.message || 'Thank you, feedback sent to #abhikism.';
      return { ok: true, data };
    }
    msg.className = 'status-note err';
    msg.textContent = (data && data.message) || 'Could not submit feedback right now.';
    return { ok: false, data };
  } catch (_) {
    msg.className = 'status-note err';
    msg.textContent = 'Unable to reach #abhikism feedback service right now.';
    return { ok: false };
  } finally {
    if (isCfFb && window.ABHIKISM_TURNSTILE && typeof window.ABHIKISM_TURNSTILE.reset === 'function') {
      window.ABHIKISM_TURNSTILE.reset('ekjn-fb-turnstile-slot');
    }
    btn.disabled = false;
    btn.textContent = 'Send Feedback';
  }
};

window.cycleScript = function () {
  const order = ['bilingual', 'bn', 'rom'];
  appState.scriptMode = order[(order.indexOf(appState.scriptMode) + 1) % order.length];
  const labels = { bilingual: 'Bilingual', bn: 'বাংলা Only', rom: 'Romanized' };
  const valEl = document.getElementById('btnScriptVal');
  if (valEl) valEl.textContent = labels[appState.scriptMode];
  engine.setScriptMode(appState.scriptMode);
};

window.toggleContrastSafe = function () {
  if (window.ABHIKISM_SHELL && typeof window.ABHIKISM_SHELL.toggleContrast === 'function') {
    const hc = window.ABHIKISM_SHELL.toggleContrast();
    engine.setHighContrast(hc);
  }
};

/* =========================================================================
 * 10. ENTER WORLD & CLOUD RESUME HYDRATION
 * ========================================================================= */
window.enterWorld = async function () {
  document.getElementById('coverOverlay').classList.add('hidden');
  document.body.classList.add('game-entered');
  appState.started = true;
  initYouTubeSoundtrack();

  if (!appState.resumeChecked && appState.isAuthenticated && window.ABHIKISM_PLAYER_SYNC) {
    appState.resumeChecked = true;
    if (typeof window.ABHIKISM_PLAYER_SYNC.ensureHydrated === 'function') {
      await window.ABHIKISM_PLAYER_SYNC.ensureHydrated(3500);
    }
    const saved = window.ABHIKISM_PLAYER_SYNC.getSavedProgress(CURRENT_GAME_ID);
    if (saved && (saved.level > 1 || saved.collected_count > 0 || saved.score > 0)) {
      engine.resumeFromSnapshot(saved);
      if (saved.score > 0 && !IS_AUTOTEST_ENV) {
        window.ABHIKISM_PLAYER_SYNC.flushNow(buildProgressSnapshot(false), saved.score, 'RESUME_SYNC', false);
      }
      if (window.ABHIKISM_SHELL && typeof window.ABHIKISM_SHELL.showResumeToast === 'function') {
        const snap = engine.getTelemetry();
        window.ABHIKISM_SHELL.showResumeToast({
          level: snap.level,
          collectedCount: snap.wordsCollected,
          targetWords: snap.targetWords,
          score: snap.score,
          autoHideMs: 9000,
          onStartFresh: () => {
            engine.startNewRun(1);
            if (window.ABHIKISM_PLAYER_SYNC) {
              window.ABHIKISM_PLAYER_SYNC.clearSavedProgress(CURRENT_GAME_ID, appState.bestRunScore, 'START_FRESH');
            }
          }
        });
      }
      return;
    }
  }
  engine.startNewRun(1);
};

/* =========================================================================
 * 11. AUTOMATED QA BRIDGE (READ-ONLY + ?autotest=1 DRY-RUN HOOKS)
 * ========================================================================= */
window.__EKJN_PROD_QA__ = isNonProdHost() ? Object.assign({
  getState: () => Object.assign({}, engine.getTelemetry(), {
    gameId: CURRENT_GAME_ID,
    version: GAME_VERSION,
    started: appState.started,
    calibrated: appState.calibrated,
    levelCompleteOpen: appState.levelCompleteOpen,
    threeStrikeOpen: appState.threeStrikeOpen,
    isAdmin: isAdminUser(),
    hasAchievement: Boolean(appState.completedAchievement),
    trueLyricsCount: EKJN_TRUE_LYRICS.length
  }),
  jumpLevel: (lv, words = 0) => {
    document.getElementById('coverOverlay').classList.add('hidden');
    document.body.classList.add('game-entered');
    document.getElementById('breakthroughOverlay').classList.remove('show', 'finale-mode');
    document.getElementById('threeStrikeOverlay').classList.remove('show');
    appState.started = true;
    appState.levelCompleteOpen = false;
    appState.threeStrikeOpen = false;
    const snap = engine.qaJumpToLevel(lv, words);
    syncHudFromSnapshot(snap);
    return snap;
  },
  collectNextTrueWord: () => engine.qaCollectNextTrueWord(),
  hitWrongWord: () => engine.qaHitWrongWord(),
  completeCurrentLevel: () => {
    let guard = 0;
    while (!appState.levelCompleteOpen && guard < 140) {
      guard += 1;
      const snap = engine.qaCollectNextTrueWord();
      if (!snap || snap.levelCompleteFrozen) break;
    }
    return engine.getTelemetry();
  },
  forceHaloPulse: (kind) => engine.qaForceHaloPulse(kind),
  scanFeedback: (t) => scanFeedbackSecurityClient(t),
  getAudioHealth: () => getAudioHealthSnapshot(),
  triggerAudioFallback: (r) => activateFallbackSoundtrack(r),
  getPerfTelemetry: () => perfGov.getTelemetry(),
  simulatePerfStress: (w, d, n) => perfGov.simulateStress(w, d, n),
  runOfflineAudioAudit: (r) => engine.runOfflineAudioAudit(r)
}, IS_AUTOTEST_ENV ? {
  setTestAuth: (u, role) => {
    saveSession(u, 'ekjn_qa_tok', `${u}@example.com`, role);
    appState.lbCachedRows = [
      { rank: 1, player_name: '@abhik', username: 'abhik', level: 5, score: 12450, completion_time_formatted: '02:18.4', game_version: GAME_VERSION, social_handle: '@abhikism' }
    ];
    syncAdminLeaderboardUi();
    renderLeaderboardRows();
  },
  clearTestAuth: () => {
    appState.isAuthenticated = false;
    appState.loggedInUser = '';
    appState.userRole = 'member';
    appState.sessionToken = '';
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
    } catch (_) {}
    if (window.ABHIKISM_PLAYER_SYNC) window.ABHIKISM_PLAYER_SYNC.hydrate(false);
    syncAuthUI();
  }
} : {}) : {
  getPerfTelemetry: () => perfGov.getTelemetry(),
  getAudioHealth: () => getAudioHealthSnapshot()
};

/* =========================================================================
 * 12. INITIALIZE SHELL, SYNC, YOUTUBE PRELOAD & 14-FRAME CALIBRATION
 * ========================================================================= */
function boot() {
  syncViewportBounds();
  syncTouchControlsVisibility();
  syncMuteSongUi();
  bindTouchControls();
  bindKeyboardAndLifecycle();

  if (window.ABHIKISM_SHELL && typeof window.ABHIKISM_SHELL.restoreContrast === 'function') {
    const hc = window.ABHIKISM_SHELL.restoreContrast();
    engine.setHighContrast(hc);
  }

  const coverHubEl = document.getElementById('btnCoverAllGames');
  if (coverHubEl) coverHubEl.setAttribute('href', resolveGamesHubHref());
  const hudHubEl = document.getElementById('linkAllGames');
  if (hudHubEl) hudHubEl.setAttribute('href', resolveGamesHubHref());

  restoreSession();
  if (window.ABHIKISM_PLAYER_SYNC) {
    window.ABHIKISM_PLAYER_SYNC.configure({
      gameId: CURRENT_GAME_ID,
      gameTitle: CURRENT_GAME_TITLE,
      gameVersion: GAME_VERSION,
      webhookUrl: getWebhookUrl(),
      getAuth: () => ({ isAuthenticated: appState.isAuthenticated, username: appState.loggedInUser, sessionToken: appState.sessionToken })
    });
    window.ABHIKISM_PLAYER_SYNC.onChange(() => {
      syncAuthGlobalSummary();
      const prof = window.ABHIKISM_PLAYER_SYNC.getProfile();
      const prevBest = Number((prof && prof.points_by_game && prof.points_by_game[CURRENT_GAME_ID]) || 0);
      if (prevBest > 0) {
        appState.bestRunScore = Math.max(appState.bestRunScore, prevBest);
        engine.setBestRunScore(appState.bestRunScore);
      }
      if (window.ABHIKISM_SHELL && typeof window.ABHIKISM_SHELL.syncHudPointsButtons === 'function') {
        window.ABHIKISM_SHELL.syncHudPointsButtons(appState.score);
      }
    });
    window.ABHIKISM_PLAYER_SYNC.hydrate(!IS_AUTOTEST_ENV);
  }

  preloadYouTubeSoundtrack();
  engine.runCalibrationWarmup();
  if (window.location.hash === '#leaderboard') window.openLeaderboardModal();
}

boot();
