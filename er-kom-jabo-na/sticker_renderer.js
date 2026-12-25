/* =========================================================================
 * SHARED OPTION A STICKER RENDERER — SMOKED OBSIDIAN GLASS PILL (v2.0)
 * Production Edition for Er Kom Jabo Na: Five Realms of Sound (#abhikism)
 * Supports scriptMode: 'bilingual' | 'bn' | 'rom'
 * Zero color giveaway between right & wrong real stickers!
 * ========================================================================= */

export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function measureObsidianGlassSticker(ctx, ob, dz, scriptMode = 'bilingual', isTouchMobile = false) {
  const safeDz = Math.max(3, dz);
  const mobileBoost = isTouchMobile ? 1.12 : 1.0;
  const scale = Math.max(0.62, Math.min(1.28, (22 / safeDz) * mobileBoost));
  const mode = scriptMode || 'bilingual';

  const fontSize = Math.round((mode === 'rom' ? 16 : 19) * scale);
  const romSize = Math.round((mode === 'rom' ? 16 : 10) * scale);

  let primaryW = 0;
  let secondaryW = 0;
  if (mode === 'bn') {
    ctx.font = `600 ${fontSize}px "Alkatra", "Noto Serif Bengali", serif`;
    primaryW = ctx.measureText(ob.word.bn).width;
  } else if (mode === 'rom') {
    ctx.font = `700 ${romSize}px "Hanken Grotesk", sans-serif`;
    primaryW = ctx.measureText(ob.word.rom).width;
  } else {
    ctx.font = `600 ${fontSize}px "Alkatra", "Noto Serif Bengali", serif`;
    primaryW = ctx.measureText(ob.word.bn).width;
    ctx.font = `700 ${romSize}px "Hanken Grotesk", sans-serif`;
    secondaryW = ctx.measureText(ob.word.rom).width;
  }

  const padX = Math.max(14, fontSize * 0.72);
  const padTop = Math.max(11, fontSize * 0.54);
  const padBot = Math.max(8, fontSize * 0.36);
  const bnH = fontSize * 1.48; // Generous Bengali matra & chandrabindu headroom
  const boxW = Math.max(Math.max(primaryW, secondaryW) + padX * 2, isTouchMobile ? 96 : 86);
  const boxH = mode === 'bilingual'
    ? (padTop + bnH + romSize * 1.24 + padBot)
    : (padTop + bnH + padBot);

  ob.fontSize = fontSize;
  ob.romSize = romSize;
  ob.padTop = padTop;
  ob.padBot = padBot;
  ob.bnH = bnH;
  ob.boxW = boxW;
  ob.boxH = boxH;
  ob.scriptMode = mode;
}

export function drawMirageGlassGhost(ctx, ob, overlayColors, alpha) {
  if (alpha <= 0.01) return;
  const radius = Math.max(10, Math.min(16, ob.boxH * 0.28));
  const mode = ob.scriptMode || 'bilingual';
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ob.mirageScreenX, ob.mirageScreenY);
  ctx.rotate(-ob.tilt);
  roundRectPath(ctx, -ob.boxW / 2, -ob.boxH / 2, ob.boxW, ob.boxH, radius);
  ctx.strokeStyle = overlayColors.cssSecondary;
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#FAF7F0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (mode === 'rom') {
    ctx.font = `700 ${ob.romSize}px "Hanken Grotesk", sans-serif`;
    ctx.fillText(ob.word.rom, 0, 0);
  } else {
    ctx.font = `600 ${ob.fontSize}px "Alkatra", "Noto Serif Bengali", serif`;
    ctx.fillText(ob.word.bn, 0, mode === 'bilingual' ? (-ob.boxH / 2 + ob.padTop + ob.bnH * 0.50) : 0);
  }
  ctx.restore();
}

export function drawObsidianGlassSticker(ctx, ob, overlayColors, opts = {}) {
  const isLocked = Boolean(opts.isLocked);
  const isLite = Boolean(opts.isLite);
  const isHighContrast = Boolean(opts.isHighContrast);
  const mode = ob.scriptMode || opts.scriptMode || 'bilingual';
  const radius = Math.max(10, Math.min(16, ob.boxH * 0.28));
  const halfW = ob.boxW * 0.5;
  const halfH = ob.boxH * 0.5;

  ctx.save();
  ctx.translate(ob.screenX, ob.screenY);
  ctx.rotate(ob.tilt);

  // 1. Smoked obsidian glass capsule body + soft Fresnel ambient glow (shadowBlur skipped on LITE)
  ctx.save();
  if (!isLite) {
    ctx.shadowColor = isLocked ? overlayColors.cssPrimary : overlayColors.cssTertiary;
    ctx.shadowBlur = isLocked ? 22 : (ob.inRange ? 13 : 8);
  }
  roundRectPath(ctx, -halfW, -halfH, ob.boxW, ob.boxH, radius);
  if (isHighContrast) {
    ctx.fillStyle = 'rgba(4, 3, 10, 0.96)';
  } else {
    const fillGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
    fillGrad.addColorStop(0, 'rgba(14, 10, 30, 0.87)');
    fillGrad.addColorStop(1, 'rgba(5, 4, 14, 0.93)');
    ctx.fillStyle = fillGrad;
  }
  ctx.fill();
  ctx.restore();

  // 2. Subtle inner top glass specular reflection
  if (!isLite && !isHighContrast) {
    ctx.save();
    roundRectPath(ctx, -halfW + 1, -halfH + 1, ob.boxW - 2, ob.boxH * 0.44, Math.max(8, radius - 1));
    const gloss = ctx.createLinearGradient(0, -halfH, 0, 0);
    gloss.addColorStop(0, 'rgba(255, 255, 255, 0.09)');
    gloss.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = gloss;
    ctx.fill();
    ctx.restore();
  }

  // 3. Dual-tone theme-synced Fresnel border (ZERO right/wrong color giveaway!)
  roundRectPath(ctx, -halfW, -halfH, ob.boxW, ob.boxH, radius);
  if (isHighContrast) {
    ctx.strokeStyle = isLocked ? '#EEFD7C' : '#FAF7F0';
    ctx.lineWidth = isLocked ? 3.0 : 2.0;
  } else {
    const borderGrad = ctx.createLinearGradient(-halfW, -halfH, halfW, halfH);
    borderGrad.addColorStop(0, isLocked ? overlayColors.cssPrimary : overlayColors.cssSecondary);
    borderGrad.addColorStop(0.5, isLocked ? overlayColors.cssSecondary : overlayColors.cssTertiary);
    borderGrad.addColorStop(1, overlayColors.cssPrimary);
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = isLocked ? 2.6 : (ob.inRange ? 1.8 : 1.25);
  }
  ctx.stroke();

  // 4. Crisp warm-ivory Bengali / Romanized typography with generous matra headroom
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  if (!isLite) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 4;
  }
  ctx.fillStyle = '#FAF7F0';
  if (mode === 'bn') {
    ctx.font = `600 ${ob.fontSize}px "Alkatra", "Noto Serif Bengali", serif`;
    ctx.fillText(ob.word.bn, 0, 1);
  } else if (mode === 'rom') {
    ctx.font = `700 ${ob.romSize}px "Hanken Grotesk", sans-serif`;
    ctx.fillText(ob.word.rom, 0, 0);
  } else {
    ctx.font = `600 ${ob.fontSize}px "Alkatra", "Noto Serif Bengali", serif`;
    ctx.fillText(ob.word.bn, 0, -halfH + ob.padTop + ob.bnH * 0.50);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = isHighContrast
      ? '#EEFD7C'
      : (isLocked ? overlayColors.cssSecondary : 'rgba(232, 230, 244, 0.76)');
    ctx.font = `700 ${ob.romSize}px "Hanken Grotesk", sans-serif`;
    ctx.fillText(ob.word.rom, 0, halfH - ob.padBot - ob.romSize * 0.42);
  }
  ctx.restore();

  // 5. Floating rounded # lock badge above top edge when reticle-locked
  if (isLocked) {
    const bw = 28;
    const bh = 16;
    roundRectPath(ctx, -bw / 2, -halfH - 11, bw, bh, 8);
    ctx.fillStyle = isHighContrast ? '#EEFD7C' : overlayColors.cssPrimary;
    ctx.fill();
    ctx.fillStyle = '#070512';
    ctx.font = '700 11px "Antonio", sans-serif';
    ctx.fillText('#', 0, -halfH - 3);
  }

  ctx.restore();
}
