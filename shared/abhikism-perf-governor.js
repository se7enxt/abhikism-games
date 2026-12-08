/* #ABHIKISM Shared Adaptive Performance, Bandwidth & Memory Governor v1.0.0
 * Reusable across all #ABHIKISM interactive song games (Taar Kata Ektara,
 * DaakBaksher Gaan, and future arcade titles). Zero external dependencies,
 * zero hot-loop allocations, iOS Safari & Android/Desktop compatible.
 */
(function (root) {
  'use strict';

  const VERSION = '1.1.0';
  const TIER_NAMES = ['LITE', 'BALANCED', 'HIGH', 'ULTRA'];

  // Tier specs: pixel budget & FPS caps protect mobile GPU & prevent iOS WebKit Jetsam reloads.
  // Audio source is strictly untouched by FPS tiering (only low-bandwidth video quality hint).
  const TIER_SPECS = [
    {
      tier: 0, tierName: 'LITE',
      maxDpr: 1.0, maxPixels: 380000,
      backdropBlur: false, paperOverlay: false,
      particleScale: 0.25, speedLines: 6,
      canvasFps: 24, ribbonCount: 2, ribbonStepX: 60, maxParticles: 8,
      ytQuality: 'tiny'
    },
    {
      tier: 1, tierName: 'BALANCED',
      maxDpr: 1.25, maxPixels: 620000,
      backdropBlur: false, paperOverlay: false,
      particleScale: 0.45, speedLines: 12,
      canvasFps: 36, ribbonCount: 3, ribbonStepX: 46, maxParticles: 14,
      ytQuality: 'tiny'
    },
    {
      tier: 2, tierName: 'HIGH',
      maxDpr: 1.5, maxPixels: 1050000,
      backdropBlur: false, paperOverlay: true,
      particleScale: 0.78, speedLines: 20,
      canvasFps: 60, ribbonCount: 5, ribbonStepX: 36, maxParticles: 24,
      ytQuality: 'small'
    },
    {
      tier: 3, tierName: 'ULTRA',
      maxDpr: 2.0, maxPixels: 1850000,
      backdropBlur: true, paperOverlay: true,
      particleScale: 1.0, speedLines: 32,
      canvasFps: 60, ribbonCount: 7, ribbonStepX: 28, maxParticles: 36,
      ytQuality: 'small'
    }
  ];

  function detectEnvironment() {
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    const isInAppWebView = /WhatsApp|FBAN|FBAV|Instagram|Line\/|MicroMessenger/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isTouchMobile = Boolean(
      (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      /iPhone|iPad|iPod|Android|Mobile/i.test(ua) ||
      (typeof window !== 'undefined' && window.innerWidth <= 768)
    );
    const deviceMemory = (typeof navigator !== 'undefined' && typeof navigator.deviceMemory === 'number' && navigator.deviceMemory > 0)
      ? navigator.deviceMemory : null;
    const hardwareConcurrency = (typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency > 0)
      ? navigator.hardwareConcurrency : null;
    const prefersReducedMotion = Boolean(
      typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    // Bandwidth probe: Network Information API (Android/Chrome) + Navigation Timing fallback (iOS Safari)
    const conn = (typeof navigator !== 'undefined') && (navigator.connection || navigator.mozConnection || navigator.webkitConnection);
    let bandwidthClass = 'fast';
    let saveData = false;
    let effectiveType = null;
    let downlink = null;
    if (conn) {
      saveData = Boolean(conn.saveData);
      effectiveType = conn.effectiveType || null;
      downlink = typeof conn.downlink === 'number' ? conn.downlink : null;
      if (saveData || effectiveType === 'slow-2g' || effectiveType === '2g' || (downlink !== null && downlink > 0 && downlink < 1.2)) {
        bandwidthClass = 'constrained';
      } else if (effectiveType === '3g' || (downlink !== null && downlink > 0 && downlink < 3.5)) {
        bandwidthClass = 'moderate';
      }
    } else if (typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function') {
      try {
        const nav = performance.getEntriesByType('navigation')[0];
        if (nav && nav.responseEnd > 0 && nav.requestStart > 0) {
          const loadMs = nav.responseEnd - nav.requestStart;
          if (loadMs > 2400) bandwidthClass = 'constrained';
          else if (loadMs > 1100) bandwidthClass = 'moderate';
        }
      } catch (_) {}
    }

    const lowMem = deviceMemory !== null && deviceMemory <= 4;
    const veryLowMem = deviceMemory !== null && deviceMemory <= 2;
    const lowCpu = hardwareConcurrency !== null && hardwareConcurrency <= 4;

    // Boot tier assignment:
    // - iOS Safari & Chrome-on-iOS (WKWebView) do not expose navigator.deviceMemory and enforce strict Jetsam RAM limits;
    //   booting iOS at BALANCED (maxDpr 1.25, 620k px cap, 36fps, zero offscreen paper-grain pass, zero blur) prevents tab reloads.
    // - Desktop starts at ULTRA (maxDpr 2.0)
    // - Constrained memory / in-app WebView / saveData / reduced-motion starts at LITE
    let bootTier = 3;
    if (veryLowMem || isInAppWebView || prefersReducedMotion || saveData) {
      bootTier = 0;
    } else if (isIOS || lowMem || lowCpu || bandwidthClass === 'constrained') {
      bootTier = 1;
    } else if (isTouchMobile || bandwidthClass === 'moderate') {
      bootTier = 2;
    }

    return {
      isTouchMobile,
      isIOS,
      isInAppWebView,
      deviceMemory,
      hardwareConcurrency,
      prefersReducedMotion,
      bandwidthClass,
      saveData,
      effectiveType,
      downlink,
      bootTier
    };
  }

  function applyBodyClasses(tier, env) {
    if (typeof document === 'undefined' || !document.body) return;
    const spec = TIER_SPECS[tier];
    document.body.dataset.perfTier = spec.tierName.toLowerCase();
    document.body.classList.toggle('perf-no-blur', !spec.backdropBlur || env.isTouchMobile || env.isIOS);
    document.body.classList.toggle('perf-lite', tier <= 1 || env.isInAppWebView);
    document.body.classList.toggle('perf-ultra-lite', tier === 0);
  }

  function createGovernor(opts) {
    const cfg = opts || {};
    const gameId = String(cfg.gameId || 'abhikism-game');
    const isAutotest = Boolean(cfg.isAutotest);
    const env = detectEnvironment();

    let currentTier = env.bootTier;
    const bootMaxTier = env.bootTier;
    let downshifts = 0;
    let upshifts = 0;
    let lastReason = 'boot_' + TIER_NAMES[currentTier].toLowerCase();
    let lastSwitchTs = (typeof performance !== 'undefined') ? performance.now() : 0;

    // Fixed zero-allocation ring buffers for real-time closed-loop governance
    const WINDOW = 45;
    const deltaRing = new Float32Array(WINDOW);
    const workRing = new Float32Array(WINDOW);
    const sortScratch = new Float32Array(WINDOW);
    let ringIdx = 0;
    let ringCount = 0;
    let emaWorkMs = 6.0;
    let emaDeltaMs = 16.67;
    let p90DeltaMs = 16.67;
    let smoothStartTs = lastSwitchTs;

    const listeners = [];
    if (typeof cfg.onChange === 'function') listeners.push(cfg.onChange);

    function buildProfileSnapshot(tier) {
      const s = TIER_SPECS[tier];
      return {
        tier: s.tier,
        tierName: s.tierName,
        maxDpr: s.maxDpr,
        maxPixels: s.maxPixels,
        backdropBlur: Boolean(s.backdropBlur && !env.isTouchMobile && !env.isIOS),
        paperOverlay: s.paperOverlay,
        particleScale: s.particleScale,
        speedLines: s.speedLines,
        canvasFps: s.canvasFps,
        ribbonCount: s.ribbonCount,
        ribbonStepX: s.ribbonStepX,
        maxParticles: s.maxParticles,
        ytQuality: s.ytQuality,
        isTouchMobile: env.isTouchMobile,
        isIOS: env.isIOS,
        isInAppWebView: env.isInAppWebView,
        isLite: tier <= 1 || env.isInAppWebView,
        isUltraLite: tier === 0,
        bandwidthClass: env.bandwidthClass,
        computeDpr: function (w, h) {
          const rawDpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
          const area = Math.max(1, Math.round(w || 1) * Math.round(h || 1));
          const memCapDpr = Math.sqrt(s.maxPixels / area);
          const clamped = Math.min(rawDpr, s.maxDpr, Math.max(0.85, memCapDpr));
          return Math.round(clamped * 20) / 20;
        }
      };
    }

    let cachedProfile = buildProfileSnapshot(currentTier);

    function commitTier(nextTier, reason, nowTs) {
      const clamped = Math.max(0, Math.min(3, nextTier));
      if (clamped === currentTier) return false;
      if (clamped < currentTier) downshifts++;
      else upshifts++;
      currentTier = clamped;
      lastReason = String(reason || 'adaptive');
      lastSwitchTs = nowTs || ((typeof performance !== 'undefined') ? performance.now() : 0);
      smoothStartTs = lastSwitchTs;
      ringIdx = 0;
      ringCount = 0;
      cachedProfile = buildProfileSnapshot(currentTier);
      applyBodyClasses(currentTier, env);
      for (let i = 0; i < listeners.length; i++) {
        try { listeners[i](cachedProfile, lastReason); } catch (_) {}
      }
      return true;
    }

    function applyInitialClasses() {
      applyBodyClasses(currentTier, env);
    }
    if (typeof document !== 'undefined') {
      if (document.body) applyInitialClasses();
      else document.addEventListener('DOMContentLoaded', applyInitialClasses, { once: true });
    }

    // Listen for live network transitions (e.g. Wi-Fi -> 3G cellular on mobile)
    const conn = (typeof navigator !== 'undefined') && (navigator.connection || navigator.mozConnection || navigator.webkitConnection);
    if (conn && typeof conn.addEventListener === 'function') {
      conn.addEventListener('change', function () {
        if (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') {
          env.bandwidthClass = 'constrained';
          if (currentTier > 1) commitTier(1, 'network_constrained');
        }
      });
    }

    function evaluateWindow(nowTs) {
      if (isAutotest || ringCount < WINDOW) return;
      let jankCount = 0;
      for (let i = 0; i < WINDOW; i++) {
        const d = deltaRing[i];
        sortScratch[i] = d;
        if (d > 24.5 || workRing[i] > 12.5) jankCount++;
      }
      sortScratch.sort();
      p90DeltaMs = sortScratch[Math.floor(WINDOW * 0.9)];
      const jankRatio = jankCount / WINDOW;
      const sinceSwitch = nowTs - lastSwitchTs;

      // Downshift quickly (2.2s cooldown) when GPU/CPU frame budget is consistently exceeded
      if (currentTier > 0 && sinceSwitch >= 2200) {
        if (p90DeltaMs > 24.5 || emaWorkMs > 11.5 || jankRatio >= 0.28) {
          commitTier(currentTier - 1, 'frame_jank_p90_' + Math.round(p90DeltaMs) + 'ms', nowTs);
          return;
        }
      }

      // Hysteresis upshift: only step back up after 8+ smooth seconds (max 2 upshifts/session)
      if (p90DeltaMs < 18.5 && emaWorkMs < 5.5 && jankRatio === 0) {
        if (currentTier < bootMaxTier && upshifts < 2 && (nowTs - smoothStartTs) >= 8500 && sinceSwitch >= 8500) {
          commitTier(currentTier + 1, 'sustained_smooth_recovery', nowTs);
        }
      } else {
        smoothStartTs = nowTs;
      }
    }

    function recordFrame(workMs, deltaMs, nowOverride) {
      if (deltaMs > 250 || deltaMs < 1) return; // ignore tab-switch or pause spikes
      const w = Math.max(0, Math.min(200, Number(workMs) || 0));
      const d = Math.max(4, Math.min(250, Number(deltaMs) || 16.67));
      emaWorkMs = emaWorkMs * 0.90 + w * 0.10;
      emaDeltaMs = emaDeltaMs * 0.90 + d * 0.10;
      deltaRing[ringIdx] = d;
      workRing[ringIdx] = w;
      ringIdx = (ringIdx + 1) % WINDOW;
      if (ringCount < WINDOW) ringCount++;
      if (ringIdx === 0) {
        const nowTs = typeof nowOverride === 'number' ? nowOverride : ((typeof performance !== 'undefined') ? performance.now() : 0);
        evaluateWindow(nowTs);
      }
    }

    function getTelemetry() {
      return {
        version: VERSION,
        gameId,
        tier: currentTier,
        tierName: TIER_NAMES[currentTier],
        bootTier: bootMaxTier,
        bootTierName: TIER_NAMES[bootMaxTier],
        emaWorkMs: +emaWorkMs.toFixed(2),
        emaDeltaMs: +emaDeltaMs.toFixed(2),
        p90DeltaMs: +p90DeltaMs.toFixed(2),
        estFps: +(1000 / Math.max(8, emaDeltaMs)).toFixed(1),
        maxDpr: cachedProfile.maxDpr,
        maxPixels: cachedProfile.maxPixels,
        backdropBlur: cachedProfile.backdropBlur,
        paperOverlay: cachedProfile.paperOverlay,
        ytQuality: cachedProfile.ytQuality,
        bandwidthClass: env.bandwidthClass,
        isTouchMobile: env.isTouchMobile,
        isIOS: env.isIOS,
        deviceMemory: env.deviceMemory,
        hardwareConcurrency: env.hardwareConcurrency,
        downshifts,
        upshifts,
        lastReason
      };
    }

    return {
      getProfile: function () { return cachedProfile; },
      getTier: function () { return currentTier; },
      recordFrame,
      onTierChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); },
      forceTier: function (tier, reason) { return commitTier(tier, reason || 'manual_override'); },
      simulateStress: function (workMs, deltaMs, frames) {
        const n = Math.max(WINDOW, frames || WINDOW);
        const fakeNow = ((typeof performance !== 'undefined') ? performance.now() : 0) + 5000;
        for (let i = 0; i < n; i++) recordFrame(workMs, deltaMs, fakeNow);
        return getTelemetry();
      },
      getTelemetry
    };
  }

  root.ABHIKISM_PERF = {
    version: VERSION,
    TIER_NAMES,
    TIER_SPECS,
    detectEnvironment,
    createGovernor
  };
})(typeof window !== 'undefined' ? window : globalThis);
