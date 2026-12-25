import * as THREE from './vendor/three.module.min.js';
import { createEKJNAudioEngine, runOfflineAudioAudit } from './audio_engine.js';
import { measureObsidianGlassSticker, drawObsidianGlassSticker, drawMirageGlassGhost } from './sticker_renderer.js';

/* =========================================================================
 * ER KOM JABO NA: FIVE REALMS OF SOUND — UNIFIED 5-REALM 3D ENGINE (v1.0.0)
 * Single persistent WebGLRenderer across L1..L5 (zero mobile Jetsam reloads)
 *   L1 Under Earth (5 words, 10 m/s)       — 90-deg vertical shaft + falling stones
 *   L2 Underwater (15 words, 14 m/s)       — open water + backlit boat + god-rays + fish
 *   L3 Land A-Ridge (25 words, 19 m/s)     — A-shape mountain ridge + wild gale wind
 *   L4 Silky Cosmos (50 words, 25 m/s)     — zero-line Fresnel corkscrew helix (+/-18 deg)
 *   L5 Velvet Eclipse (125 words, 32 m/s)  — Synth Fractal default + reactive green/red halo + Escher flips + Mirage Doubles
 * ========================================================================= */

export const EKJN_REALMS = [
  {
    level: 1,
    key: 'earth',
    name: 'Under Earth',
    title: 'Layer 1: Under Earth',
    crest: 'Layer 1: Under Earth',
    whisper: 'Zap the true lyrics before they strike. Untouched decoys pass harmlessly.',
    quoteBn: 'আজ কাজ নেই তাই ভাঁজছি বসে আমি হাওয়ার মুগুর',
    words: 5,
    cruiseSpeed: 10,
    baseWordPts: 120,
    audioRealm: 'earth',
    paletteDefault: 'auto',
    obstacleSpacing: 22,
    summary: 'Vertical subterranean neon shaft (10 m/s, 5 words) breaking upward into water.'
  },
  {
    level: 2,
    key: 'underwater',
    name: 'Underwater',
    title: 'Layer 2: Underwater',
    crest: 'Layer 2: Underwater',
    whisper: 'Ascend through open luminous water toward the backlit surface boat.',
    quoteBn: 'ভলগায় ভাসিয়া যাব আবার ভেসে আমি মগের দেশে',
    words: 15,
    cruiseSpeed: 14,
    baseWordPts: 180,
    audioRealm: 'underwater',
    paletteDefault: 'auto',
    obstacleSpacing: 22,
    summary: 'Open underwater ascent (14 m/s, 15 words) with god-rays, schooling fish, and riverboat.'
  },
  {
    level: 3,
    key: 'land',
    name: 'Land to Mountain Edge',
    title: 'Layer 3: Land to Mountain Edge',
    crest: 'Layer 3: Mountain Ridge',
    whisper: 'Charge up the A-shape ridge through wild mountain gale winds to the summit.',
    quoteBn: 'আজ বস যাক যাক চুলোয় আজ দেখ লুকোয় কেমনে রাজার আদেশ',
    words: 25,
    cruiseSpeed: 19,
    baseWordPts: 240,
    audioRealm: 'land',
    paletteDefault: 'auto',
    obstacleSpacing: 22,
    summary: 'High-speed A-ridge climb (19 m/s, 25 words) through hallucinatory skies and gale winds.'
  },
  {
    level: 4,
    key: 'sky',
    name: 'Spiralling Sky & Hyperspace',
    title: 'Layer 4: Spiralling Sky & Hyperspace',
    crest: 'Layer 4: Hyperspace Helix',
    whisper: 'Auto-spiralling 3D corkscrew helix. Hold Shift or 25x BOOST for hyper-stretch.',
    quoteBn: 'ইচ্ছেই যাত্রা শেখায়, স্বপ্নই গমন শেখায়',
    words: 50,
    cruiseSpeed: 25,
    baseWordPts: 320,
    audioRealm: 'sky',
    paletteDefault: 'auto',
    obstacleSpacing: 24,
    summary: 'Zero-line Fresnel corkscrew helix (25 m/s, 50 words) toward the Dual-Halo Portal.'
  },
  {
    level: 5,
    key: 'warp',
    name: 'Erratic Warp & Illusions',
    title: 'Layer 5: Erratic Warp & Illusions',
    crest: 'Layer 5: Velvet Eclipse Mirage',
    whisper: 'Escher horizon flips and decoy Mirage Doubles. True hits bloom emerald; wrong hits shrink crimson.',
    quoteBn: 'দম নেব না, এর কম যাব না',
    words: 125,
    cruiseSpeed: 32,
    baseWordPts: 420,
    audioRealm: 'warp',
    paletteDefault: 'fractal',
    obstacleSpacing: 26,
    summary: 'Velvet Eclipse Mirage (32 m/s, 125 words) with Escher inversions, Mirage Doubles, and reactive halo.'
  }
];

export const EKJN_TRUE_LYRICS = [
  { id: 't01', bn: 'হাওয়ার মুগুর', rom: 'Hawar Mugur', isTrue: true },
  { id: 't02', bn: 'ভাঁজছি বসে', rom: 'Bhaajchhi Boshe', isTrue: true },
  { id: 't03', bn: 'পথের কুকুর', rom: 'Pother Kukur', isTrue: true },
  { id: 't04', bn: 'বিশ্ব খামার', rom: 'Bishwo Khamar', isTrue: true },
  { id: 't05', bn: 'সিন্ নেই', rom: 'Scene Nei', isTrue: true },
  { id: 't06', bn: 'বেজায় ফকির', rom: 'Bejay Fokir', isTrue: true },
  { id: 't07', bn: 'হাওয়ার মলম', rom: 'Hawar Molom', isTrue: true },
  { id: 't08', bn: 'চুলের গোড়ায়', rom: 'Chuler Goray', isTrue: true },
  { id: 't09', bn: 'আজ বস', rom: 'Aaj Boss', isTrue: true },
  { id: 't10', bn: 'যাক যাক চুলোয়', rom: 'Jaak Jaak Chuloy', isTrue: true },
  { id: 't11', bn: 'কেমনে রাজার আদেশ', rom: 'Kemne Rajar Adesh', isTrue: true },
  { id: 't12', bn: 'মধ্যপ্রদেশ', rom: 'Modhyoprodesh', isTrue: true },
  { id: 't13', bn: 'ভলগায় ভাসিয়া', rom: 'Volgay Bhashiya', isTrue: true },
  { id: 't14', bn: 'যাব আবার ভেসে', rom: 'Jabo Abar Bheshe', isTrue: true },
  { id: 't15', bn: 'মগের দেশে', rom: 'Moger Deshe', isTrue: true },
  { id: 't16', bn: 'দম নেব না', rom: 'Dom Nebo Na', isTrue: true },
  { id: 't17', bn: 'এর কম যাব না', rom: 'Er Kom Jabo Na', isTrue: true },
  { id: 't18', bn: 'বেশি বরং', rom: 'Beshi Borong', isTrue: true },
  { id: 't19', bn: 'প্রেসক্রিপশন', rom: 'Prescription', isTrue: true },
  { id: 't20', bn: 'শোওয়ার পাছে', rom: 'Showar Paachhe', isTrue: true },
  { id: 't21', bn: 'ঢেঁকুর', rom: 'Dhekur', isTrue: true },
  { id: 't22', bn: 'স্বপ্নেই রোগটা সারে', rom: 'Shwopnei Rog-ta Share', isTrue: true },
  { id: 't23', bn: 'ইচ্ছে বাতিক', rom: 'Icche Batik', isTrue: true },
  { id: 't24', bn: 'স্বল্পভাষী', rom: 'Sholpobhashi', isTrue: true },
  { id: 't25', bn: 'খোদার খাসি', rom: 'Khodar Khashi', isTrue: true },
  { id: 't26', bn: 'বানভাসি ঢেউ', rom: 'Banbhashi Dheu', isTrue: true },
  { id: 't27', bn: 'ইচ্ছেই যাত্রা শেখায়', rom: 'Icchei Jatra Shekhay', isTrue: true },
  { id: 't28', bn: 'স্বপ্নই গমন শেখায়', rom: 'Shopnoi Gomon Shekhay', isTrue: true }
];

export const EKJN_DECOY_LYRICS = [
  { id: 'd01', bn: 'পাথরের চাকা', rom: 'Pathorer Chaka', isTrue: false },
  { id: 'd02', bn: 'অন্ধকার খনি', rom: 'Ondhokar Khoni', isTrue: false },
  { id: 'd03', bn: 'ভাঙা কোদাল', rom: 'Bhanga Kodal', isTrue: false },
  { id: 'd04', bn: 'শীতল মাটি', rom: 'Shitol Mati', isTrue: false },
  { id: 'd05', bn: 'লোহার নোঙর', rom: 'Lohar Nongor', isTrue: false },
  { id: 'd06', bn: 'পুরোনো জাল', rom: 'Purono Jaal', isTrue: false },
  { id: 'd07', bn: 'নকল ঘাট', rom: 'Nokol Ghaat', isTrue: false },
  { id: 'd08', bn: 'নিঃশব্দ ট্রাম', rom: 'Nishshobdo Tram', isTrue: false },
  { id: 'd09', bn: 'খালি বারান্দা', rom: 'Khali Baranda', isTrue: false },
  { id: 'd10', bn: 'অফিসের ঘড়ি', rom: 'Officer Ghori', isTrue: false },
  { id: 'd11', bn: 'পাকা সড়ক', rom: 'Paka Shorok', isTrue: false },
  { id: 'd12', bn: 'মেঘের চিঠি', rom: 'Megher Chithi', isTrue: false },
  { id: 'd13', bn: 'ছায়া নক্ষত্র', rom: 'Chhaya Nokkhotro', isTrue: false },
  { id: 'd14', bn: 'কাঁচের ডানা', rom: 'Kacher Dana', isTrue: false },
  { id: 'd15', bn: 'ভুল কক্ষপথ', rom: 'Bhul Kokkhopoth', isTrue: false },
  { id: 'd16', bn: 'ভাঙা আয়না', rom: 'Bhanga Ayna', isTrue: false },
  { id: 'd17', bn: 'নকল ঠিকানা', rom: 'Nokol Thikana', isTrue: false },
  { id: 'd18', bn: 'অচেনা মুখোশ', rom: 'Ochena Mukhosh', isTrue: false }
];

const NEON_THEMES = {
  fractal: {
    name: 'Synth Fractal',
    bg: new THREE.Color(0x020107),
    fog: new THREE.Color(0x020107),
    neonA: new THREE.Color(0xff0099),
    neonB: new THREE.Color(0x00f0ff),
    neonC: new THREE.Color(0x7b00ff),
    particles: [0xff0099, 0x00f0ff, 0x7b00ff].map((h) => new THREE.Color(h))
  },
  prism: {
    name: 'Acid Prism',
    bg: new THREE.Color(0x010105),
    fog: new THREE.Color(0x010105),
    neonA: new THREE.Color(0xd4ff00),
    neonB: new THREE.Color(0xff007f),
    neonC: new THREE.Color(0x00ffd5),
    particles: [0xd4ff00, 0xff007f, 0x00ffd5].map((h) => new THREE.Color(h))
  },
  laser: {
    name: 'Calcutta Laser',
    bg: new THREE.Color(0x010105),
    fog: new THREE.Color(0x010105),
    neonA: new THREE.Color(0xff1a4b),
    neonB: new THREE.Color(0xeefd7c),
    neonC: new THREE.Color(0x00e5ff),
    particles: [0xff1a4b, 0xeefd7c, 0x00e5ff].map((h) => new THREE.Color(h))
  }
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function createFresnelObsidianMat(rimAHex, rimBHex, rimStrength = 0.90, power = 2.5) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: { value: new THREE.Color(0x05030c) },
      uRimA: { value: new THREE.Color(rimAHex) },
      uRimB: { value: new THREE.Color(rimBHex) },
      uRimStrength: { value: rimStrength },
      uPower: { value: power }
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uRimA;
      uniform vec3 uRimB;
      uniform float uRimStrength;
      uniform float uPower;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewDir);
        float ndv = clamp(abs(dot(n, v)), 0.0, 1.0);
        float fres = pow(1.0 - ndv, uPower);
        float spec = pow(clamp(dot(n, normalize(vec3(0.26, 0.66, 0.70))), 0.0, 1.0), 14.0);
        vec3 rim = mix(uRimA, uRimB, clamp(n.y * 0.5 + 0.5, 0.0, 1.0));
        vec3 col = uBaseColor + rim * (fres * uRimStrength + spec * 0.14);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  });
}

function createGlassHaloMat(rimHex, opacity = 0.52) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uRim: { value: new THREE.Color(rimHex) },
      uOpacity: { value: opacity }
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRim;
      uniform float uOpacity;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
        float glow = 0.24 + pow(1.0 - ndv, 1.75) * 0.90;
        gl_FragColor = vec4(uRim * glow, glow * uOpacity);
      }
    `
  });
}

export function createEKJNGameEngine(opts) {
  const cfg = opts || {};
  const mountEl = cfg.mountEl;
  const fxCanvas = cfg.fxCanvas;
  const fxCtx = fxCanvas.getContext('2d');
  const perfGov = cfg.perfGov;
  const callbacks = {
    onTelemetry: cfg.onTelemetry || (() => {}),
    onStatus: cfg.onStatus || (() => {}),
    onWordHit: cfg.onWordHit || (() => {}),
    onWrongHit: cfg.onWrongHit || (() => {}),
    onLevelComplete: cfg.onLevelComplete || (() => {}),
    onThreeStrikeReset: cfg.onThreeStrikeReset || (() => {}),
    onCalibProgress: cfg.onCalibProgress || (() => {}),
    onCalibDone: cfg.onCalibDone || (() => {})
  };

  const initialProf = perfGov ? perfGov.getProfile() : {
    tier: 3, tierName: 'ULTRA', maxDpr: 2, maxPixels: 1850000,
    isTouchMobile: false, isIOS: false, isLite: false, isUltraLite: false, canvasFps: 60,
    computeDpr: () => Math.min(window.devicePixelRatio || 1, 2)
  };

  const state = {
    level: 1,
    highestLevelCleared: 0,
    playing: false,
    paused: false,
    levelCompleteFrozen: false,
    calibDone: false,
    scriptMode: 'bilingual',
    sfxEnabled: true,
    isHighContrast: false,
    reducedMotion: Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),

    wordsCollected: 0,
    targetWords: 5,
    collectedWordIds: [],
    wrongStreak: 0,
    accurateStreak: 0,
    score: 0,
    rawWordScore: 0,
    bestRunScore: 0,
    totalElapsedMs: 0,
    levelElapsedMs: 0,

    cruiseSpeed: 10,
    forwardVel: 10,
    surgeMult: 1.0,
    boosting: false,
    strafeInertia: 0.96,
    strafeX: 0,
    strafeY: 0,
    vx: 0,
    vy: 0,
    joyX: 0,
    joyY: 0,
    keys: { up: false, down: false, left: false, right: false },

    travelZ: 0,
    gateDist: 140,
    gateHitPulse: 0,
    autoBankRad: 0,
    escherRollRad: 0,
    targetEscherRollRad: 0,
    nextFlipTime: 8.5,
    warpPulse: 0,
    haloGoodPulse: 0,
    haloBadPulse: 0,
    haloRadiusBias: 0,
    bankAngle: 0,
    pitchOffset: 0,
    hitstopTimer: 0,
    stuckTimer: 0,
    recoilKick: 0,
    wallScrape: 0,
    time: 0,
    arcProgress: 0,
    lastParticleArc: -1,
    glErrCount: 0,
    contextLostCount: 0,

    aim: {
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.5,
      targetX: window.innerWidth * 0.5,
      targetY: window.innerHeight * 0.5,
      pointerActive: false,
      lockedObstacleId: null
    },

    perf: initialProf
  };

  const overlayColors = {
    primary: new THREE.Color(0xff0099),
    secondary: new THREE.Color(0x00f0ff),
    tertiary: new THREE.Color(0x7b00ff),
    cssPrimary: '#FF0099',
    cssSecondary: '#00F0FF',
    cssTertiary: '#7B00FF'
  };

  const audio = createEKJNAudioEngine(null, { realm: 'earth' });

  /* =======================================================================
   * 1. SINGLE PERSISTENT WEBGL RENDERER (ZERO MOBILE CONTEXT RECREATION)
   * ======================================================================= */
  const renderer = new THREE.WebGLRenderer({
    antialias: !(initialProf.isUltraLite || initialProf.isIOS),
    powerPreference: initialProf.isTouchMobile ? 'default' : 'high-performance',
    alpha: false,
    stencil: false
  });
  renderer.toneMapping = THREE.NoToneMapping;
  mountEl.innerHTML = '';
  mountEl.appendChild(renderer.domElement);

  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    state.contextLostCount += 1;
    state.paused = true;
    callbacks.onStatus('Recovering 3D graphics context…', true);
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    resizeAll();
    if (state.playing && !state.levelCompleteFrozen) state.paused = false;
    callbacks.onStatus('3D graphics recovered smoothly', false);
  });

  const scene = new THREE.Scene();
  scene.background = NEON_THEMES.fractal.bg.clone();
  scene.fog = new THREE.FogExp2(NEON_THEMES.fractal.fog.getHex(), 0.0085);

  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / Math.max(1, window.innerHeight), 0.15, 390);
  const hemiLight = new THREE.HemisphereLight(0x7b00ff, 0x010105, 0.88);
  scene.add(hemiLight);
  const camLight = new THREE.PointLight(0xff0099, 24, 78, 1.4);
  scene.add(camLight);

  // Shared Fresnel & Glass Materials (reused across all realms!)
  const fresnelA = createFresnelObsidianMat(0xff0099, 0x00f0ff, 0.92, 2.4);
  const fresnelB = createFresnelObsidianMat(0x00f0ff, 0x7b00ff, 0.88, 2.5);
  const fresnelC = createFresnelObsidianMat(0x7b00ff, 0xff0099, 0.90, 2.5);
  const fresnelAmbA = createFresnelObsidianMat(0x7b00ff, 0x00f0ff, 0.52, 3.0);
  const fresnelAmbB = createFresnelObsidianMat(0xff0099, 0x7b00ff, 0.48, 3.0);
  const mirageGlassMat = createGlassHaloMat(0x00f0ff, 0.44);
  const portalOuterMat = createGlassHaloMat(0x00f0ff, 0.70);
  const portalInnerMat = createGlassHaloMat(0xff0099, 0.64);
  const coreGlowMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff, transparent: true, opacity: 0.74, blending: THREE.AdditiveBlending
  });
  const wireEdgeA = new THREE.LineBasicMaterial({ color: 0xff0099 });
  const wireEdgeB = new THREE.LineBasicMaterial({ color: 0x00f0ff });
  const matteObsA = new THREE.MeshStandardMaterial({ color: 0x070412, emissive: 0xff0099, emissiveIntensity: 0.22, roughness: 0.42, flatShading: true });
  const matteObsB = new THREE.MeshStandardMaterial({ color: 0x070412, emissive: 0x00f0ff, emissiveIntensity: 0.20, roughness: 0.42, flatShading: true });

  /* =======================================================================
   * 2. TRAJECTORY FUNCTIONS PER REALM
   * ======================================================================= */
  function realmCenter(level, worldZ) {
    if (level === 1) {
      return { x: Math.sin(worldZ * 0.022) * 2.4, y: Math.cos(worldZ * 0.018) * 1.9 };
    }
    if (level === 2) {
      return { x: Math.sin(worldZ * 0.015) * 4.2, y: Math.cos(worldZ * 0.013) * 2.2 };
    }
    if (level === 3) {
      // Straight A-ridge ascent with gentle ridge crest weave
      return { x: Math.sin(worldZ * 0.012) * 2.2, y: worldZ * 0.135 };
    }
    if (level === 4) {
      const ph = worldZ * 0.0185;
      return {
        x: Math.cos(ph) * 11.5 + Math.sin(ph * 2.0) * 1.8,
        y: Math.sin(ph) * 9.8 + Math.cos(ph * 1.5) * 1.4
      };
    }
    // Level 5: erratic spatial fold
    return {
      x: Math.sin(worldZ * 0.021) * 7.8 + Math.sin(worldZ * 0.053) * 3.1 + Math.cos(worldZ * 0.011) * 4.5,
      y: Math.cos(worldZ * 0.019) * 6.4 + Math.sin(worldZ * 0.047) * 2.8
    };
  }

  /* =======================================================================
   * 3. REALM 1: UNDER EARTH (90-DEG VERTICAL POLYGONAL SHAFT + FALLING STONES)
   * ======================================================================= */
  const r1Group = new THREE.Group();
  scene.add(r1Group);

  const R1_SEGS = 48;
  const R1_SIDES = 14;
  const R1_RAD = 9.4;
  const R1_LEN = 144;
  const r1Pos = new Float32Array((R1_SEGS + 1) * (R1_SIDES + 1) * 3);
  const r1Uv = new Float32Array((R1_SEGS + 1) * (R1_SIDES + 1) * 2);
  const r1Idx = [];
  for (let z = 0; z <= R1_SEGS; z++) {
    for (let s = 0; s <= R1_SIDES; s++) {
      const vi = z * (R1_SIDES + 1) + s;
      r1Uv[vi * 2] = s / R1_SIDES;
      r1Uv[vi * 2 + 1] = z / R1_SEGS;
    }
  }
  for (let z = 0; z < R1_SEGS; z++) {
    for (let s = 0; s < R1_SIDES; s++) {
      const a = z * (R1_SIDES + 1) + s;
      const b = a + 1;
      const c = a + (R1_SIDES + 1);
      const d = c + 1;
      r1Idx.push(a, c, b, b, c, d);
    }
  }
  const r1Geo = new THREE.BufferGeometry();
  r1Geo.setAttribute('position', new THREE.BufferAttribute(r1Pos, 3));
  r1Geo.setAttribute('uv', new THREE.BufferAttribute(r1Uv, 2));
  r1Geo.setIndex(r1Idx);

  const r1WallMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uTravelZ: { value: 0 },
      uTime: { value: 0 },
      uNeonA: { value: NEON_THEMES.fractal.neonA.clone() },
      uNeonB: { value: NEON_THEMES.fractal.neonB.clone() },
      uNeonC: { value: NEON_THEMES.fractal.neonC.clone() }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTravelZ;
      uniform float uTime;
      uniform vec3 uNeonA;
      uniform vec3 uNeonB;
      uniform vec3 uNeonC;
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        float wz = vUv.y * 144.0 + uTravelZ;
        vec2 g = vec2(vUv.x * 14.0, wz * 0.24);
        vec2 f = fract(g);
        vec2 d = min(f, 1.0 - f);
        float lineX = 1.0 - smoothstep(0.015, 0.055, d.x);
        float lineY = 1.0 - smoothstep(0.015, 0.055, d.y);
        float diamond = abs((f.x - 0.5)) + abs((f.y - 0.5));
        float diaLine = 1.0 - smoothstep(0.015, 0.055, abs(diamond - 0.38));
        float fade = exp(-vDepth * 0.013);
        vec3 base = vec3(0.03, 0.015, 0.065);
        vec3 col = base
          + uNeonA * max(lineX, lineY) * 0.58 * fade
          + uNeonB * diaLine * 0.42 * fade
          + uNeonC * (0.14 + 0.08 * sin(wz * 0.16 - uTime * 2.0)) * fade;
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  });
  const r1Tunnel = new THREE.Mesh(r1Geo, r1WallMat);
  r1Tunnel.frustumCulled = false;
  r1Group.add(r1Tunnel);

  const r1Portal = new THREE.Group();
  const r1Ring1 = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.16, 8, 24), portalOuterMat);
  const r1Ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.12, 8, 18), portalInnerMat);
  r1Portal.add(r1Ring1, r1Ring2);
  r1Group.add(r1Portal);

  const R1_STONE_COUNT = 54;
  const r1StoneGeo = new THREE.OctahedronGeometry(0.24, 0);
  const r1StoneMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
  const r1StonesMesh = new THREE.InstancedMesh(r1StoneGeo, r1StoneMat, R1_STONE_COUNT);
  r1StonesMesh.frustumCulled = false;
  r1Group.add(r1StonesMesh);
  const r1Stones = Array.from({ length: R1_STONE_COUNT }, (_, i) => ({
    ang: (i * 2.3999) % (Math.PI * 2),
    rad: 4.5 + (i % 5) * 0.9,
    dz: 8 + Math.random() * 110,
    vz: 6 + Math.random() * 10,
    rot: Math.random() * 6.28
  }));

  function updateR1Shaft(dt) {
    const arr = r1Geo.attributes.position.array;
    const baseCtr = realmCenter(1, state.travelZ);
    for (let z = 0; z <= R1_SEGS; z++) {
      const dz = (z / R1_SEGS) * R1_LEN;
      const wz = state.travelZ + dz;
      const c = realmCenter(1, wz);
      for (let s = 0; s <= R1_SIDES; s++) {
        const a = (s / R1_SIDES) * Math.PI * 2 + wz * 0.008;
        const rough = 1.0 + 0.085 * Math.sin(a * 3.0 + wz * 0.18);
        const vi = (z * (R1_SIDES + 1) + s) * 3;
        arr[vi] = (c.x - baseCtr.x) + Math.cos(a) * R1_RAD * rough;
        arr[vi + 1] = (c.y - baseCtr.y) + Math.sin(a) * R1_RAD * rough;
        arr[vi + 2] = -dz;
      }
    }
    r1Geo.attributes.position.needsUpdate = true;
    r1Tunnel.position.set(baseCtr.x, baseCtr.y, 0);
    r1WallMat.uniforms.uTravelZ.value = state.travelZ;
    r1WallMat.uniforms.uTime.value = state.time;

    const pc = realmCenter(1, state.travelZ + state.gateDist);
    r1Portal.position.set(pc.x, pc.y, -state.gateDist);
    r1Ring1.rotation.z = state.time * 0.7;
    r1Ring2.rotation.z = -state.time * 1.1;

    if (r1StonesMesh.visible) {
      const cnt = r1StonesMesh.count;
      for (let i = 0; i < cnt; i++) {
        const st = r1Stones[i];
        st.vz += 9.8 * dt;
        st.dz -= (st.vz + state.forwardVel * 0.45) * dt;
        if (st.dz < -2) {
          st.dz = 65 + Math.random() * 55;
          st.vz = 4 + Math.random() * 7;
        }
        const c = realmCenter(1, state.travelZ + st.dz);
        dummy.position.set(c.x + Math.cos(st.ang) * st.rad, c.y + Math.sin(st.ang) * st.rad, -st.dz);
        dummy.rotation.set(state.time * 2 + st.rot, state.time * 1.5, 0);
        dummy.scale.setScalar(0.85);
        dummy.updateMatrix();
        r1StonesMesh.setMatrixAt(i, dummy.matrix);
      }
      r1StonesMesh.instanceMatrix.needsUpdate = true;
    }
  }

  /* =======================================================================
   * 4. REALM 2: UNDERWATER (OPEN 3D VOLUME, WAVE CEILING, BOAT, GOD-RAYS, FISH)
   * ======================================================================= */
  const r2Group = new THREE.Group();
  r2Group.visible = false;
  scene.add(r2Group);

  const r2DomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uNeonA: { value: NEON_THEMES.fractal.neonA.clone() },
      uNeonB: { value: NEON_THEMES.fractal.neonB.clone() },
      uNeonC: { value: NEON_THEMES.fractal.neonC.clone() }
    },
    vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uNeonA; uniform vec3 uNeonB; uniform vec3 uNeonC;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float fwd = clamp(-d.z, 0.0, 1.0);
        float caustic = sin(d.x * 16.0 + uTime * 1.2) * cos(d.y * 16.0 - uTime * 0.9);
        float windowGlow = pow(fwd, 3.2);
        vec3 deep = vec3(0.015, 0.03, 0.085);
        vec3 col = deep + uNeonC * windowGlow * 0.34 + uNeonB * (windowGlow * 0.45 + max(0.0, caustic) * 0.08 * fwd) + uNeonA * pow(fwd, 6.0) * 0.25;
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  });
  const r2Dome = new THREE.Mesh(new THREE.SphereGeometry(260, 28, 20), r2DomeMat);
  r2Dome.frustumCulled = false;
  r2Group.add(r2Dome);

  // Backlit overhead riverboat hull (destination breakthrough!)
  const r2Boat = new THREE.Group();
  const hullGeo = new THREE.CylinderGeometry(2.8, 1.6, 15.0, 10);
  hullGeo.rotateZ(Math.PI * 0.5);
  hullGeo.scale(1.0, 0.36, 1.0);
  const hullMesh = new THREE.Mesh(hullGeo, fresnelB);
  const boatGlowRing = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.14, 10, 40), portalOuterMat);
  r2Boat.add(hullMesh, boatGlowRing);
  r2Group.add(r2Boat);

  // 10 volumetric neon sunbeam god-rays (off on LITE)
  const r2RaysGroup = new THREE.Group();
  const rayGeo = new THREE.ConeGeometry(4.2, 115, 10, 1, true);
  rayGeo.rotateX(Math.PI * 0.5);
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff, transparent: true, opacity: 0.075, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
  });
  for (let i = 0; i < 10; i++) {
    const rm = new THREE.Mesh(rayGeo, rayMat);
    const a = (i / 10) * Math.PI * 2;
    rm.position.set(Math.cos(a) * 14, Math.sin(a) * 11, -55);
    rm.rotation.set((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25, 0);
    r2RaysGroup.add(rm);
  }
  r2Group.add(r2RaysGroup);

  // Rising bubbles (InstancedMesh, off on LITE)
  const R2_BUBBLE_COUNT = 72;
  const r2BubblesMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.14, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false }),
    R2_BUBBLE_COUNT
  );
  r2BubblesMesh.frustumCulled = false;
  r2Group.add(r2BubblesMesh);
  const r2Bubbles = Array.from({ length: R2_BUBBLE_COUNT }, () => ({
    ox: (Math.random() - 0.5) * 28,
    oy: (Math.random() - 0.5) * 20,
    dz: 4 + Math.random() * 110,
    spd: 2.5 + Math.random() * 5.0
  }));

  function updateR2Underwater(dt) {
    r2Dome.position.copy(camera.position);
    r2DomeMat.uniforms.uTime.value = state.time;
    const bc = realmCenter(2, state.travelZ + state.gateDist);
    r2Boat.position.set(bc.x, bc.y + 1.5, -state.gateDist);
    r2Boat.rotation.z = Math.sin(state.time * 0.9) * 0.08;
    r2RaysGroup.position.set(camera.position.x, camera.position.y, 0);

    if (r2BubblesMesh.visible) {
      const cnt = r2BubblesMesh.count;
      for (let i = 0; i < cnt; i++) {
        const b = r2Bubbles[i];
        b.dz -= (state.forwardVel * 0.52 - b.spd) * dt;
        if (b.dz < -2 || b.dz > 120) b.dz = 25 + Math.random() * 90;
        const c = realmCenter(2, state.travelZ + b.dz);
        dummy.position.set(c.x + b.ox + Math.sin(state.time * 2 + i) * 0.4, c.y + b.oy, -b.dz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.75 + (i % 4) * 0.32);
        dummy.updateMatrix();
        r2BubblesMesh.setMatrixAt(i, dummy.matrix);
      }
      r2BubblesMesh.instanceMatrix.needsUpdate = true;
    }
  }

  /* =======================================================================
   * 5. REALM 3: LAND TO MOUNTAIN EDGE (A-SHAPE RIDGE + WILD GALE WIND)
   * ======================================================================= */
  const r3Group = new THREE.Group();
  r3Group.visible = false;
  scene.add(r3Group);

  const r3SkyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uNeonA: { value: NEON_THEMES.fractal.neonA.clone() },
      uNeonB: { value: NEON_THEMES.fractal.neonB.clone() },
      uNeonC: { value: NEON_THEMES.fractal.neonC.clone() }
    },
    vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uNeonA; uniform vec3 uNeonB; uniform vec3 uNeonC;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float y = clamp(d.y, -1.0, 1.0);
        float ang = atan(d.y, d.x);
        vec3 col = vec3(0.012, 0.008, 0.028);
        float horizon = exp(-pow((y - 0.05) * 4.2, 2.0));
        float aurora = exp(-pow(sin(d.x * 5.2 + sin(d.y * 4.1 + uTime * 0.5) * 1.4 - uTime * 0.3) * 3.0, 2.0)) * smoothstep(-0.05, 0.35, y);
        col += uNeonC * horizon * 0.34 + uNeonA * aurora * 0.24 + uNeonB * horizon * (0.14 + 0.10 * sin(ang * 3.0 + uTime));
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  });
  const r3Sky = new THREE.Mesh(new THREE.SphereGeometry(280, 32, 22), r3SkyMat);
  r3Sky.frustumCulled = false;
  r3Group.add(r3Sky);

  // True A-Shape Mountain Ridge (center spine HIGH, steep plunging flanks LEFT & RIGHT)
  const R3_W = 28;
  const R3_L = 44;
  const r3TerrainGeo = new THREE.PlaneGeometry(108, 172, R3_W, R3_L);
  r3TerrainGeo.rotateX(-Math.PI * 0.5);
  const r3RidgeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTravelZ: { value: 0 },
      uNeonA: { value: NEON_THEMES.fractal.neonA.clone() },
      uNeonB: { value: NEON_THEMES.fractal.neonB.clone() },
      uNeonC: { value: NEON_THEMES.fractal.neonC.clone() }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vLateral; varying float vDepth;
      void main() {
        vUv = uv;
        vLateral = abs(position.x);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTravelZ;
      uniform vec3 uNeonA; uniform vec3 uNeonB; uniform vec3 uNeonC;
      varying vec2 vUv; varying float vLateral; varying float vDepth;
      void main() {
        float wz = vUv.y * 172.0 + uTravelZ;
        vec2 g = vec2(vUv.x * 26.0, wz * 0.22);
        vec2 f = min(fract(g), 1.0 - fract(g));
        float grid = max(1.0 - smoothstep(0.015, 0.055, f.x), 1.0 - smoothstep(0.015, 0.055, f.y));
        float spine = exp(-pow(vLateral * 0.15, 2.0));
        float fade = exp(-vDepth * 0.011);
        vec3 col = vec3(0.025, 0.012, 0.055) + mix(uNeonC, uNeonA, spine) * grid * 0.62 * fade + uNeonB * spine * 0.16 * fade;
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  });
  const r3Ridge = new THREE.Mesh(r3TerrainGeo, r3RidgeMat);
  r3Ridge.frustumCulled = false;
  r3Group.add(r3Ridge);

  // Alpine Summit Spire + Hollow Sky Portal (zero mushroom cap!)
  const r3Summit = new THREE.Group();
  const r3Spire = new THREE.Mesh(new THREE.ConeGeometry(8.5, 28, 6), fresnelC);
  r3Spire.position.y = -11;
  const r3Portal = new THREE.Mesh(new THREE.TorusGeometry(8.4, 0.22, 12, 48), portalOuterMat);
  r3Portal.position.y = 5.5;
  r3Summit.add(r3Spire, r3Portal);
  r3Group.add(r3Summit);

  // Wild mountain gale wind ribbons (0 on LITE)
  const R3_WIND_COUNT = 96;
  const r3WindMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.032, 0.032, 6.2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false }),
    R3_WIND_COUNT
  );
  r3WindMesh.frustumCulled = false;
  r3Group.add(r3WindMesh);
  const r3Winds = Array.from({ length: R3_WIND_COUNT }, () => ({
    ox: (Math.random() - 0.5) * 32,
    oy: -2 + Math.random() * 16,
    dz: 4 + Math.random() * 120,
    spd: 22 + Math.random() * 28
  }));

  function updateR3Land(dt) {
    r3Sky.position.copy(camera.position);
    r3SkyMat.uniforms.uTime.value = state.time;
    const baseCtr = realmCenter(3, state.travelZ);
    const pos = r3TerrainGeo.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      const lx = pos[i];
      const dz = 86 - pos[i + 2]; // 0..172m ahead
      const wz = state.travelZ + dz;
      const c = realmCenter(3, wz);
      const lat = Math.abs(lx - (c.x - baseCtr.x));
      // True A-shape ridge: spine high at y = -3.6, plunging steeply downward on both sides!
      const ridgeDrop = -Math.pow(lat, 1.38) * 0.44;
      const crag = Math.sin(lx * 0.35 + wz * 0.14) * 0.45 * Math.min(1, lat * 0.12);
      pos[i + 1] = (c.y - baseCtr.y) - 3.6 + ridgeDrop + crag;
    }
    r3TerrainGeo.attributes.position.needsUpdate = true;
    r3Ridge.position.set(baseCtr.x, baseCtr.y, -82);
    r3RidgeMat.uniforms.uTravelZ.value = state.travelZ;

    const sc = realmCenter(3, state.travelZ + state.gateDist);
    r3Summit.position.set(sc.x, sc.y, -state.gateDist);
    r3Portal.rotation.z = state.time * 0.4;

    if (r3WindMesh.visible) {
      const cnt = r3WindMesh.count;
      const gustX = 16 + Math.sin(state.time * 1.4) * 10;
      for (let i = 0; i < cnt; i++) {
        const w = r3Winds[i];
        w.ox += gustX * dt;
        w.dz -= (w.spd + state.forwardVel * 0.7) * dt;
        if (w.dz < -2 || Math.abs(w.ox) > 26) {
          w.ox = -22 + Math.random() * 36;
          w.oy = -1 + Math.random() * 14;
          w.dz = 28 + Math.random() * 92;
        }
        const c = realmCenter(3, state.travelZ + w.dz);
        dummy.position.set(c.x + w.ox, c.y + w.oy, -w.dz);
        dummy.rotation.set(0.08, -0.32, 0.14);
        dummy.scale.set(1, 1, 0.8 + (state.surgeMult - 1) * 0.1);
        dummy.updateMatrix();
        r3WindMesh.setMatrixAt(i, dummy.matrix);
      }
      r3WindMesh.instanceMatrix.needsUpdate = true;
    }
  }

  /* =======================================================================
   * 6. REALM 4: SILKY FRESNEL COSMIC HELIX (ZERO LINES, +/-18 DEG BANK)
   * ======================================================================= */
  const r4Group = new THREE.Group();
  r4Group.visible = false;
  scene.add(r4Group);

  const r4DomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uHelixPhase: { value: 0 },
      uBoost: { value: 0 },
      uDetailLevel: { value: 1.0 },
      uFogColor: { value: NEON_THEMES.fractal.fog.clone() },
      uNeonA: { value: NEON_THEMES.fractal.neonA.clone() },
      uNeonB: { value: NEON_THEMES.fractal.neonB.clone() },
      uNeonC: { value: NEON_THEMES.fractal.neonC.clone() }
    },
    vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uHelixPhase; uniform float uBoost; uniform float uDetailLevel;
      uniform vec3 uFogColor; uniform vec3 uNeonA; uniform vec3 uNeonB; uniform vec3 uNeonC;
      varying vec3 vDir;
      void main() {
        vec3 dir = normalize(vDir);
        float ang = atan(dir.y, dir.x);
        float fwd = clamp(-dir.z, -1.0, 1.0);
        float coneAng = acos(clamp(fwd, -1.0, 1.0));
        vec3 col = uFogColor * 0.72;

        vec2 sGrid = vec2(ang * 20.0 + uHelixPhase * 0.18, fwd * 25.0);
        vec2 sCell = fract(sGrid) - 0.5;
        vec2 sId = floor(sGrid);
        float sHash = fract(sin(dot(sId, vec2(127.1, 311.7))) * 43758.5453);
        float starMask = step(0.89, sHash) * (1.0 - smoothstep(0.018, 0.064, length(sCell)));
        float twinkle = 0.55 + 0.45 * sin(uTime * 2.8 + sHash * 42.0);
        col += mix(uNeonB, vec3(1.0), 0.76) * starMask * twinkle * 0.78;

        if (uDetailLevel > 0.25) {
          float sw1 = sin(ang * 2.0 + coneAng * 3.8 - uHelixPhase * 0.65 - uTime * 0.18);
          float rib1 = exp(-sw1 * sw1 * 12.0) * smoothstep(0.30, 1.05, coneAng) * smoothstep(2.45, 0.95, coneAng);
          float sw2 = cos(ang * 1.0 - coneAng * 3.1 + uHelixPhase * 0.45 + uTime * 0.14);
          float rib2 = exp(-sw2 * sw2 * 14.0) * smoothstep(0.45, 1.20, coneAng) * smoothstep(2.35, 1.05, coneAng);
          float lift = 1.0 + uBoost * 0.65;
          col += uNeonC * rib1 * 0.19 * lift * uDetailLevel;
          col += uNeonB * rib2 * 0.13 * lift * uDetailLevel;
        }
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  });
  const r4Dome = new THREE.Mesh(new THREE.SphereGeometry(285, 36, 24), r4DomeMat);
  r4Dome.frustumCulled = false;
  r4Group.add(r4Dome);

  const r4Portal = new THREE.Group();
  const r4Outer = new THREE.Mesh(new THREE.TorusGeometry(12.0, 0.24, 16, 56), portalOuterMat);
  const r4Inner = new THREE.Mesh(new THREE.TorusGeometry(7.4, 0.16, 14, 48), portalInnerMat);
  r4Portal.add(r4Outer, r4Inner);
  r4Group.add(r4Portal);

  const r4Sculptures = [];
  const r4CrescentGeo = new THREE.TorusGeometry(3.1, 0.25, 14, 42, Math.PI * 1.25);
  const r4SpireGeo = new THREE.ConeGeometry(1.1, 10.5, 10);
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(i % 2 === 0 ? r4CrescentGeo : r4SpireGeo, i % 2 === 0 ? fresnelAmbA : fresnelAmbB);
    r4Group.add(m);
    r4Sculptures.push({ mesh: m, ang: (i * 2.3999) % (Math.PI * 2), rad: 22 + (i % 3) * 6, worldZ: 28 + i * 20, phase: i });
  }

  /* =======================================================================
   * 7. REALM 5: VELVET ECLIPSE MIRAGE (SYNTH FRACTAL DEFAULT + GREEN/RED HALO)
   * ======================================================================= */
  const r5Group = new THREE.Group();
  r5Group.visible = false;
  scene.add(r5Group);

  const r5DomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uEscherRoll: { value: 0 },
      uWarpPulse: { value: 0 },
      uBoost: { value: 0 },
      uGateProx: { value: 0 },
      uGatePulse: { value: 0 },
      uGoodPulse: { value: 0 },
      uBadPulse: { value: 0 },
      uHaloRadBias: { value: 0 },
      uDetailLevel: { value: 1.0 },
      uFogColor: { value: NEON_THEMES.fractal.fog.clone() },
      uNeonA: { value: NEON_THEMES.fractal.neonA.clone() },
      uNeonB: { value: NEON_THEMES.fractal.neonB.clone() },
      uNeonC: { value: NEON_THEMES.fractal.neonC.clone() }
    },
    vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uEscherRoll; uniform float uWarpPulse; uniform float uBoost;
      uniform float uGateProx; uniform float uGatePulse; uniform float uGoodPulse; uniform float uBadPulse;
      uniform float uHaloRadBias; uniform float uDetailLevel;
      uniform vec3 uFogColor; uniform vec3 uNeonA; uniform vec3 uNeonB; uniform vec3 uNeonC;
      varying vec3 vDir;
      void main() {
        vec3 dir = normalize(vDir);
        float c = cos(uEscherRoll * 0.55);
        float s = sin(uEscherRoll * 0.55);
        vec2 rXY = vec2(dir.x * c - dir.y * s, dir.x * s + dir.y * c);
        float ang = atan(rXY.y, rXY.x);
        float fwd = clamp(-dir.z, -1.0, 1.0);
        float coneAng = acos(clamp(fwd, -1.0, 1.0));

        vec3 col = uFogColor * 0.72;
        vec2 sGrid = vec2(ang * 19.0, fwd * 25.0);
        vec2 sCell = fract(sGrid) - 0.5;
        vec2 sId = floor(sGrid);
        float sHash = fract(sin(dot(sId, vec2(127.1, 311.7))) * 43758.5453);
        float starMask = step(0.90, sHash) * (1.0 - smoothstep(0.018, 0.062, length(sCell)));
        float twinkle = 0.55 + 0.45 * sin(uTime * 2.6 + sHash * 42.0);
        col += mix(uNeonB, vec3(1.0), 0.78) * starMask * twinkle * 0.72;

        vec3 goodEmerald = vec3(0.0, 0.78, 0.36);
        vec3 goodAcid = vec3(0.83, 1.0, 0.08);
        vec3 badCrimson = vec3(0.96, 0.07, 0.16);
        vec3 badDeepRed = vec3(0.56, 0.0, 0.07);

        if (uDetailLevel > 0.25) {
          float w1 = sin(rXY.y * 3.4 + sin(rXY.x * 2.1 + uTime * 0.28) * 1.4 - uTime * 0.16);
          float v1 = exp(-w1 * w1 * 11.5) * smoothstep(0.32, 1.05, coneAng) * smoothstep(2.35, 0.95, coneAng);
          float w2 = cos(rXY.x * 2.9 - sin(rXY.y * 2.5 - uTime * 0.22) * 1.3 + uTime * 0.12);
          float v2 = exp(-w2 * w2 * 14.5) * smoothstep(0.42, 1.15, coneAng) * smoothstep(2.25, 1.05, coneAng);
          float lift = 1.0 + uWarpPulse * 0.55 + uBoost * 0.45;
          vec3 vc1 = mix(mix(uNeonC, goodEmerald, uGoodPulse * 0.52), badDeepRed, uBadPulse * 0.58);
          vec3 vc2 = mix(mix(uNeonA, goodAcid, uGoodPulse * 0.42), badCrimson, uBadPulse * 0.52);
          col += vc1 * v1 * 0.20 * lift * uDetailLevel + vc2 * v2 * 0.14 * lift * uDetailLevel;
        }

        // Reactive Center Eclipse Corona: Green-Expand on Right Hit | Red-Shrink on Wrong Hit
        float baseRad = mix(0.145, 0.215, uGateProx);
        float eclipseRad = clamp(baseRad + uHaloRadBias, 0.068, 0.34);
        float dRing = abs(coneAng - eclipseRad);
        float rWidth = clamp(0.015 + uGatePulse * 0.009 + uGoodPulse * 0.014 - uBadPulse * 0.003, 0.010, 0.036);
        float bWidth = clamp(0.072 + uGatePulse * 0.022 + uGoodPulse * 0.055 - uBadPulse * 0.016, 0.044, 0.155);
        float thinHalo = exp(-pow(dRing / rWidth, 2.0));
        float softBloom = exp(-pow(dRing / bWidth, 2.0));
        float crescent = 0.58 + 0.42 * cos(ang - uTime * 0.38);

        vec3 baseRing = mix(uNeonA, uNeonB, 0.5 + 0.5 * sin(ang + uTime * 0.25));
        vec3 baseBloom = mix(uNeonC, uNeonA, 0.45);
        vec3 goodRing = mix(goodEmerald, goodAcid, 0.30 + 0.70 * (0.5 + 0.5 * sin(ang * 2.0 + uTime * 0.9)));
        vec3 badRing = mix(vec3(0.76, 0.02, 0.09), badCrimson, crescent);

        vec3 eCol = mix(mix(baseRing, goodRing, clamp(uGoodPulse * 1.15, 0.0, 1.0)), badRing, clamp(uBadPulse * 1.18, 0.0, 1.0));
        vec3 bCol = mix(mix(baseBloom, vec3(0.0, 0.56, 0.26), clamp(uGoodPulse * 1.12, 0.0, 1.0)), badDeepRed, clamp(uBadPulse * 1.15, 0.0, 1.0));

        float hInt = 0.48 + uGateProx * 0.32 + uGatePulse * 0.34 + uGoodPulse * 0.68 + uBadPulse * 0.62;
        float bInt = 0.13 + uGateProx * 0.10 + uGatePulse * 0.16 + uGoodPulse * 0.34 + uBadPulse * 0.26;
        col += eCol * thinHalo * crescent * hInt + bCol * softBloom * bInt;

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  });
  const r5Dome = new THREE.Mesh(new THREE.SphereGeometry(290, 38, 26), r5DomeMat);
  r5Dome.frustumCulled = false;
  r5Group.add(r5Dome);

  const r5Sculptures = [];
  const r5HaloGeo = new THREE.TorusGeometry(2.8, 0.24, 14, 42);
  const r5PillarGeo = new THREE.CylinderGeometry(0.75, 1.2, 10.2, 6);
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(i % 2 === 0 ? r5HaloGeo : r5PillarGeo, i % 2 === 0 ? fresnelAmbA : fresnelAmbB);
    r5Group.add(m);
    r5Sculptures.push({ mesh: m, ang: (i * 2.3999) % (Math.PI * 2), rad: 21.5 + (i % 3) * 6.2, worldZ: 32 + i * 21, phase: i * 1.15 });
  }

  // Shared Silky Starlight Pearls for L4 & L5 (0 on LITE)
  const MOTE_COUNT = 52;
  const moteMesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.066, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false }),
    MOTE_COUNT
  );
  moteMesh.frustumCulled = false;
  scene.add(moteMesh);
  const motes = Array.from({ length: MOTE_COUNT }, () => {
    const a = Math.random() * Math.PI * 2;
    const r = 8.2 + Math.random() * 22;
    return { ox: Math.cos(a) * r, oy: Math.sin(a) * r, dz: 8 + Math.random() * 120, spd: 0.65 + Math.random() * 0.85, len: 0.8 + Math.random() * 1.1 };
  });

  const realmGroups = { 1: r1Group, 2: r2Group, 3: r3Group, 4: r4Group, 5: r5Group };

  /* =======================================================================
   * 8. SHARED OBSTACLES, SONIC RIPPLES & ZERO-DUPLICATE LYRIC DECK
   * ======================================================================= */
  const obstacleGroup = new THREE.Group();
  scene.add(obstacleGroup);

  const recentWordIds = [];
  let trueDeckCursor = 0;
  let shuffledTrueDeck = [...EKJN_TRUE_LYRICS].sort(() => Math.random() - 0.5);

  function pickUniqueWord(wantTrue, activeObstacles) {
    const activeIds = new Set(activeObstacles.map((o) => (o && o.word ? o.word.id : '')));
    const recentSet = new Set(recentWordIds);
    let picked = null;
    if (wantTrue) {
      for (let tries = 0; tries < EKJN_TRUE_LYRICS.length; tries++) {
        if (trueDeckCursor >= shuffledTrueDeck.length) {
          shuffledTrueDeck = [...EKJN_TRUE_LYRICS].sort(() => Math.random() - 0.5);
          trueDeckCursor = 0;
        }
        const cand = shuffledTrueDeck[trueDeckCursor++];
        if (!activeIds.has(cand.id) && !recentSet.has(cand.id)) {
          picked = cand;
          break;
        }
      }
      if (!picked) {
        picked = EKJN_TRUE_LYRICS.find((w) => !activeIds.has(w.id)) || EKJN_TRUE_LYRICS[0];
      }
    } else {
      let cands = EKJN_DECOY_LYRICS.filter((w) => !activeIds.has(w.id) && !recentSet.has(w.id));
      if (!cands.length) cands = EKJN_DECOY_LYRICS.filter((w) => !activeIds.has(w.id));
      picked = cands[Math.floor(Math.random() * cands.length)] || EKJN_DECOY_LYRICS[0];
    }
    recentWordIds.push(picked.id);
    if (recentWordIds.length > 10) recentWordIds.shift();
    return picked;
  }

  const OBSTACLE_LANES = [
    { x: -3.7, y: 1.6 },
    { x: 3.8, y: -1.4 },
    { x: -3.0, y: -1.7 },
    { x: 3.1, y: 1.7 },
    { x: 0.25, y: 0.2 }
  ];
  let lastLaneIdx = -1;
  function pickLane(seed) {
    let idx = (seed + Math.floor(Math.random() * OBSTACLE_LANES.length)) % OBSTACLE_LANES.length;
    if (idx === lastLaneIdx) idx = (idx + 1) % OBSTACLE_LANES.length;
    lastLaneIdx = idx;
    return OBSTACLE_LANES[idx];
  }

  // Shared obstacle geometries (reused across all 7 slots, zero runtime allocation!)
  const obGeos = {
    rock: new THREE.DodecahedronGeometry(1.12, 0),
    fish: new THREE.OctahedronGeometry(1.05, 0),
    board: new THREE.BoxGeometry(2.05, 1.32, 0.28),
    torus: new THREE.TorusGeometry(1.12, 0.25, 14, 42),
    moebius: new THREE.TorusKnotGeometry(0.88, 0.18, 52, 12, 2, 3),
    prism: new THREE.CylinderGeometry(0.86, 0.86, 2.25, 6),
    lens: (() => { const g = new THREE.SphereGeometry(1.14, 22, 16); g.scale(1.04, 1.04, 0.34); return g; })()
  };

  function buildObstacleVisual(level, slotIdx) {
    const grp = new THREE.Group();
    const mirageGrp = new THREE.Group();
    let geo;
    let mat = slotIdx % 3 === 0 ? fresnelA : (slotIdx % 3 === 1 ? fresnelB : fresnelC);
    if (level === 1) {
      geo = slotIdx % 2 === 0 ? obGeos.rock : obGeos.prism;
      const body = new THREE.Mesh(geo, slotIdx % 2 === 0 ? matteObsA : matteObsB);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 16), slotIdx % 2 === 0 ? wireEdgeA : wireEdgeB);
      grp.add(body, edge);
    } else if (level === 2) {
      geo = slotIdx % 2 === 0 ? obGeos.fish : obGeos.torus;
      const body = new THREE.Mesh(geo, mat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.028, 8, 32), coreGlowMat);
      grp.add(body, ring);
    } else if (level === 3) {
      geo = slotIdx % 2 === 0 ? obGeos.board : obGeos.rock;
      const body = new THREE.Mesh(geo, mat);
      grp.add(body);
    } else if (level === 4) {
      geo = slotIdx % 3 === 0 ? obGeos.moebius : (slotIdx % 3 === 1 ? obGeos.torus : obGeos.lens);
      grp.add(new THREE.Mesh(geo, mat));
    } else {
      geo = slotIdx % 3 === 0 ? obGeos.prism : (slotIdx % 3 === 1 ? obGeos.torus : obGeos.lens);
      grp.add(new THREE.Mesh(geo, mat));
      mirageGrp.add(new THREE.Mesh(geo, mirageGlassMat));
    }
    return { grp, mirageGrp };
  }

  const obstacles = [];
  let nextObId = 1;
  function rebuildObstaclesForLevel(level) {
    while (obstacleGroup.children.length) obstacleGroup.remove(obstacleGroup.children[0]);
    obstacles.length = 0;
    const realm = EKJN_REALMS[level - 1];
    const spacing = realm.obstacleSpacing || 24;
    for (let i = 0; i < 7; i++) {
      const { grp, mirageGrp } = buildObstacleVisual(level, i);
      const lane = pickLane(i);
      const wantTrue = (i % 3) !== 1;
      const word = pickUniqueWord(wantTrue, obstacles);
      mirageGrp.visible = false;
      obstacleGroup.add(grp, mirageGrp);
      const ob = {
        id: nextObId++,
        mesh: grp,
        mirageMesh: mirageGrp,
        hitRadius: 1.5,
        localX: lane.x + (Math.random() - 0.5) * 0.4,
        localY: level === 3 ? (0.4 + Math.abs(lane.y) * 0.45) : (lane.y + (Math.random() - 0.5) * 0.35),
        targetLocalX: lane.x,
        hasShifted: false,
        shiftFlash: 0,
        mirageSide: i % 2 === 0 ? 1 : -1,
        worldZ: state.travelZ + 26 + i * spacing,
        rotSpeed: { x: (Math.random() - 0.5) * 0.35, y: (Math.random() - 0.5) * 0.5 },
        phase: Math.random() * 6.28,
        word,
        tilt: (Math.random() * 6 - 3) * (Math.PI / 180),
        inRange: false,
        screenX: 0, screenY: 0, mirageScreenX: 0, mirageScreenY: 0,
        boxW: 96, boxH: 50, fontSize: 19, romSize: 10, padTop: 11, padBot: 8, bnH: 26,
        visibleOnScreen: false
      };
      ob.targetLocalX = ob.localX;
      grp.userData.obstacleId = ob.id;
      obstacles.push(ob);
    }
  }

  function recycleObstacle(ob) {
    const realm = EKJN_REALMS[state.level - 1];
    const spacing = realm.obstacleSpacing || 24;
    const farthestZ = obstacles.reduce((mx, o) => Math.max(mx, o.worldZ), state.travelZ + 128);
    ob.worldZ = farthestZ + spacing + Math.random() * 5;
    const lane = pickLane(ob.id);
    ob.localX = lane.x + (Math.random() - 0.5) * 0.45;
    ob.targetLocalX = ob.localX;
    ob.localY = state.level === 3 ? (0.4 + Math.abs(lane.y) * 0.45) : (lane.y + (Math.random() - 0.5) * 0.4);
    ob.hasShifted = false;
    ob.shiftFlash = 0;
    ob.mirageSide = -ob.mirageSide;
    const others = obstacles.filter((o) => o.id !== ob.id);
    ob.word = pickUniqueWord(Math.random() < 0.66, others);
  }

  const shockwaves = [];
  const waveRingGeo = new THREE.TorusGeometry(1.22, 0.042, 10, 42);
  const waveMatA = new THREE.MeshBasicMaterial({ color: 0xff0099, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const waveMatB = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });

  const shards = [];
  const shardGeo = new THREE.OctahedronGeometry(0.15, 0);
  const shardMats = [fresnelA, fresnelB, fresnelC];

  function clearShockwavesAndShards() {
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      if (sw.audioVoice && sw.audioVoice.finish) sw.audioVoice.finish(true);
      scene.remove(sw.mesh);
      sw.mesh.traverse((ch) => { if (ch.material && ch.material.dispose) ch.material.dispose(); });
    }
    shockwaves.length = 0;
    for (let i = shards.length - 1; i >= 0; i--) {
      scene.remove(shards[i].mesh);
    }
    shards.length = 0;
  }

  function explodeObstacle(ob, isWrong) {
    const pos = ob.mesh.position.clone();
    const count = state.perf.isUltraLite ? 4 : (isWrong ? 6 : 10);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(shardGeo, shardMats[i % shardMats.length]);
      m.position.copy(pos);
      m.scale.setScalar(0.65 + Math.random() * 0.75);
      const th = Math.random() * Math.PI * 2;
      const sp = 5 + Math.random() * 10;
      scene.add(m);
      shards.push({
        mesh: m,
        vx: Math.cos(th) * sp,
        vy: Math.sin(th) * sp,
        vz: 2.5 + Math.random() * 6,
        vrx: (Math.random() - 0.5) * 12,
        vry: (Math.random() - 0.5) * 12,
        life: 1.05
      });
    }
    state.hitstopTimer = 0.028;
    state.recoilKick = Math.max(state.recoilKick, isWrong ? 0.62 : 0.30);
    recycleObstacle(ob);
  }

  const _camPos = new THREE.Vector3();
  const _aimDir = new THREE.Vector3();
  const _lookVec = new THREE.Vector3();

  function spawnEchoWave(impactWorldZ, panX, audioVoice, isBackfire) {
    const grp = new THREE.Group();
    const c1 = isBackfire
      ? new THREE.MeshBasicMaterial({ color: 0xff1f36, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
      : waveMatA.clone();
    const c2 = waveMatB.clone();
    const r1 = new THREE.Mesh(waveRingGeo, c1);
    const r2 = new THREE.Mesh(waveRingGeo, c2);
    r2.scale.setScalar(0.72);
    grp.add(r1, r2);
    const dz = impactWorldZ - state.travelZ;
    const ctr = realmCenter(state.level, impactWorldZ);
    grp.position.set(ctr.x, ctr.y, -dz);
    scene.add(grp);
    shockwaves.push({
      phase: 'echo',
      mesh: grp,
      startWorldZ: impactWorldZ,
      worldZ: impactWorldZ,
      travelSpan: Math.max(30, (state.travelZ + state.gateDist) - impactWorldZ),
      speed: 118,
      panX,
      audioVoice
    });
  }

  function launchAcousticWave(targetOb, explicitDir, clientX) {
    if (state.levelCompleteFrozen) return;
    _camPos.copy(camera.position);
    if (explicitDir) {
      _aimDir.copy(explicitDir).normalize();
    } else {
      _aimDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
      if (targetOb) _aimDir.copy(targetOb.mesh.position).sub(_camPos).normalize();
    }
    const grp = new THREE.Group();
    const r1 = new THREE.Mesh(waveRingGeo, waveMatA.clone());
    const r2 = new THREE.Mesh(waveRingGeo, waveMatB.clone());
    r2.scale.setScalar(0.68);
    grp.add(r1, r2);
    grp.position.copy(_camPos).addScaledVector(_aimDir, 1.8);
    _lookVec.copy(grp.position).add(_aimDir);
    grp.lookAt(_lookVec);
    scene.add(grp);

    const panX = clamp((clientX / Math.max(1, window.innerWidth) - 0.5) * 1.4, -0.7, 0.7);
    const boostRatio = clamp((state.surgeMult - 1) / 24, 0, 1);
    const audioVoice = state.sfxEnabled ? audio.playBeamLaunch(panX, boostRatio) : null;
    state.recoilKick = Math.max(state.recoilKick, 0.20);
    const startWz = state.travelZ + 1.8;
    shockwaves.push({
      phase: 'beam',
      mesh: grp,
      dir: _aimDir.clone(),
      startWorldZ: startWz,
      worldZ: startWz,
      travelSpan: 124,
      speed: 152 + state.forwardVel * 0.65,
      targetId: targetOb ? targetOb.id : null,
      targetWordId: targetOb && targetOb.word ? targetOb.word.id : null,
      ignoreNonTarget: false,
      panX,
      audioVoice
    });
  }

  function triggerCollisionStuck(label) {
    state.stuckTimer = 3.0;
    state.forwardVel = 0;
    state.surgeMult = 1.0;
    state.recoilKick = 0.92;
    state.pitchOffset = 0.12;
    if (state.level === 5) {
      state.haloBadPulse = 1.0;
      state.haloGoodPulse = Math.max(0, state.haloGoodPulse - 0.8);
    }
    const voice = state.sfxEnabled ? audio.playWrongOrImpact({ isHardReset: false, panX: 0 }) : null;
    spawnEchoWave(state.travelZ + 4, 0, voice, true);
    callbacks.onStatus(`Impact (${label}): movement frozen 3.0s`, true);
  }

  /* =======================================================================
   * 9. PALETTE ARC SYNC (L1-L4 AUTO ARC; L5 SYNTH FRACTAL DEFAULT)
   * ======================================================================= */
  const _tmpCol = new THREE.Color();
  function recolorInstancedMotes(p) {
    const seg = p < 0.5
      ? { a: NEON_THEMES.fractal.particles, b: NEON_THEMES.prism.particles, t: smoothstep(0.0, 0.5, p) }
      : { a: NEON_THEMES.prism.particles, b: NEON_THEMES.laser.particles, t: smoothstep(0.5, 1.0, p) };
    const applyColors = (mesh, count) => {
      for (let i = 0; i < count; i++) {
        const idx = i % seg.a.length;
        _tmpCol.copy(seg.a[idx]).lerp(seg.b[idx], seg.t);
        mesh.setColorAt(i, _tmpCol);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    applyColors(moteMesh, MOTE_COUNT);
    applyColors(r1StonesMesh, R1_STONE_COUNT);
    applyColors(r2BubblesMesh, R2_BUBBLE_COUNT);
    applyColors(r3WindMesh, R3_WIND_COUNT);
  }

  function applyArcPalette(p) {
    const first = p < 0.5;
    const from = first ? NEON_THEMES.fractal : NEON_THEMES.prism;
    const to = first ? NEON_THEMES.prism : NEON_THEMES.laser;
    const t = first ? smoothstep(0.0, 0.5, p) : smoothstep(0.5, 1.0, p);

    scene.background.copy(from.bg).lerp(to.bg, t);
    scene.fog.color.copy(from.fog).lerp(to.fog, t);
    const nA = overlayColors.primary.copy(from.neonA).lerp(to.neonA, t);
    const nB = overlayColors.secondary.copy(from.neonB).lerp(to.neonB, t);
    const nC = overlayColors.tertiary.copy(from.neonC).lerp(to.neonC, t);

    overlayColors.cssPrimary = '#' + nA.getHexString().toUpperCase();
    overlayColors.cssSecondary = '#' + nB.getHexString().toUpperCase();
    overlayColors.cssTertiary = '#' + nC.getHexString().toUpperCase();

    camLight.color.copy(nA);
    [r1WallMat, r2DomeMat, r3SkyMat, r3RidgeMat, r4DomeMat, r5DomeMat].forEach((m) => {
      if (m.uniforms.uNeonA) m.uniforms.uNeonA.value.copy(nA);
      if (m.uniforms.uNeonB) m.uniforms.uNeonB.value.copy(nB);
      if (m.uniforms.uNeonC) m.uniforms.uNeonC.value.copy(nC);
      if (m.uniforms.uFogColor) m.uniforms.uFogColor.value.copy(scene.fog.color);
    });
    fresnelA.uniforms.uRimA.value.copy(nA); fresnelA.uniforms.uRimB.value.copy(nB);
    fresnelB.uniforms.uRimA.value.copy(nB); fresnelB.uniforms.uRimB.value.copy(nC);
    fresnelC.uniforms.uRimA.value.copy(nC); fresnelC.uniforms.uRimB.value.copy(nA);
    fresnelAmbA.uniforms.uRimA.value.copy(nC); fresnelAmbA.uniforms.uRimB.value.copy(nB);
    fresnelAmbB.uniforms.uRimA.value.copy(nA); fresnelAmbB.uniforms.uRimB.value.copy(nC);
    mirageGlassMat.uniforms.uRim.value.copy(nB);
    portalOuterMat.uniforms.uRim.value.copy(nB);
    portalInnerMat.uniforms.uRim.value.copy(nA);
    coreGlowMat.color.copy(nB);
    wireEdgeA.color.copy(nA); wireEdgeB.color.copy(nB);
    matteObsA.emissive.copy(nA); matteObsB.emissive.copy(nB);
    rayMat.color.copy(nB);
    waveMatA.color.copy(nA); waveMatB.color.copy(nB);

    if (Math.abs(p - state.lastParticleArc) >= 0.06) {
      state.lastParticleArc = p;
      recolorInstancedMotes(p);
    }
  }
  recolorInstancedMotes(0);

  /* =======================================================================
   * 10. PIXEL-ACCURATE STICKER PICKER & 2D OVERLAY RENDERER (OPTION A PILLS)
   * ======================================================================= */
  const raycaster = new THREE.Raycaster();
  const ndcPointer = new THREE.Vector2();
  const projVec = new THREE.Vector3();
  const mirageProjVec = new THREE.Vector3();

  function pointToRotatedRectDist(px, py, ob) {
    const dx = px - ob.screenX;
    const dy = py - ob.screenY;
    const c = Math.cos(-ob.tilt);
    const s = Math.sin(-ob.tilt);
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    const ex = Math.max(0, Math.abs(lx) - ob.boxW * 0.5);
    const ey = Math.max(0, Math.abs(ly) - ob.boxH * 0.5);
    return Math.hypot(ex, ey);
  }

  function pickTargetAtScreen(clientX, clientY) {
    if (state.levelCompleteFrozen) return null;
    const insideCard = obstacles
      .filter((o) => o.visibleOnScreen && pointToRotatedRectDist(clientX, clientY, o) === 0)
      .sort((a, b) => a.worldZ - b.worldZ);
    if (insideCard.length) return insideCard[0];

    const touchTol = state.perf.isTouchMobile ? 22 : 10;
    const nearHits = obstacles
      .filter((o) => o.visibleOnScreen && (o.inRange || pointToRotatedRectDist(clientX, clientY, o) <= touchTol))
      .map((o) => ({ ob: o, d: pointToRotatedRectDist(clientX, clientY, o) }))
      .filter((x) => x.d < (state.perf.isTouchMobile ? 62 : 46))
      .sort((a, b) => (Math.abs(a.d - b.d) > 2 ? a.d - b.d : a.ob.worldZ - b.ob.worldZ));
    if (nearHits.length) return nearHits[0].ob;

    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      ndcPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);
      const hits = raycaster.intersectObjects(obstacles.map((o) => o.mesh), true);
      if (hits.length) {
        let cur = hits[0].object;
        while (cur && cur.userData.obstacleId === undefined) cur = cur.parent;
        return obstacles.find((o) => o.id === (cur && cur.userData.obstacleId)) || null;
      }
    }
    return null;
  }

  function fireAtPoint(clientX, clientY) {
    if (!state.playing || state.paused || state.levelCompleteFrozen) return;
    if (state.sfxEnabled) audio.ensureContext();
    const rect = renderer.domElement.getBoundingClientRect();
    ndcPointer.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    ndcPointer.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    raycaster.setFromCamera(ndcPointer, camera);
    const picked = pickTargetAtScreen(clientX, clientY);
    if (picked) {
      launchAcousticWave(picked, null, clientX);
      return;
    }
    launchAcousticWave(null, raycaster.ray.direction, clientX);
  }

  function fireBestTarget() {
    if (!state.playing || state.paused || state.levelCompleteFrozen) return;
    if (state.sfxEnabled) audio.ensureContext();
    if (state.aim.pointerActive) {
      fireAtPoint(state.aim.x, state.aim.y);
      return;
    }
    const locked = state.aim.lockedObstacleId !== null
      ? obstacles.find((o) => o.id === state.aim.lockedObstacleId)
      : pickTargetAtScreen(state.aim.x, state.aim.y);
    launchAcousticWave(locked || null, null, window.innerWidth * 0.5);
  }

  function renderOverlayFx() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    fxCtx.clearRect(0, 0, w, h);
    if (!state.playing) return;

    const cx = w * 0.5;
    const cy = h * 0.5;
    const isLite = state.perf.isUltraLite;

    // Silky feathered 25x BOOST edge-shimmer (ZERO blunt sticks!)
    if (state.surgeMult > 1.8) {
      const k = Math.min(1, (state.surgeMult - 1.8) / 18);
      fxCtx.save();
      const vig = fxCtx.createRadialGradient(cx, cy, Math.min(w, h) * 0.28, cx, cy, Math.hypot(w, h) * 0.56);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(0.72, 'rgba(0,0,0,0)');
      vig.addColorStop(1, overlayColors.cssSecondary);
      fxCtx.globalAlpha = 0.08 + k * 0.14;
      fxCtx.fillStyle = vig;
      fxCtx.fillRect(0, 0, w, h);

      const count = isLite ? 8 : 16;
      fxCtx.lineWidth = 1.1;
      fxCtx.globalAlpha = 0.22 + k * 0.32;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.sin(state.time * 4.5 + i) * 0.02;
        const rIn = Math.min(w, h) * (0.37 - k * 0.05) + ((state.time * 520 + i * 53) % 70);
        const rOut = Math.hypot(w, h) * 0.56;
        const x0 = cx + Math.cos(a) * rIn, y0 = cy + Math.sin(a) * rIn;
        const x1 = cx + Math.cos(a) * rOut, y1 = cy + Math.sin(a) * rOut;
        const g = fxCtx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.55, i % 2 === 0 ? overlayColors.cssSecondary : overlayColors.cssPrimary);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        fxCtx.strokeStyle = g;
        fxCtx.beginPath();
        fxCtx.moveTo(x0, y0);
        fxCtx.lineTo(x1, y1);
        fxCtx.stroke();
      }
      fxCtx.restore();
    }

    // Smoked Obsidian Glass Pill Stickers (Option A — halted cleanly at 100%!)
    if (!state.levelCompleteFrozen) {
      const sorted = [...obstacles].filter((o) => o.visibleOnScreen).sort((a, b) => b.worldZ - a.worldZ);
      for (const ob of sorted) {
        const dz = ob.worldZ - state.travelZ;
        if (state.level === 5 && !ob.word.isTrue && dz > 12.0 && !isLite) {
          const mirageAlpha = clamp((dz - 12.0) / 10.0, 0, 1) * 0.40;
          drawMirageGlassGhost(fxCtx, ob, overlayColors, mirageAlpha);
        }
        if (state.level === 5 && ob.shiftFlash > 0.02) {
          fxCtx.save();
          fxCtx.globalAlpha = ob.shiftFlash * 0.42;
          fxCtx.strokeStyle = overlayColors.cssSecondary;
          fxCtx.lineWidth = 1.5;
          fxCtx.beginPath();
          fxCtx.moveTo(ob.screenX - ob.mirageSide * 48 * ob.shiftFlash, ob.screenY);
          fxCtx.lineTo(ob.screenX, ob.screenY);
          fxCtx.stroke();
          fxCtx.restore();
        }
        drawObsidianGlassSticker(fxCtx, ob, overlayColors, {
          isLocked: ob.id === state.aim.lockedObstacleId,
          isLite,
          isHighContrast: state.isHighContrast,
          scriptMode: state.scriptMode
        });
      }
    }

    // Unified Hexagonal # Aim Reticle
    const rx = state.aim.x;
    const ry = state.aim.y;
    const hasLock = state.aim.lockedObstacleId !== null;
    fxCtx.save();
    fxCtx.strokeStyle = state.boosting ? overlayColors.cssSecondary : (hasLock ? overlayColors.cssPrimary : overlayColors.cssTertiary);
    fxCtx.lineWidth = hasLock ? 2.4 : 1.7;
    fxCtx.globalAlpha = hasLock ? 0.96 : 0.84;
    const r = state.boosting ? 23 : (hasLock ? 20 : 15);
    const rotOff = state.time * (hasLock ? 1.8 : 0.45);
    fxCtx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = rotOff + (Math.PI * 2 * i) / 6;
      const px = rx + Math.cos(a) * r;
      const py = ry + Math.sin(a) * r;
      if (i === 0) fxCtx.moveTo(px, py); else fxCtx.lineTo(px, py);
    }
    fxCtx.closePath();
    fxCtx.stroke();
    fxCtx.fillStyle = state.boosting ? overlayColors.cssSecondary : overlayColors.cssPrimary;
    fxCtx.font = '700 13px "Antonio", sans-serif';
    fxCtx.textAlign = 'center';
    fxCtx.textBaseline = 'middle';
    fxCtx.fillText('#', rx, ry + 0.5);
    fxCtx.restore();

    if (state.stuckTimer > 0) {
      fxCtx.save();
      fxCtx.fillStyle = 'rgba(230, 59, 46, 0.18)';
      fxCtx.fillRect(0, 0, w, h);
      fxCtx.strokeStyle = '#E63B2E';
      fxCtx.lineWidth = 5;
      fxCtx.strokeRect(2.5, 2.5, w - 5, h - 5);
      const bw = Math.min(280, w * 0.64);
      const bh = 26;
      const bx = (w - bw) / 2;
      const by = h - 138;
      fxCtx.fillStyle = 'rgba(8, 6, 18, 0.92)';
      fxCtx.fillRect(bx, by, bw, bh);
      fxCtx.fillStyle = '#E63B2E';
      fxCtx.fillRect(bx + 3, by + 3, (bw - 6) * (state.stuckTimer / 3.0), bh - 6);
      fxCtx.fillStyle = '#FAF7F0';
      fxCtx.font = '700 12px "Hanken Grotesk", sans-serif';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.fillText(`Impact freeze ${state.stuckTimer.toFixed(1)}s`, w / 2, by + bh / 2);
      fxCtx.restore();
    }
  }

  /* =======================================================================
   * 11. REALM LOADING, PERFORMANCE TIER APPLICATION & MAIN PHYSICS STEP
   * ======================================================================= */
  function applyPerfProfile(prof) {
    state.perf = prof || state.perf;
    const isLite = Boolean(state.perf.isUltraLite);
    const tier = Number(state.perf.tier != null ? state.perf.tier : 2);
    const scale = isLite ? 0 : (tier === 1 ? 0.45 : (tier === 2 ? 0.78 : 1.0));

    r1StonesMesh.count = Math.round(R1_STONE_COUNT * scale);
    r1StonesMesh.visible = r1StonesMesh.count > 0;

    r2RaysGroup.visible = !isLite;
    r2BubblesMesh.count = Math.round(R2_BUBBLE_COUNT * scale);
    r2BubblesMesh.visible = r2BubblesMesh.count > 0;

    r3WindMesh.count = Math.round(R3_WIND_COUNT * scale);
    r3WindMesh.visible = r3WindMesh.count > 0;

    moteMesh.count = Math.round(MOTE_COUNT * scale);
    moteMesh.visible = (state.level >= 4) && moteMesh.count > 0;

    const shaderDetail = isLite ? 0.0 : (tier === 1 ? 0.65 : 1.0);
    r4DomeMat.uniforms.uDetailLevel.value = shaderDetail;
    r5DomeMat.uniforms.uDetailLevel.value = shaderDetail;

    audio.setQualityTier(tier);
    resizeAll();
  }

  function resizeAll() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const dpr = (state.perf && typeof state.perf.computeDpr === 'function')
      ? state.perf.computeDpr(w, h)
      : Math.min(window.devicePixelRatio || 1, 1.5);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    fxCanvas.width = Math.floor(w * dpr);
    fxCanvas.height = Math.floor(h * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loadRealm(levelNum, optsLoad = {}) {
    const lv = clamp(Math.round(Number(levelNum) || 1), 1, 5);
    const realm = EKJN_REALMS[lv - 1];
    state.level = lv;
    state.targetWords = realm.words;
    state.cruiseSpeed = realm.cruiseSpeed;
    state.forwardVel = realm.cruiseSpeed;
    state.surgeMult = 1.0;
    state.boosting = false;
    state.stuckTimer = 0;
    state.levelCompleteFrozen = false;
    state.wordsCollected = clamp(Number(optsLoad.wordsCollected || 0), 0, realm.words - 1);
    state.collectedWordIds = Array.isArray(optsLoad.collectedWordIds) ? optsLoad.collectedWordIds.slice(0, 150) : [];
    state.levelElapsedMs = Math.max(0, Number(optsLoad.levelElapsedMs || 0));
    state.wrongStreak = clamp(Number(optsLoad.wrongStreak || 0), 0, 2);
    state.strafeX = 0; state.strafeY = 0; state.vx = 0; state.vy = 0;
    state.escherRollRad = 0; state.targetEscherRollRad = 0; state.nextFlipTime = state.time + 8.5;
    state.haloGoodPulse = 0; state.haloBadPulse = 0; state.haloRadiusBias = 0;
    state.gateDist = 152;
    state.travelZ = 0;

    for (let i = 1; i <= 5; i++) realmGroups[i].visible = (i === lv);
    moteMesh.visible = (lv >= 4) && moteMesh.count > 0;
    obstacleGroup.visible = true;
    clearShockwavesAndShards();
    rebuildObstaclesForLevel(lv);

    scene.fog.density = lv === 1 ? 0.0085 : (lv === 2 ? 0.0055 : (lv === 3 ? 0.0042 : 0.0021));
    audio.setRealm(realm.audioRealm);
    audio.setWindLevel(lv === 3 ? 0.65 : 0);

    // L5 defaults to Synth Fractal (0.0); L1-L4 smoothly track word progress across Synth Fractal -> Acid Prism -> Calcutta Laser
    state.arcProgress = lv === 5 ? 0.0 : clamp(state.wordsCollected / realm.words, 0, 1);
    applyArcPalette(state.arcProgress);
    callbacks.onTelemetry(getTelemetrySnapshot());
  }

  const dummy = new THREE.Object3D();
  const _moteLook = new THREE.Vector3();

  function stepPhysics(dt) {
    state.time += dt;
    if (state.playing && !state.levelCompleteFrozen) {
      const dtMs = dt * 1000;
      state.totalElapsedMs += dtMs;
      state.levelElapsedMs += dtMs;
    }

    // Velocity integration
    if (state.stuckTimer > 0) {
      state.stuckTimer = Math.max(0, state.stuckTimer - dt);
      state.surgeMult += (1.0 - state.surgeMult) * Math.min(1, dt * 10);
      state.forwardVel = 0;
    } else {
      const targetSurge = state.boosting ? 25.0 : 1.0;
      const rate = targetSurge > state.surgeMult ? 6.5 : 4.2;
      state.surgeMult += (targetSurge - state.surgeMult) * Math.min(1, dt * rate);
      const targetVel = state.cruiseSpeed * (1.0 + (state.surgeMult - 1.0) * 0.28);
      state.forwardVel += (targetVel - state.forwardVel) * Math.min(1, dt * 7.5);
    }

    state.travelZ += state.forwardVel * dt;
    audio.setBoostLevel(clamp((state.surgeMult - 1.2) / 22.0, 0, 1));
    if (state.level === 3) {
      audio.setWindLevel(clamp(0.55 + (state.surgeMult - 1) * 0.03, 0.4, 1.0));
    }

    // Palette progression: L1-L4 auto-progress Synth Fractal -> Acid Prism -> Calcutta Laser; L5 stays Synth Fractal default
    if (state.level < 5) {
      const targetArc = clamp(state.wordsCollected / Math.max(1, state.targetWords), 0, 1);
      state.arcProgress += (targetArc - state.arcProgress) * Math.min(1, dt * 2.2);
      applyArcPalette(state.arcProgress);
    }

    // L5 Periodic Smooth Escher Horizon Inversions + Reactive Green/Red Halo Envelope
    if (state.level === 5) {
      if (state.playing && !state.reducedMotion && state.time >= state.nextFlipTime) {
        state.nextFlipTime = state.time + 8.5;
        state.targetEscherRollRad += (Math.random() < 0.5 ? 1 : -1) * (Math.PI * 0.5);
        state.warpPulse = 1.0;
      }
      state.escherRollRad += (state.targetEscherRollRad - state.escherRollRad) * Math.min(1, dt * 3.4);
      state.warpPulse = Math.max(0, state.warpPulse - dt * 1.15);
      state.haloGoodPulse = Math.max(0, state.haloGoodPulse - dt * 0.78);
      state.haloBadPulse = Math.max(0, state.haloBadPulse - dt * 0.68);
      const targetBias = state.haloGoodPulse * 0.115 - state.haloBadPulse * 0.068;
      state.haloRadiusBias += (targetBias - state.haloRadiusBias) * Math.min(1, dt * 10.5);
    }

    // 4-Way Strafe (screen-aligned on L5 Escher flips! 0.96 inertia locked)
    const rawInX = ((state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0)) + state.joyX;
    const rawInY = ((state.keys.up ? 1 : 0) - (state.keys.down ? 1 : 0)) + state.joyY;
    const inX = clamp(rawInX, -1, 1) * 32.0;
    const inY = clamp(rawInY, -1, 1) * 28.0;
    const rollRef = state.level === 5 ? state.escherRollRad : 0;
    const cR = Math.cos(rollRef);
    const sR = Math.sin(rollRef);
    const ax = inX * cR - inY * sR;
    const ay = inX * sR + inY * cR;

    const damping = Math.pow(state.strafeInertia, dt * 60);
    state.vx = state.vx * damping + ax * dt;
    state.vy = state.vy * damping + ay * dt;
    state.strafeX += state.vx * dt;
    state.strafeY += state.vy * dt;

    const maxRad = state.level === 1 ? 5.6 : 6.8;
    const rDist = Math.hypot(state.strafeX, state.strafeY);
    if (rDist > maxRad) {
      const nx = state.strafeX / rDist, ny = state.strafeY / rDist;
      state.strafeX = nx * maxRad; state.strafeY = ny * maxRad;
      state.vx -= nx * 4.8; state.vy -= ny * 4.8;
      state.wallScrape = Math.min(1, state.wallScrape + 0.35);
    } else {
      state.wallScrape = Math.max(0, state.wallScrape - dt * 3.2);
    }
    if (state.level === 3) state.strafeY = clamp(state.strafeY, -0.5, 6.4);

    // Camera Tracking + Auto-Banking (L4) + Smooth Escher Roll (L5)
    const cNow = realmCenter(state.level, state.travelZ);
    const cMid = realmCenter(state.level, state.travelZ + 18);
    if (state.level === 4) {
      const cAhead = realmCenter(4, state.travelZ + 36);
      const curv = (cAhead.x - cMid.x) - (cMid.x - cNow.x);
      const maxBank = 18 * (Math.PI / 180);
      const tBank = clamp(-curv * 0.085, -maxBank, maxBank);
      state.autoBankRad += (tBank - state.autoBankRad) * Math.min(1, dt * 4.2);
    } else {
      state.autoBankRad = 0;
    }

    const baseRoll = state.level === 5 ? state.escherRollRad : state.autoBankRad;
    state.bankAngle += ((baseRoll - clamp(rawInX, -1, 1) * 0.08) - state.bankAngle) * Math.min(1, dt * 8);
    state.pitchOffset += ((clamp(rawInY, -1, 1) * 0.06 + (state.boosting ? 0.024 : 0)) - state.pitchOffset) * Math.min(1, dt * 7);
    state.recoilKick = Math.max(0, state.recoilKick - dt * 3.8);

    const targetFov = 72 + Math.min(26, (state.surgeMult - 1) * 1.1) + state.warpPulse * 5.0;
    if (Math.abs(camera.fov - targetFov) > 0.06) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
    }

    const aimNX = state.aim.pointerActive ? (state.aim.x / Math.max(1, window.innerWidth) - 0.5) * 2 : 0;
    const aimNY = state.aim.pointerActive ? (state.aim.y / Math.max(1, window.innerHeight) - 0.5) * 2 : 0;
    camera.position.set(cNow.x + state.strafeX, cNow.y + state.strafeY, state.recoilKick * 0.65);
    camera.lookAt(
      cMid.x + state.strafeX * 0.35 + (aimNX * cR + aimNY * sR) * 1.6,
      cMid.y + state.strafeY * 0.35 + state.pitchOffset * 5.5 + (aimNX * sR - aimNY * cR) * 1.1,
      -18.0
    );
    camera.rotation.z += state.bankAngle;

    if (!state.aim.pointerActive) {
      state.aim.targetX = window.innerWidth * 0.5;
      state.aim.targetY = window.innerHeight * 0.5;
    }
    state.aim.x += (state.aim.targetX - state.aim.x) * Math.min(1, dt * 28);
    state.aim.y += (state.aim.targetY - state.aim.y) * Math.min(1, dt * 28);

    camLight.position.set(camera.position.x, camera.position.y, camera.position.z - 2.0);

    // Gate approach progression
    const progRatio = clamp(state.wordsCollected / Math.max(1, state.targetWords), 0, 1);
    const targetGateDist = 158 - progRatio * 106;
    state.gateDist += (targetGateDist - state.gateDist) * 0.08;
    state.gateHitPulse = Math.max(0, state.gateHitPulse - dt * 1.4);

    // Realm-specific environment updates
    if (state.level === 1) updateR1Shaft(dt);
    else if (state.level === 2) updateR2Underwater(dt);
    else if (state.level === 3) updateR3Land(dt);
    else if (state.level === 4) {
      r4Dome.position.copy(camera.position);
      r4DomeMat.uniforms.uTime.value = state.time;
      r4DomeMat.uniforms.uHelixPhase.value = state.travelZ * 0.0185;
      r4DomeMat.uniforms.uBoost.value = Math.min(1, (state.surgeMult - 1) / 24);
      const gc = realmCenter(4, state.travelZ + state.gateDist);
      r4Portal.position.set(gc.x, gc.y, -state.gateDist);
      r4Outer.rotation.z = state.time * 0.28;
      r4Inner.rotation.x = state.time * 0.45;
      r4Inner.rotation.z = -state.time * 0.54;
      for (const s of r4Sculptures) {
        let dz = s.worldZ - state.travelZ;
        if (dz < -14) { s.worldZ += 160; dz = s.worldZ - state.travelZ; }
        const sc = realmCenter(4, s.worldZ);
        s.mesh.position.set(sc.x + Math.cos(s.ang) * s.rad, sc.y + Math.sin(s.ang) * s.rad, -dz);
        s.mesh.rotation.y = s.phase + state.time * 0.14;
      }
    } else {
      r5Dome.position.copy(camera.position);
      r5DomeMat.uniforms.uTime.value = state.time;
      r5DomeMat.uniforms.uEscherRoll.value = state.escherRollRad;
      r5DomeMat.uniforms.uWarpPulse.value = state.warpPulse;
      r5DomeMat.uniforms.uBoost.value = Math.min(1, (state.surgeMult - 1) / 24);
      r5DomeMat.uniforms.uGateProx.value = progRatio;
      r5DomeMat.uniforms.uGatePulse.value = state.gateHitPulse;
      r5DomeMat.uniforms.uGoodPulse.value = state.haloGoodPulse;
      r5DomeMat.uniforms.uBadPulse.value = state.haloBadPulse;
      r5DomeMat.uniforms.uHaloRadBias.value = state.haloRadiusBias;
      for (const s of r5Sculptures) {
        let dz = s.worldZ - state.travelZ;
        if (dz < -14) { s.worldZ += 168; dz = s.worldZ - state.travelZ; }
        const sc = realmCenter(5, s.worldZ);
        s.mesh.position.set(sc.x + Math.cos(s.ang) * s.rad, sc.y + Math.sin(s.ang) * s.rad, -dz);
        s.mesh.rotation.set(Math.sin(state.time * 0.22 + s.phase) * 0.2, s.phase + state.time * 0.14, state.escherRollRad * 0.25);
      }
    }

    // Shared Silky Starlight Pearls (L4 & L5)
    if (moteMesh.visible) {
      const boostK = clamp((state.surgeMult - 1) / 24, 0, 1);
      const stretchZ = 1.4 + boostK * 18.0;
      const radS = 1.0 - boostK * 0.35;
      for (let i = 0; i < moteMesh.count; i++) {
        const m = motes[i];
        m.dz -= (m.spd * 9.0 + state.forwardVel * 0.5) * dt;
        if (m.dz < -4 || m.dz > 128) m.dz = 28 + Math.random() * 94;
        const c0 = realmCenter(state.level, state.travelZ + m.dz);
        const c1 = realmCenter(state.level, state.travelZ + m.dz + 6);
        dummy.position.set(c0.x + m.ox, c0.y + m.oy, -m.dz);
        _moteLook.set(c1.x + m.ox, c1.y + m.oy, -(m.dz + 6));
        dummy.lookAt(_moteLook);
        dummy.scale.set(radS, radS, m.len * stretchZ);
        dummy.updateMatrix();
        moteMesh.setMatrixAt(i, dummy.matrix);
      }
      moteMesh.instanceMatrix.needsUpdate = true;
    }

    // Obstacles & 100% Zero-Streaming Halt
    const prevLockedId = state.aim.lockedObstacleId;
    state.aim.lockedObstacleId = null;
    if (!state.levelCompleteFrozen) {
      const lockDist = state.boosting ? 62 : 44;
      for (const ob of obstacles) {
        let dz = ob.worldZ - state.travelZ;
        if (dz < -3) {
          recycleObstacle(ob);
          dz = ob.worldZ - state.travelZ;
        }
        // L5 1x Pre-Lock Lateral Shift (only ONCE, NEVER after reticle lock!)
        if (state.level === 5 && !ob.hasShifted && dz <= 44 && dz >= 30 && ob.id !== prevLockedId) {
          ob.hasShifted = true;
          ob.targetLocalX = clamp(ob.localX + (ob.localX > 0 ? -2.3 : 2.3), -4.3, 4.3);
          ob.shiftFlash = 1.0;
        }
        ob.localX += (ob.targetLocalX - ob.localX) * Math.min(1, dt * 8.5);
        ob.shiftFlash = Math.max(0, ob.shiftFlash - dt * 2.8);

        const ctr = realmCenter(state.level, ob.worldZ);
        const bobY = Math.sin(state.time * 2.0 + ob.phase) * 0.28;
        ob.mesh.position.set(ctr.x + ob.localX, ctr.y + ob.localY + bobY, -dz);
        ob.mesh.rotation.x += ob.rotSpeed.x * dt;
        ob.mesh.rotation.y += ob.rotSpeed.y * dt;

        // L5 3D Translucent Glass Mirage Double on Decoys
        const showMirage = state.level === 5 && !ob.word.isTrue && dz > 12.0 && !state.perf.isUltraLite;
        ob.mirageMesh.visible = showMirage;
        if (showMirage) {
          const offX = ob.mirageSide * (1.85 + Math.sin(state.time * 3.1 + ob.phase) * 0.42);
          ob.mirageMesh.position.set(ob.mesh.position.x + offX, ob.mesh.position.y + 0.22, ob.mesh.position.z - 0.6);
          ob.mirageMesh.rotation.copy(ob.mesh.rotation);
          mirageProjVec.copy(ob.mirageMesh.position).project(camera);
          ob.mirageScreenX = (mirageProjVec.x * 0.5 + 0.5) * window.innerWidth;
          ob.mirageScreenY = (-mirageProjVec.y * 0.5 + 0.5) * window.innerHeight;
        }

        ob.inRange = dz > 4.5 && dz < lockDist;

        // Physical Collision: Right word freezes 3.0s; untouched Wrong word passes harmlessly!
        if (state.playing && dz > 0.2 && dz < 2.2 && state.stuckTimer <= 0) {
          if (ob.mesh.position.distanceTo(camera.position) < ob.hitRadius + 0.75) {
            if (ob.word.isTrue) {
              triggerCollisionStuck(ob.word.bn);
            } else {
              callbacks.onStatus(`Decoy passed cleanly: ${ob.word.bn}`, false);
            }
            recycleObstacle(ob);
          }
        }

        projVec.copy(ob.mesh.position).project(camera);
        ob.visibleOnScreen = dz > 2.5 && dz < 78 && projVec.z < 1.0;
        ob.screenX = (projVec.x * 0.5 + 0.5) * window.innerWidth;
        ob.screenY = (-projVec.y * 0.5 + 0.5) * window.innerHeight;
        if (ob.visibleOnScreen) {
          measureObsidianGlassSticker(fxCtx, ob, dz, state.scriptMode, state.perf.isTouchMobile);
        }
      }
      const locked = pickTargetAtScreen(state.aim.x, state.aim.y);
      if (locked) state.aim.lockedObstacleId = locked.id;
    }

    // Homing Acoustic Beams + Echo Ripples
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      if (sw.phase === 'beam') {
        let hitOb = null;
        if (sw.targetId !== null) {
          const targetOb = obstacles.find((o) => o.id === sw.targetId);
          if (!targetOb || (targetOb.worldZ - state.travelZ) <= 0.5 || (sw.targetWordId && targetOb.word.id !== sw.targetWordId)) {
            sw.targetId = null;
            sw.ignoreNonTarget = true;
            sw.mesh.position.addScaledVector(sw.dir, sw.speed * dt);
          } else {
            _aimDir.copy(targetOb.mesh.position).sub(sw.mesh.position);
            const rem = _aimDir.length();
            const step = sw.speed * dt;
            if (rem <= Math.max(targetOb.hitRadius * 0.9, step * 1.15)) {
              sw.mesh.position.copy(targetOb.mesh.position);
              hitOb = targetOb;
            } else {
              sw.dir.copy(_aimDir).multiplyScalar(1 / Math.max(0.0001, rem));
              sw.mesh.position.addScaledVector(sw.dir, step);
              sw.mesh.lookAt(targetOb.mesh.position);
            }
          }
        } else {
          sw.mesh.position.addScaledVector(sw.dir, sw.speed * dt);
        }

        sw.worldZ = state.travelZ - sw.mesh.position.z;
        const progress = clamp((sw.worldZ - sw.startWorldZ) / sw.travelSpan, 0, 1);
        sw.mesh.scale.setScalar(1.0 + progress * 2.6);
        sw.mesh.rotation.z += dt * 7.5;
        sw.mesh.children.forEach((ch) => { ch.material.opacity = Math.max(0, 1 - progress); });
        if (sw.audioVoice && sw.audioVoice.update) sw.audioVoice.update(progress, 58, sw.panX);

        if (!hitOb && sw.targetId === null && !sw.ignoreNonTarget && !state.levelCompleteFrozen) {
          for (const ob of obstacles) {
            if (sw.mesh.position.distanceTo(ob.mesh.position) < ob.hitRadius * 0.95) {
              hitOb = ob;
              break;
            }
          }
        }

        if (hitOb) {
          const impactZ = hitOb.worldZ;
          const panX = sw.panX;
          if (sw.audioVoice && sw.audioVoice.finish) sw.audioVoice.finish(true);
          scene.remove(sw.mesh);
          sw.mesh.traverse((ch) => { if (ch.material && ch.material.dispose) ch.material.dispose(); });
          shockwaves.splice(i, 1);

          handleObstacleHit(hitOb, impactZ, panX);
          continue;
        }
        if (progress >= 1.0) {
          if (sw.audioVoice && sw.audioVoice.finish) sw.audioVoice.finish(false);
          scene.remove(sw.mesh);
          sw.mesh.traverse((ch) => { if (ch.material && ch.material.dispose) ch.material.dispose(); });
          shockwaves.splice(i, 1);
        }
      } else {
        sw.worldZ += sw.speed * dt;
        const progress = clamp((sw.worldZ - sw.startWorldZ) / sw.travelSpan, 0, 1);
        const dz = sw.worldZ - state.travelZ;
        const ctr = realmCenter(state.level, sw.worldZ);
        sw.mesh.position.set(ctr.x, ctr.y, -dz);
        sw.mesh.scale.setScalar(2.1 + progress * 10.8);
        sw.mesh.rotation.z -= dt * 4.5;
        sw.mesh.children.forEach((ch) => { ch.material.opacity = Math.max(0, (1 - progress) * 0.86); });
        if (sw.audioVoice && sw.audioVoice.update) sw.audioVoice.update(progress, 58, sw.panX);
        if (progress >= 1.0) {
          state.gateHitPulse = 1.0;
          if (sw.audioVoice && sw.audioVoice.finish) sw.audioVoice.finish(false);
          scene.remove(sw.mesh);
          sw.mesh.traverse((ch) => { if (ch.material && ch.material.dispose) ch.material.dispose(); });
          shockwaves.splice(i, 1);
        }
      }
    }

    // Debris shards
    for (let i = shards.length - 1; i >= 0; i--) {
      const sh = shards[i];
      sh.vx *= 0.96; sh.vy *= 0.96;
      sh.mesh.position.x += sh.vx * dt;
      sh.mesh.position.y += sh.vy * dt;
      sh.mesh.position.z += (sh.vz + state.forwardVel * 0.25) * dt;
      sh.mesh.rotation.x += sh.vrx * dt;
      sh.mesh.rotation.y += sh.vry * dt;
      sh.life -= dt;
      if (sh.life <= 0 || sh.mesh.position.z > 6) {
        scene.remove(sh.mesh);
        shards.splice(i, 1);
      }
    }
  }

  function handleObstacleHit(hitOb, impactZ, panX) {
    if (state.levelCompleteFrozen) return;
    const realm = EKJN_REALMS[state.level - 1];
    const word = hitOb.word;

    if (word.isTrue) {
      const prevCount = state.wordsCollected;
      explodeObstacle(hitOb, false);
      state.wordsCollected += 1;
      state.collectedWordIds.push(word.id);
      state.wrongStreak = 0;
      state.accurateStreak += 1;

      const wordPts = realm.baseWordPts + Math.min(180, state.accurateStreak * 15) + (state.surgeMult > 1.5 ? 60 : 0);
      state.rawWordScore += wordPts;
      state.score += wordPts;
      if (state.score > state.bestRunScore) state.bestRunScore = state.score;

      if (state.level === 5) {
        state.haloGoodPulse = 1.0;
        state.haloBadPulse = Math.max(0, state.haloBadPulse - 0.85);
      }

      const isComplete = state.wordsCollected >= state.targetWords;
      const voice = state.sfxEnabled ? audio.playLyricHit({
        streakIndex: prevCount, panX, isBreakthrough: isComplete || (state.wordsCollected % 5 === 0)
      }) : null;
      spawnEchoWave(impactZ, panX, voice, false);

      callbacks.onWordHit({ word, wordPts, snapshot: getTelemetrySnapshot() });

      if (isComplete) {
        // 100% ZERO-STREAMING HALT: immediately freeze clock & clear streaming words!
        state.levelCompleteFrozen = true;
        obstacleGroup.visible = false;
        clearShockwavesAndShards();
        const speedBonus = Math.max(150, Math.round((realm.words * 6500 - state.levelElapsedMs) * 0.04));
        state.score += speedBonus;
        if (state.score > state.bestRunScore) state.bestRunScore = state.score;
        if (state.level > state.highestLevelCleared) state.highestLevelCleared = state.level;
        callbacks.onLevelComplete({
          level: state.level,
          realm,
          speedBonus,
          snapshot: getTelemetrySnapshot()
        });
      }
    } else {
      explodeObstacle(hitOb, true);
      state.wrongStreak += 1;
      state.accurateStreak = 0;

      if (state.level === 5) {
        state.haloBadPulse = 1.0;
        state.haloGoodPulse = Math.max(0, state.haloGoodPulse - 0.85);
      }

      const isReset = state.wrongStreak >= 3;
      const voice = state.sfxEnabled ? audio.playWrongOrImpact({ isHardReset: isReset, panX }) : null;
      spawnEchoWave(impactZ, panX, voice, true);

      callbacks.onWrongHit({ word, wrongStreak: state.wrongStreak, isReset, snapshot: getTelemetrySnapshot() });

      if (isReset) {
        state.levelCompleteFrozen = true;
        obstacleGroup.visible = false;
        clearShockwavesAndShards();
        callbacks.onThreeStrikeReset({
          failedLevel: state.level,
          word,
          preservedBestScore: state.bestRunScore,
          snapshot: getTelemetrySnapshot()
        });
      } else if (state.wrongStreak === 2) {
        callbacks.onStatus(`Wrong lyric (${word.bn}) — Strike 2/3! One more resets to Level 1`, true);
      } else {
        callbacks.onStatus(`Wrong lyric (${word.bn}) — Strike 1/3`, true);
      }
    }
  }

  function getTelemetrySnapshot() {
    const realm = EKJN_REALMS[state.level - 1];
    return {
      level: state.level,
      realmName: realm.name,
      realmTitle: realm.title,
      highestLevelCleared: state.highestLevelCleared,
      wordsCollected: state.wordsCollected,
      targetWords: state.targetWords,
      collectedWordIds: state.collectedWordIds.slice(0, 150),
      wrongStreak: state.wrongStreak,
      accurateStreak: state.accurateStreak,
      score: Math.round(state.score),
      rawWordScore: Math.round(state.rawWordScore),
      bestRunScore: Math.round(state.bestRunScore),
      totalElapsedMs: Math.round(state.totalElapsedMs),
      levelElapsedMs: Math.round(state.levelElapsedMs),
      forwardVel: Math.round(state.forwardVel),
      surgeMult: Number(state.surgeMult.toFixed(1)),
      boosting: state.boosting,
      stuckTimer: Number(state.stuckTimer.toFixed(1)),
      scriptMode: state.scriptMode,
      playing: state.playing,
      paused: state.paused,
      levelCompleteFrozen: state.levelCompleteFrozen,
      glErr: state.glErrCount,
      contextLostCount: state.contextLostCount,
      tierName: state.perf.tierName,
      dpr: renderer.getPixelRatio()
    };
  }

  /* =======================================================================
   * 12. 14-FRAME PRE-LOAD CALIBRATION + ADAPTIVE FPS RENDER LOOP
   * ======================================================================= */
  async function runCalibrationWarmup() {
    state.calibDone = false;
    const totalWarmup = 14;
    const samples = [];
    for (let i = 0; i < totalWarmup; i++) {
      const t0 = performance.now();
      stepPhysics(1 / 60);
      renderer.render(scene, camera);
      const dtMs = performance.now() - t0;
      samples.push(dtMs);
      callbacks.onCalibProgress(Math.round(((i + 1) / totalWarmup) * 100), `Tuning 3D shaders (${i + 1}/${totalWarmup})…`);
      await new Promise((r) => requestAnimationFrame(r));
    }
    samples.sort((a, b) => a - b);
    const p90 = samples[Math.floor(samples.length * 0.9)] || 4;
    if (perfGov && p90 > 22 && perfGov.getTier() > 0) {
      perfGov.forceTier(Math.max(0, perfGov.getTier() - 1), 'preload_shader_p90_' + Math.round(p90) + 'ms');
    }
    applyPerfProfile(perfGov ? perfGov.getProfile() : state.perf);
    const gl = renderer.getContext();
    if (gl && typeof gl.getError === 'function' && gl.getError() !== gl.NO_ERROR) {
      state.glErrCount += 1;
    }
    state.calibDone = true;
    callbacks.onCalibDone(getTelemetrySnapshot());
  }

  let rafId = 0;
  let lastFrameMs = performance.now();
  let lastRenderMs = 0;
  let lastHudSyncMs = 0;

  function loop(nowMs) {
    rafId = requestAnimationFrame(loop);
    const deltaMs = nowMs - lastFrameMs;
    lastFrameMs = nowMs;

    if (!state.calibDone) return;

    // Respect older-device canvasFps budget (24fps LITE / 36fps BALANCED / 60fps HIGH-ULTRA)
    const minFrameGap = state.perf.canvasFps && state.perf.canvasFps < 55 ? (1000 / state.perf.canvasFps) * 0.92 : 0;
    if (minFrameGap > 0 && (nowMs - lastRenderMs) < minFrameGap) return;
    lastRenderMs = nowMs;

    if (state.paused || !state.playing) {
      renderer.render(scene, camera);
      renderOverlayFx();
      return;
    }
    if (state.hitstopTimer > 0) {
      state.hitstopTimer = Math.max(0, state.hitstopTimer - Math.min(0.05, deltaMs / 1000));
      renderer.render(scene, camera);
      renderOverlayFx();
      return;
    }

    const workStart = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
    stepPhysics(dt);
    renderer.render(scene, camera);
    renderOverlayFx();
    const workMs = performance.now() - workStart;

    if (perfGov) perfGov.recordFrame(workMs, deltaMs, nowMs);
    if (nowMs - lastHudSyncMs >= 75) {
      lastHudSyncMs = nowMs;
      callbacks.onTelemetry(getTelemetrySnapshot());
    }
  }

  if (perfGov && typeof perfGov.onTierChange === 'function') {
    perfGov.onTierChange((nextProf) => applyPerfProfile(nextProf));
  }

  // Pointer & Keyboard input bindings on WebGL canvas
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      state.aim.pointerActive = true;
      state.aim.targetX = e.clientX;
      state.aim.targetY = e.clientY;
    }
  });
  renderer.domElement.addEventListener('pointerleave', () => {
    state.aim.pointerActive = false;
  });
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!state.playing || state.paused || state.levelCompleteFrozen) return;
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      state.aim.pointerActive = true;
      state.aim.targetX = e.clientX; state.aim.targetY = e.clientY;
      state.aim.x = e.clientX; state.aim.y = e.clientY;
    } else {
      state.aim.pointerActive = false;
    }
    fireAtPoint(e.clientX, e.clientY);
  });

  window.addEventListener('resize', resizeAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.playing && !state.levelCompleteFrozen) {
      audio.stopAllTails();
    }
  });

  // Boot initial preview state (Layer 1 behind cover slate)
  applyPerfProfile(state.perf);
  loadRealm(1);
  rafId = requestAnimationFrame(loop);

  return {
    runCalibrationWarmup,
    startNewRun(startLevel = 1) {
      state.score = 0;
      state.rawWordScore = 0;
      state.totalElapsedMs = 0;
      state.accurateStreak = 0;
      state.wrongStreak = 0;
      state.playing = true;
      state.paused = false;
      loadRealm(startLevel);
      callbacks.onTelemetry(getTelemetrySnapshot());
    },
    resumeFromSnapshot(snap) {
      if (!snap || typeof snap !== 'object') {
        this.startNewRun(1);
        return;
      }
      state.score = Math.max(0, Number(snap.score || 0));
      state.rawWordScore = Math.max(0, Number(snap.raw_word_score || snap.score || 0));
      state.bestRunScore = Math.max(state.bestRunScore, state.score);
      state.highestLevelCleared = Math.max(0, Number(snap.highest_level_cleared || 0));
      state.totalElapsedMs = Math.max(0, Number(snap.elapsed_ms || 0));
      state.accurateStreak = Math.max(0, Number(snap.streak || 0));
      if (snap.script_mode) state.scriptMode = String(snap.script_mode);
      state.playing = true;
      state.paused = false;
      loadRealm(snap.level || 1, {
        wordsCollected: snap.collected_count || 0,
        collectedWordIds: snap.collected_word_ids || [],
        levelElapsedMs: 0,
        wrongStreak: 0
      });
      callbacks.onTelemetry(getTelemetrySnapshot());
    },
    enterNextLevel() {
      if (state.level >= 5) {
        this.startNewRun(1);
        return;
      }
      state.playing = true;
      state.paused = false;
      loadRealm(state.level + 1);
      callbacks.onTelemetry(getTelemetrySnapshot());
    },
    setPlaying(v) { state.playing = Boolean(v); },
    setPaused(v) {
      state.paused = Boolean(v);
      if (state.paused) audio.stopAllTails();
    },
    setBoost(v) { state.boosting = Boolean(v); },
    setKey(dir, v) { if (dir in state.keys) state.keys[dir] = Boolean(v); },
    setJoystick(jx, jy) { state.joyX = clamp(jx, -1, 1); state.joyY = clamp(jy, -1, 1); },
    setScriptMode(mode) {
      state.scriptMode = mode;
      callbacks.onTelemetry(getTelemetrySnapshot());
    },
    setSfxEnabled(v) {
      state.sfxEnabled = Boolean(v);
      audio.setMuted(!state.sfxEnabled);
    },
    setHighContrast(v) { state.isHighContrast = Boolean(v); },
    setBestRunScore(sc) { state.bestRunScore = Math.max(state.bestRunScore, Math.round(Number(sc) || 0)); },
    fireBestTarget,
    resizeAll,
    getTelemetry: getTelemetrySnapshot,
    runOfflineAudioAudit: (r) => runOfflineAudioAudit(r || EKJN_REALMS[state.level - 1].audioRealm),
    // QA Bridge helpers for automated desktop & mobile verification
    qaJumpToLevel(lv, words = 0) {
      state.playing = true;
      state.paused = false;
      loadRealm(lv, { wordsCollected: words });
      stepPhysics(0.016);
      renderer.render(scene, camera);
      renderOverlayFx();
      return getTelemetrySnapshot();
    },
    qaCollectNextTrueWord() {
      if (state.levelCompleteFrozen) return null;
      const target = obstacles.find((o) => o.word && o.word.isTrue) || obstacles[0];
      if (!target) return null;
      target.word = EKJN_TRUE_LYRICS[state.wordsCollected % EKJN_TRUE_LYRICS.length];
      handleObstacleHit(target, target.worldZ, 0);
      stepPhysics(0.016);
      renderer.render(scene, camera);
      renderOverlayFx();
      return getTelemetrySnapshot();
    },
    qaHitWrongWord() {
      if (state.levelCompleteFrozen) return null;
      const target = obstacles.find((o) => o.word && !o.word.isTrue) || obstacles[0];
      if (!target) return null;
      target.word = EKJN_DECOY_LYRICS[0];
      handleObstacleHit(target, target.worldZ, 0);
      stepPhysics(0.016);
      renderer.render(scene, camera);
      renderOverlayFx();
      return getTelemetrySnapshot();
    },
    qaForceHaloPulse(kind) {
      if (kind === 'good') {
        state.haloGoodPulse = 1.0; state.haloBadPulse = 0; state.haloRadiusBias = 0.115;
      } else {
        state.haloGoodPulse = 0; state.haloBadPulse = 1.0; state.haloRadiusBias = -0.068;
      }
      stepPhysics(0.016);
      renderer.render(scene, camera);
      renderOverlayFx();
      return { haloGoodPulse: state.haloGoodPulse, haloBadPulse: state.haloBadPulse, haloRadiusBias: state.haloRadiusBias };
    },
    destroy() {
      cancelAnimationFrame(rafId);
      audio.stopAllTails();
      renderer.dispose();
    }
  };
}
