/* #ABHIKISM Shared Certificate Exporter v1.0.0
 * Fixes iOS Safari multi-MB data: URI download silence and enables native
 * "Save to Photos / Share" via Web Share API Level 2 (navigator.share files),
 * reliable Blob URL downloads for Files/Desktop, and long-pressable <img> sync.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const mirrorBlobUrls = new WeakMap();
  const cachedCanvasBlobs = new WeakMap();

  function invalidateCanvasCache(canvas) {
    if (canvas) cachedCanvasBlobs.delete(canvas);
  }

  function getCachedOrFreshBlob(canvas) {
    const cached = canvas && cachedCanvasBlobs.get(canvas);
    if (cached && cached.size > 0) return Promise.resolve(cached);
    return canvasToPngBlob(canvas).then(function (blob) {
      if (canvas && blob && blob.size > 0) cachedCanvasBlobs.set(canvas, blob);
      return blob;
    });
  }

  function canvasToPngBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (!canvas) {
        reject(new Error('Missing certificate canvas'));
        return;
      }
      if (typeof canvas.toBlob === 'function') {
        try {
          canvas.toBlob(function (blob) {
            if (blob && blob.size > 0) {
              resolve(blob);
              return;
            }
            try {
              const dataUrl = canvas.toDataURL('image/png');
              resolve(dataUrlToBlob(dataUrl));
            } catch (err) {
              reject(err);
            }
          }, 'image/png');
          return;
        } catch (_) {}
      }
      try {
        resolve(dataUrlToBlob(canvas.toDataURL('image/png')));
      } catch (err) {
        reject(err);
      }
    });
  }

  function dataUrlToBlob(dataUrl) {
    const parts = String(dataUrl || '').split(',');
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const bin = atob(parts[1] || '');
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  function canShareImageFile() {
    try {
      if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof File === 'undefined') {
        return false;
      }
      if (typeof navigator.canShare === 'function') {
        const probe = new File([new Uint8Array([137, 80, 78, 71])], 'probe.png', { type: 'image/png' });
        return Boolean(navigator.canShare({ files: [probe] }));
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function isTouchMobileDevice() {
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    return Boolean(
      (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      /iPhone|iPad|iPod|Android|Mobile/i.test(ua)
    );
  }

  async function downloadPngFile(canvas, filename) {
    const syncBlob = canvas && cachedCanvasBlobs.get(canvas);
    const blob = (syncBlob && syncBlob.size > 0) ? syncBlob : await getCachedOrFreshBlob(canvas);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'ABHIKISM_Certificate_9x16.png';
    a.rel = 'noopener';
    a.style.position = 'fixed';
    a.style.left = '-9999px';
    a.style.opacity = '0';
    document.body.appendChild(a);
    a.click();
    // Keep anchor & Blob URL alive long enough for iOS Safari & Chrome download managers
    setTimeout(function () {
      try { if (a.parentNode) a.parentNode.removeChild(a); } catch (_) {}
    }, 1500);
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, 60000);
    return { method: 'blob_download', bytes: blob.size, filename: a.download };
  }

  async function saveOrSharePhoto(canvas, opts) {
    const cfg = opts || {};
    const filename = cfg.filename || 'ABHIKISM_Certificate_9x16.png';
    const title = cfg.title || '#ABHIKISM Collector Certificate';
    const text = cfg.text || '';
    // Use pre-cached PNG Blob synchronously when available so iOS Safari never loses user activation!
    const syncBlob = canvas && cachedCanvasBlobs.get(canvas);
    const blob = (syncBlob && syncBlob.size > 0) ? syncBlob : await getCachedOrFreshBlob(canvas);

    if (canShareImageFile()) {
      const file = new File([blob], filename, { type: 'image/png' });
      try {
        await navigator.share({ files: [file], title: title, text: text });
        return { method: 'web_share_photos', bytes: blob.size, filename: filename };
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return { method: 'share_cancelled', bytes: blob.size, filename: filename };
        }
        // Fall through cleanly to Blob download if Share Sheet rejects
      }
    }
    return downloadPngFile(canvas, filename);
  }

  // Sync rendered canvas to a real <img> element so iOS Safari users can ALSO long-press -> "Save to Photos"
  function syncLongPressPreview(canvas, imgEl) {
    if (!canvas) return Promise.resolve(false);
    invalidateCanvasCache(canvas);
    return canvasToPngBlob(canvas).then(function (blob) {
      cachedCanvasBlobs.set(canvas, blob);
      if (!imgEl) return true;
      const prev = mirrorBlobUrls.get(imgEl);
      const nextUrl = URL.createObjectURL(blob);
      imgEl.src = nextUrl;
      imgEl.style.display = 'block';
      mirrorBlobUrls.set(imgEl, nextUrl);
      if (prev) {
        setTimeout(function () {
          try { URL.revokeObjectURL(prev); } catch (_) {}
        }, 5000);
      }
      return true;
    }).catch(function () {
      return false;
    });
  }

  root.ABHIKISM_CERT_EXPORT = {
    version: VERSION,
    canvasToPngBlob: canvasToPngBlob,
    invalidateCanvasCache: invalidateCanvasCache,
    canShareImageFile: canShareImageFile,
    isTouchMobileDevice: isTouchMobileDevice,
    downloadPngFile: downloadPngFile,
    saveOrSharePhoto: saveOrSharePhoto,
    syncLongPressPreview: syncLongPressPreview
  };
})(typeof window !== 'undefined' ? window : globalThis);
