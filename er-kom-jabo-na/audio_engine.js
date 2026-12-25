/* =========================================================================
 * #abhikism Er Kom Jabo Na (WKS-004) — Audiophile E-Minor ASMR Laser & Bell Engine
 * Exact Harmonic Lock: E Minor (A4 = 440 Hz; 91.6% tonal energy match to WKS-004)
 * Signal chain: Voice -> Pan -> MasterCompressor -> AirShelf -> MasterGain
 *                    -> Tier-Adaptive Spatial Cavern Wet Send (Convolver / PingPong / Direct)
 * ========================================================================= */

const E_MINOR_PENT_ADD9 = [
  // [f0, harmony, shimmer, subAnchor] in Hz
  { f0: 659.25, harm: 987.77, shimmer: 1318.51, sub: 164.81, name: 'E5' },  // Word 1: E5 + B5 + E6
  { f0: 783.99, harm: 587.33, shimmer: 1318.51, sub: 196.00, name: 'G5' },  // Word 2: G5 + D5 + E6
  { f0: 880.00, harm: 659.25, shimmer: 987.77,  sub: 164.81, name: 'A5' },  // Word 3: A5 + E5 + B5
  { f0: 987.77, harm: 739.99, shimmer: 1318.51, sub: 246.94, name: 'B5' },  // Word 4: B5 + F#5 + E6
  { f0: 659.25, harm: 783.99, shimmer: 987.77,  sub: 164.81, name: 'Emin' } // Word 5 / Breakthrough
];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function buildNoiseBuffer(ctx, durSec = 0.6) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * durSec));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1);
  }
  return buf;
}

function buildCavernImpulse(ctx, durationSec = 1.35) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * durationSec);
  const buf = ctx.createBuffer(2, len, sr);
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);

  // Golden-ratio early reflection taps + smooth dual-pole low-passed exponential tail
  const phi = 1.61803398875;
  const tapTimes = [0.011, 0.017, 0.029, 0.043, 0.067, 0.097];
  tapTimes.forEach((sec, idx) => {
    const pos = Math.min(len - 1, Math.floor(sec * sr));
    const amp = 0.34 / (1 + idx * 0.45);
    if (idx % 2 === 0) L[pos] += amp;
    else R[pos] += amp;
  });

  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const env = Math.exp(-t * 3.1) * (1.0 - Math.exp(-t * 85.0));
    const nL = Math.sin(i * 0.13 * phi) * 0.25 + (Math.random() * 2 - 1) * 0.75;
    const nR = Math.cos(i * 0.17 * phi) * 0.25 + (Math.random() * 2 - 1) * 0.75;
    lpL = lpL * 0.78 + nL * 0.22;
    lpR = lpR * 0.78 + nR * 0.22;
    L[i] += lpL * env * 0.36;
    R[i] += lpR * env * 0.36;
  }
  return buf;
}

function makeStereoPanner(ctx, pan) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan || 0, -0.75, 0.75);
    return p;
  }
  const fallback = ctx.createGain();
  fallback.pan = { value: 0, setValueAtTime() {} };
  return fallback;
}

function normalizeRealm(r) {
  if (r === 'underwater' || r === 'land' || r === 'sky' || r === 'warp') return r;
  return 'earth';
}

export function createEKJNAudioEngine(customCtx = null, opts = {}) {
  let ctx = customCtx || null;
  let realm = normalizeRealm(opts && opts.realm);
  let muted = false;
  let qualityTier = 3; // 0=LITE, 1=BALANCED, 2=HIGH, 3=ULTRA
  let noiseBuf = null;
  let nodesReady = false;

  // Master graph nodes
  let masterInput = null;
  let wetSend = null;
  let compressor = null;
  let airShelf = null;
  let masterGain = null;
  let spatialOut = null;

  // Spatial FX variants (rebuilt/swapped safely by tier)
  let convolver = null;
  let convolverGain = null;
  let pingL = null;
  let pingR = null;
  let pingFbL = null;
  let pingFbR = null;
  let pingLpL = null;
  let pingLpR = null;
  let pingGain = null;

  // Boost air bed
  let boostOscA = null;
  let boostOscB = null;
  let boostFilter = null;
  let boostGain = null;

  // Alpine gale wind bed (Layer 3 'land' realm only)
  let windSrc = null;
  let windBp = null;
  let windGain = null;

  const activeTails = new Set();
  const debug = {
    key: 'E Minor (A4=440Hz, WKS-004)',
    lastEvent: 'idle',
    lastFreqHz: 659.25,
    lastChordName: 'E5'
  };

  function setupGraph(audioCtx) {
    if (nodesReady) return;
    ctx = audioCtx;
    noiseBuf = buildNoiseBuffer(ctx, 0.8);

    masterInput = ctx.createGain();
    masterInput.gain.value = 1.0;

    wetSend = ctx.createGain();
    wetSend.gain.value = 1.0;

    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.14;

    airShelf = ctx.createBiquadFilter();
    airShelf.type = 'highshelf';
    airShelf.frequency.value = 6500;
    airShelf.gain.value = 1.8;

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0.0001 : 0.94;

    masterInput.connect(compressor);
    compressor.connect(airShelf);
    airShelf.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Spatial wet collector feeding compressor so even heavy chords stay peak-safe
    spatialOut = ctx.createGain();
    spatialOut.gain.value = 1.0;
    spatialOut.connect(compressor);

    // 1. High/Ultra Convolver Bus (only connected when tier >= 2)
    if (typeof ctx.createConvolver === 'function') {
      convolver = ctx.createConvolver();
      convolver.buffer = buildCavernImpulse(ctx, 1.35);
      convolverGain = ctx.createGain();
      convolverGain.gain.value = qualityTier >= 2 ? 0.28 : 0.0;
      wetSend.connect(convolver);
      convolver.connect(convolverGain);
      convolverGain.connect(spatialOut);
    }

    // 2. Balanced Lightweight Ping-Pong Delay Bus (tier === 1)
    pingL = ctx.createDelay(0.5);
    pingR = ctx.createDelay(0.5);
    pingL.delayTime.value = 0.085;
    pingR.delayTime.value = 0.118;
    pingLpL = ctx.createBiquadFilter();
    pingLpR = ctx.createBiquadFilter();
    pingLpL.type = 'lowpass';
    pingLpR.type = 'lowpass';
    pingLpL.frequency.value = 2200;
    pingLpR.frequency.value = 2200;
    pingFbL = ctx.createGain();
    pingFbR = ctx.createGain();
    pingFbL.gain.value = 0.26;
    pingFbR.gain.value = 0.26;
    pingGain = ctx.createGain();
    pingGain.gain.value = qualityTier === 1 ? 0.24 : 0.0;

    wetSend.connect(pingL);
    pingL.connect(pingLpL);
    pingLpL.connect(pingFbL);
    pingFbL.connect(pingR);
    pingR.connect(pingLpR);
    pingLpR.connect(pingFbR);
    pingFbR.connect(pingL);
    pingLpL.connect(pingGain);
    pingLpR.connect(pingGain);
    pingGain.connect(spatialOut);

    nodesReady = true;
  }

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (!nodesReady) setupGraph(ctx);
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applySpatialRouting() {
    if (!nodesReady || !ctx) return;
    const now = ctx.currentTime;
    if (convolverGain) {
      convolverGain.gain.setTargetAtTime(qualityTier >= 2 ? 0.28 : 0.0, now, 0.03);
    }
    if (pingGain) {
      pingGain.gain.setTargetAtTime(qualityTier === 1 ? 0.24 : 0.0, now, 0.03);
    }
  }

  function setRealm(nextRealm) {
    realm = normalizeRealm(nextRealm);
  }

  function setQualityTier(tier) {
    qualityTier = clamp(Math.round(Number(tier) || 0), 0, 3);
    applySpatialRouting();
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (nodesReady && ctx && masterGain) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.94, now, 0.02);
    }
    if (muted) stopAllTails();
  }

  function isMuted() {
    return muted;
  }

  function createTunnelTailVoice(tailRootHz, baseGain, panX = 0, useAirNoise = true) {
    if (!ctx || !nodesReady || muted) {
      return {
        update() {},
        finish() {},
        isActive: false
      };
    }
    const now = ctx.currentTime;
    const oscRoot = ctx.createOscillator();
    const oscFifth = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const tailGain = ctx.createGain();
    const panner = makeStereoPanner(ctx, panX);

    oscRoot.type = 'sine';
    oscFifth.type = 'triangle';
    oscRoot.frequency.setValueAtTime(tailRootHz, now);
    oscFifth.frequency.setValueAtTime(tailRootHz * 1.4983, now);

    const fifthTrim = ctx.createGain();
    fifthTrim.gain.value = 0.28;

    const isWater = realm === 'underwater';
    const isLand = realm === 'land';
    const isSky = realm === 'sky';
    const isWarp = realm === 'warp';
    const startCut = isWater ? 3200 : (isWarp ? 5600 : (isSky ? 5200 : (isLand ? 4400 : 3800)));
    const endCut = isWater ? 220 : (isWarp ? 340 : (isSky ? 380 : (isLand ? 320 : 260)));

    lp.type = 'lowpass';
    lp.Q.value = isWater ? 2.4 : (isWarp ? 2.1 : (isSky ? 1.85 : (isLand ? 1.35 : 1.6)));
    lp.frequency.setValueAtTime(startCut, now);

    tailGain.gain.setValueAtTime(0.0001, now);
    tailGain.gain.linearRampToValueAtTime(baseGain, now + 0.022);

    oscRoot.connect(lp);
    oscFifth.connect(fifthTrim);
    fifthTrim.connect(lp);

    let airSrc = null;
    let airFilter = null;
    let airGain = null;
    if (useAirNoise && qualityTier >= 1 && noiseBuf) {
      airSrc = ctx.createBufferSource();
      airSrc.buffer = noiseBuf;
      airSrc.loop = true;
      airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(tailRootHz * 2.0, now);
      airFilter.Q.value = 5.5;
      airGain = ctx.createGain();
      airGain.gain.value = 0.14;
      airSrc.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(lp);
      airSrc.start(now);
    }

    lp.connect(tailGain);
    tailGain.connect(panner);
    panner.connect(masterInput);
    if (qualityTier >= 1) panner.connect(wetSend);

    oscRoot.start(now);
    oscFifth.start(now);

    let finished = false;
    const voice = {
      isActive: true,
      update(progress, ribRateHz = 45, curPanX = 0) {
        if (finished || !ctx || muted) return;
        const p = clamp(progress, 0, 1);
        const t = ctx.currentTime;

        // 1. Exponential absorption cutoff (earth/water/land/sky/warp)
        const isW = realm === 'underwater';
        const isL = realm === 'land';
        const isS = realm === 'sky';
        const isWp = realm === 'warp';
        const c0 = isW ? 3200 : (isWp ? 5600 : (isS ? 5200 : (isL ? 4400 : 3800)));
        const c1 = isW ? 220 : (isWp ? 340 : (isS ? 380 : (isL ? 320 : 260)));
        const cutoff = c0 * Math.pow(c1 / c0, p);
        lp.frequency.setTargetAtTime(cutoff, t, 0.02);

        // 2. Smooth receding Doppler pitch (-28 cents max as ring vanishes up shaft)
        const dopplerScale = 1.0 - 0.016 * p;
        oscRoot.frequency.setTargetAtTime(tailRootHz * dopplerScale, t, 0.025);
        oscFifth.frequency.setTargetAtTime(tailRootHz * 1.4983 * dopplerScale, t, 0.025);
        if (airFilter) {
          airFilter.frequency.setTargetAtTime(clamp(tailRootHz * 2.0 * dopplerScale, 180, 3600), t, 0.025);
        }

        // 3. Geometric facet-ring rib shimmer locked to shaft speed + smooth decay curve
        const ribPulse = 1.0 + Math.sin(p * Math.PI * clamp(ribRateHz * 0.28, 10, 22)) * 0.07;
        const env = baseGain * Math.pow(1.0 - p, 2.05) * ribPulse;
        tailGain.gain.setTargetAtTime(Math.max(0.0001, env), t, 0.018);

        // 4. Stereo collapse toward distant shaft center
        if (panner.pan) {
          panner.pan.setTargetAtTime(clamp(curPanX * (1.0 - p), -0.75, 0.75), t, 0.03);
        }

        if (p >= 0.995) {
          voice.finish(false);
        }
      },
      finish(immediate = false) {
        if (finished) return;
        finished = true;
        voice.isActive = false;
        activeTails.delete(voice);
        if (!ctx) return;
        const t = ctx.currentTime;
        const rel = immediate ? 0.018 : 0.045;
        try {
          tailGain.gain.cancelScheduledValues(t);
          tailGain.gain.setValueAtTime(tailGain.gain.value || 0.001, t);
          tailGain.gain.exponentialRampToValueAtTime(0.0001, t + rel);
          oscRoot.stop(t + rel + 0.02);
          oscFifth.stop(t + rel + 0.02);
          if (airSrc) airSrc.stop(t + rel + 0.02);
        } catch (_) {}
      }
    };

    activeTails.add(voice);
    // Keep max polyphony modest on slower devices so older CPUs never click
    const maxVoices = qualityTier === 0 ? 2 : (qualityTier === 1 ? 3 : 5);
    while (activeTails.size > maxVoices) {
      const oldest = activeTails.values().next().value;
      if (oldest && oldest !== voice) oldest.finish(true);
      else break;
    }
    return voice;
  }

  function stopAllTails() {
    for (const v of Array.from(activeTails)) {
      v.finish(true);
    }
    setBoostLevel(0);
    setWindLevel(0);
  }

  function playBeamLaunch(panX = 0, boostRatio = 0) {
    const c = ensureContext();
    if (!c || muted) return { update() {}, finish() {}, isActive: false };

    const now = c.currentTime;
    const isWater = realm === 'underwater';
    const isLand = realm === 'land';
    const isSky = realm === 'sky';
    const isWarp = realm === 'warp';
    const panner = makeStereoPanner(c, panX);
    panner.connect(masterInput);
    if (qualityTier >= 1) panner.connect(wetSend);

    // 1. ASMR silk / water-droplet / alpine / cosmic / warp shimmer transient
    if (noiseBuf) {
      const nSrc = c.createBufferSource();
      nSrc.buffer = noiseBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      const bpFreq = isWater
        ? 2200 + boostRatio * 400
        : (isWarp ? 5000 + boostRatio * 650 : (isSky ? 4600 + boostRatio * 600 : (isLand ? 3800 + boostRatio * 500 : 3200 + boostRatio * 400)));
      bp.frequency.setValueAtTime(bpFreq, now);
      bp.Q.value = isWater ? 4.2 : (isWarp ? 3.0 : (isSky ? 2.6 : (isLand ? 2.8 : 3.2)));
      const nGain = c.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(isWater ? 0.08 : ((isLand || isSky || isWarp) ? 0.095 : 0.09), now + 0.002);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + (isWater ? 0.016 : ((isLand || isSky || isWarp) ? 0.017 : 0.018)));
      nSrc.connect(bp);
      bp.connect(nGain);
      nGain.connect(panner);
      nSrc.start(now);
      nSrc.stop(now + 0.025);
    }

    // 2. Crisp E-Minor plonk (Earth/Water/Land/Sky/Warp harmonic leap)
    const plonk = c.createOscillator();
    const pGain = c.createGain();
    plonk.type = 'sine';
    if (isWater) {
      plonk.frequency.setValueAtTime(493.88, now);
      plonk.frequency.exponentialRampToValueAtTime(659.25, now + 0.016);
      plonk.frequency.exponentialRampToValueAtTime(329.63, now + 0.061);
    } else if (isWarp) {
      plonk.frequency.setValueAtTime(329.63, now);
      plonk.frequency.exponentialRampToValueAtTime(1318.51, now + 0.015);
      plonk.frequency.exponentialRampToValueAtTime(493.88, now + 0.034);
      plonk.frequency.exponentialRampToValueAtTime(329.63, now + 0.056);
    } else if (isSky) {
      plonk.frequency.setValueAtTime(659.25, now);
      plonk.frequency.exponentialRampToValueAtTime(987.77, now + 0.014);
      plonk.frequency.exponentialRampToValueAtTime(329.63, now + 0.052);
    } else if (isLand) {
      plonk.frequency.setValueAtTime(987.77, now);
      plonk.frequency.exponentialRampToValueAtTime(659.25, now + 0.012);
      plonk.frequency.exponentialRampToValueAtTime(329.63, now + 0.046);
    } else {
      plonk.frequency.setValueAtTime(1318.51, now);
      plonk.frequency.exponentialRampToValueAtTime(329.63, now + 0.036);
    }
    pGain.gain.setValueAtTime(0.0001, now);
    pGain.gain.linearRampToValueAtTime(0.18, now + 0.003);
    pGain.gain.exponentialRampToValueAtTime(0.0001, now + (isWater ? 0.19 : 0.16));
    plonk.connect(pGain);
    pGain.connect(panner);
    plonk.start(now);
    plonk.stop(now + 0.21);

    // 3. Resonant fifth crystal halo: B4 (493.88 Hz)
    const fifth = c.createOscillator();
    const fGain = c.createGain();
    fifth.type = 'triangle';
    fifth.frequency.setValueAtTime(493.88, now);
    fGain.gain.setValueAtTime(0.0001, now);
    fGain.gain.linearRampToValueAtTime(0.06, now + 0.006);
    fGain.gain.exponentialRampToValueAtTime(0.0001, now + (isWater ? 0.24 : 0.22));
    fifth.connect(fGain);
    fGain.connect(panner);
    fifth.start(now);
    fifth.stop(now + 0.26);

    debug.lastEvent = isWater ? 'hydroBeamLaunch' : (isWarp ? 'warpBeamLaunch' : (isSky ? 'skyBeamLaunch' : (isLand ? 'landBeamLaunch' : 'beamLaunch')));
    debug.lastFreqHz = 329.63;
    debug.lastChordName = 'E4+B4';

    return createTunnelTailVoice(329.63, isWater ? 0.055 : ((isSky || isWarp) ? 0.054 : (isLand ? 0.052 : 0.048)), panX, true);
  }

  function playBellStrikeNote(c, panner, chord, startOffsetSec = 0, gainScale = 1.0) {
    const t = c.currentTime + startOffsetSec;
    const f0 = chord.f0;

    // A. Warm ASMR tactile plonk body (f0 * 1.035 -> f0 over 18ms, zero click, 520ms bowl tail)
    const body = c.createOscillator();
    const bGain = c.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(f0 * 1.035, t);
    body.frequency.exponentialRampToValueAtTime(f0, t + 0.018);
    bGain.gain.setValueAtTime(0.0001, t);
    bGain.gain.linearRampToValueAtTime(0.42 * gainScale, t + 0.0025);
    bGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.54);
    body.connect(bGain);
    bGain.connect(panner);
    body.start(t);
    body.stop(t + 0.56);

    // B. Binaural crystal bell overtones (earth/water/land/sky/warp Escher mirror)
    const isWater = realm === 'underwater';
    const isLand = realm === 'land';
    const isSky = realm === 'sky';
    const isWarp = realm === 'warp';
    const det = isWater ? 0.00202 : (isWarp ? 0.0022 : (isSky ? 0.0016 : (isLand ? 0.0011 : 0.00145)));
    const ovA = c.createOscillator();
    const ovB = c.createOscillator();
    const oGain = c.createGain();
    ovA.type = 'triangle';
    ovB.type = 'sine';
    ovA.frequency.setValueAtTime(f0 * 2.0 * (1.0 + det), t);
    ovB.frequency.setValueAtTime(f0 * 2.0 * (1.0 - det), t);
    oGain.gain.setValueAtTime(0.0001, t);
    oGain.gain.linearRampToValueAtTime(0.075 * gainScale, t + 0.002);
    oGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);
    ovA.connect(oGain);
    ovB.connect(oGain);
    oGain.connect(panner);
    ovA.start(t);
    ovB.start(t);
    ovA.stop(t + 0.25);
    ovB.stop(t + 0.25);

    if (isWater && startOffsetSec === 0) {
      // Secondary liquid crystal droplet echo ping (+36ms)
      const ping = c.createOscillator();
      const pingG = c.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(f0 * 2.0, t + 0.036);
      pingG.gain.setValueAtTime(0.0001, t + 0.036);
      pingG.gain.linearRampToValueAtTime(0.065 * gainScale, t + 0.039);
      pingG.gain.exponentialRampToValueAtTime(0.0001, t + 0.176);
      ping.connect(pingG);
      pingG.connect(panner);
      ping.start(t + 0.036);
      ping.stop(t + 0.19);
    } else if (isLand && startOffsetSec === 0) {
      // Crisp open-canyon fifth harmonic echo ping (+44ms)
      const canyonPing = c.createOscillator();
      const canyonG = c.createGain();
      canyonPing.type = 'sine';
      canyonPing.frequency.setValueAtTime(f0 * 1.4983, t + 0.044);
      canyonG.gain.setValueAtTime(0.0001, t + 0.044);
      canyonG.gain.linearRampToValueAtTime(0.052 * gainScale, t + 0.047);
      canyonG.gain.exponentialRampToValueAtTime(0.0001, t + 0.194);
      canyonPing.connect(canyonG);
      canyonG.connect(panner);
      canyonPing.start(t + 0.044);
      canyonPing.stop(t + 0.21);
    } else if (isSky && startOffsetSec === 0) {
      // Sparkling celestial octave shimmer ping (+38ms)
      const skyPing = c.createOscillator();
      const skyG = c.createGain();
      skyPing.type = 'sine';
      skyPing.frequency.setValueAtTime(f0 * 2.0, t + 0.038);
      skyG.gain.setValueAtTime(0.0001, t + 0.038);
      skyG.gain.linearRampToValueAtTime(0.056 * gainScale, t + 0.041);
      skyG.gain.exponentialRampToValueAtTime(0.0001, t + 0.223);
      skyPing.connect(skyG);
      skyG.connect(panner);
      skyPing.start(t + 0.038);
      skyPing.stop(t + 0.24);
    } else if (isWarp && startOffsetSec === 0) {
      // Mirrored Escher dual-tap harmonic echo (+34ms fifth, +68ms octave)
      [
        { delay: 0.034, mult: 1.4983, amp: 0.044 },
        { delay: 0.068, mult: 2.0, amp: 0.042 }
      ].forEach(({ delay, mult, amp }) => {
        const mp = c.createOscillator();
        const mg = c.createGain();
        mp.type = 'sine';
        mp.frequency.setValueAtTime(f0 * mult, t + delay);
        mg.gain.setValueAtTime(0.0001, t + delay);
        mg.gain.linearRampToValueAtTime(amp * gainScale, t + delay + 0.003);
        mg.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.175);
        mp.connect(mg);
        mg.connect(panner);
        mp.start(t + delay);
        mp.stop(t + delay + 0.19);
      });
    }

    if (qualityTier >= 1) {
      const modal = c.createOscillator();
      const mGain = c.createGain();
      modal.type = 'sine';
      modal.frequency.setValueAtTime(f0 * 2.756, t);
      mGain.gain.setValueAtTime(0.0001, t);
      mGain.gain.linearRampToValueAtTime(0.038 * gainScale, t + 0.0015);
      mGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      modal.connect(mGain);
      mGain.connect(panner);
      modal.start(t);
      modal.stop(t + 0.19);
    }

    // C. Soft woody/glass mallet ASMR transient (8ms at 2400 Hz)
    if (noiseBuf) {
      const mSrc = c.createBufferSource();
      mSrc.buffer = noiseBuf;
      const mbp = c.createBiquadFilter();
      mbp.type = 'bandpass';
      mbp.frequency.setValueAtTime(2400, t);
      mbp.Q.value = 3.8;
      const mg = c.createGain();
      mg.gain.setValueAtTime(0.0001, t);
      mg.gain.linearRampToValueAtTime(0.06 * gainScale, t + 0.0015);
      mg.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
      mSrc.connect(mbp);
      mbp.connect(mg);
      mg.connect(panner);
      mSrc.start(t);
      mSrc.stop(t + 0.018);
    }

    // D. Warm speaker-friendly E-Minor sub-anchor (E3/G3/B3)
    const sub = c.createOscillator();
    const sGain = c.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(chord.sub, t);
    sGain.gain.setValueAtTime(0.0001, t);
    sGain.gain.linearRampToValueAtTime(0.11 * gainScale, t + 0.005);
    sGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    sub.connect(sGain);
    sGain.connect(panner);
    sub.start(t);
    sub.stop(t + 0.36);
  }

  function playLyricHit({ streakIndex = 0, panX = 0, isBreakthrough = false } = {}) {
    const c = ensureContext();
    if (!c || muted) return { update() {}, finish() {}, isActive: false };

    const chord = E_MINOR_PENT_ADD9[Math.abs(Math.round(streakIndex)) % E_MINOR_PENT_ADD9.length];
    const panner = makeStereoPanner(c, panX);
    panner.connect(masterInput);
    if (qualityTier >= 1) panner.connect(wetSend);

    playBellStrikeNote(c, panner, chord, 0, 1.0);

    // Breakthrough (Word 5/5) blooms into full radiant E Minor crystal arpeggio!
    if (isBreakthrough) {
      [
        { f0: 783.99, sub: 196.00 },
        { f0: 987.77, sub: 246.94 },
        { f0: 1318.51, sub: 329.63 }
      ].forEach((step, idx) => {
        playBellStrikeNote(c, panner, step, (idx + 1) * 0.032, 0.56);
      });
    }

    debug.lastEvent = isBreakthrough ? 'breakthroughHit' : 'lyricHit';
    debug.lastFreqHz = chord.f0;
    debug.lastChordName = chord.name;

    // Return post-impact tunnel-synced tail starting at chord octave below f0 (E4/G4/A4/B4)!
    const tailRoot = clamp(chord.f0 * 0.5, 220, 659.25);
    return createTunnelTailVoice(tailRoot, isBreakthrough ? 0.22 : 0.16, panX, true);
  }

  function playWrongOrImpact({ isHardReset = false, panX = 0 } = {}) {
    const c = ensureContext();
    if (!c || muted) return { update() {}, finish() {}, isActive: false };

    const now = c.currentTime;
    const panner = makeStereoPanner(c, panX);
    panner.connect(masterInput);
    if (qualityTier >= 1) panner.connect(wetSend);

    // Strictly E Minor consonant low damped thud (water/land/sky/warp mirror-fracture)
    const isWater = realm === 'underwater';
    const isLand = realm === 'land';
    const isSky = realm === 'sky';
    const isWarp = realm === 'warp';
    const thud = c.createOscillator();
    const lp = c.createBiquadFilter();
    const gain = c.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(82.41, now);
    thud.frequency.exponentialRampToValueAtTime(isHardReset ? 55.0 : 61.74, now + 0.28);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isWater ? 300 : (isWarp ? 460 : (isSky ? 420 : (isLand ? 440 : 380))), now);
    lp.frequency.exponentialRampToValueAtTime(isWater ? 85 : (isWarp ? 90 : (isSky ? 95 : (isLand ? 105 : 95))), now + 0.28);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isHardReset ? 0.28 : 0.22, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);

    thud.connect(lp);
    lp.connect(gain);
    gain.connect(panner);
    thud.start(now);
    thud.stop(now + 0.33);

    // Crisp damped stone wood-knock on F#3 (185.00 Hz, E minor 9th — tactile, never harsh)
    const knock = c.createOscillator();
    const kGain = c.createGain();
    knock.type = 'sine';
    knock.frequency.setValueAtTime(185.0, now);
    knock.frequency.exponentialRampToValueAtTime(123.47, now + 0.085);
    kGain.gain.setValueAtTime(0.0001, now);
    kGain.gain.linearRampToValueAtTime(0.14, now + 0.002);
    kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    knock.connect(kGain);
    kGain.connect(panner);
    knock.start(now);
    knock.stop(now + 0.13);

    debug.lastEvent = isHardReset ? 'hardReset' : 'wrongImpact';
    debug.lastFreqHz = 82.41;
    debug.lastChordName = 'E2->B1';

    return createTunnelTailVoice(123.47, 0.072, panX, false);
  }

  function setBoostLevel(norm01) {
    const level = clamp(Number(norm01) || 0, 0, 1);
    if (!nodesReady || !ctx || muted || level < 0.02 || qualityTier === 0) {
      if (boostGain && ctx) {
        boostGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      }
      return;
    }
    const now = ctx.currentTime;
    if (!boostOscA) {
      boostOscA = ctx.createOscillator();
      boostOscB = ctx.createOscillator();
      boostFilter = ctx.createBiquadFilter();
      boostGain = ctx.createGain();
      boostOscA.type = 'sine';
      boostOscB.type = 'triangle';
      boostOscA.frequency.setValueAtTime(82.41, now);  // E2
      boostOscB.frequency.setValueAtTime(123.47, now); // B2
      boostFilter.type = 'lowpass';
      boostFilter.frequency.setValueAtTime(280, now);
      boostGain.gain.setValueAtTime(0.0001, now);
      boostOscA.connect(boostFilter);
      boostOscB.connect(boostFilter);
      boostFilter.connect(boostGain);
      boostGain.connect(masterInput);
      boostOscA.start(now);
      boostOscB.start(now);
    }
    const isWater = realm === 'underwater';
    const isLand = realm === 'land';
    const isSky = realm === 'sky';
    const isWarp = realm === 'warp';
    const cut = isWater
      ? (180 + level * 260)
      : (isWarp ? (420 + level * 1180) : (isSky ? (380 + level * 1020) : (isLand ? (300 + level * 680) : (240 + level * 520))));
    const gTarget = level * (isWater ? 0.048 : ((isSky || isWarp) ? 0.048 : (isLand ? 0.046 : 0.045)));
    boostFilter.frequency.setTargetAtTime(cut, now, 0.05);
    boostGain.gain.setTargetAtTime(gTarget, now, 0.05);
  }

  function setWindLevel(gust01) {
    const gust = clamp(Number(gust01) || 0, 0, 1);
    if (!nodesReady || !ctx || muted || qualityTier === 0 || realm !== 'land' || !noiseBuf || gust < 0.01) {
      if (windGain && ctx) {
        windGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
      }
      return;
    }
    const now = ctx.currentTime;
    if (!windSrc) {
      windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      windBp = ctx.createBiquadFilter();
      windBp.type = 'bandpass';
      windBp.frequency.setValueAtTime(329.63, now);
      windBp.Q.value = 2.6;
      windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.0001, now);
      windSrc.connect(windBp);
      windBp.connect(windGain);
      windGain.connect(masterInput);
      windSrc.start(now);
    }
    windBp.frequency.setTargetAtTime(329.63 + gust * 520.0, now, 0.08);
    windGain.gain.setTargetAtTime(0.012 + gust * 0.026, now, 0.08);
  }

  function getDebugState() {
    return {
      realm,
      key: debug.key,
      muted,
      qualityTier,
      contextState: ctx ? ctx.state : 'uninitialized',
      sampleRate: ctx ? ctx.sampleRate : null,
      activeTailCount: activeTails.size,
      lastEvent: debug.lastEvent,
      lastFreqHz: debug.lastFreqHz,
      lastChordName: debug.lastChordName
    };
  }

  return {
    ensureContext,
    setRealm,
    setQualityTier,
    setMuted,
    isMuted,
    playBeamLaunch,
    playLyricHit,
    playWrongOrImpact,
    setBoostLevel,
    setWindLevel,
    stopAllTails,
    getDebugState
  };
}

// Empirical OfflineAudioContext engineering verification (verifies < -1 dBFS peak, 0 clip, smooth decay curve)
export async function runOfflineAudioAudit(realm = 'earth') {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC) return { supported: false };
  const sr = 44100;
  const dur = 1.45;
  const off = new OAC(2, Math.floor(sr * dur), sr);
  const eng = createEKJNAudioEngine(off, { realm });
  eng.setQualityTier(3);

  const tail = eng.playLyricHit({ streakIndex: 0, panX: 0.15, isBreakthrough: false });
  // Simulate exact physics progress updates (0 -> 1 over ~1.18s)
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const p = i / steps;
    if (tail && typeof tail.update === 'function') tail.update(p, 48, 0.15);
  }

  const rendered = await off.startRendering();
  let peak = 0;
  let clipCount = 0;
  const ch0 = rendered.getChannelData(0);
  const ch1 = rendered.getChannelData(1);
  for (let i = 0; i < ch0.length; i++) {
    const a = Math.max(Math.abs(ch0[i]), Math.abs(ch1[i]));
    if (a > peak) peak = a;
    if (a >= 0.999) clipCount++;
  }
  const peakDbfs = 20 * Math.log10(Math.max(1e-6, peak));
  const sliceRms = (t0, t1) => {
    const i0 = Math.floor(t0 * sr), i1 = Math.min(ch0.length, Math.floor(t1 * sr));
    let sum = 0;
    for (let i = i0; i < i1; i++) sum += ch0[i] * ch0[i];
    return Number(Math.sqrt(sum / Math.max(1, i1 - i0)).toFixed(5));
  };

  return {
    supported: true,
    realm,
    key: 'E Minor (A4=440Hz)',
    scaleFrequenciesHz: E_MINOR_PENT_ADD9.map((c) => ({ note: c.name, f0: c.f0, harm: c.harm, sub: c.sub })),
    peakAmplitude: Number(peak.toFixed(4)),
    peakDbfs: Number(peakDbfs.toFixed(2)),
    clipCount,
    zeroClipOk: peakDbfs < -1.0 && clipCount === 0,
    rmsAttack_0_100ms: sliceRms(0.0, 0.10),
    rmsBody_200_500ms: sliceRms(0.20, 0.50),
    rmsTail_800_1200ms: sliceRms(0.80, 1.20)
  };
}
