/**
 * Fast client-side image preloading & upload optimization utilities.
 * Keeps Hero, Footer Hero, and Admin studio image switches instant even on mobile networks.
 */

const preloadedUrls = new Set<string>();

/**
 * Eagerly warms the browser image cache (and decodes off the main thread when supported)
 * so switching Hero / Footer modes or scrolling reveals images instantaneously.
 */
export function preloadImageUrls(urls: Array<string | undefined | null>, highPriority = false): void {
  if (typeof window === 'undefined') return;
  for (const raw of urls) {
    const url = typeof raw === 'string' ? raw.trim() : '';
    if (!url || url.startsWith('data:') || preloadedUrls.has(url)) continue;
    preloadedUrls.add(url);

    if (highPriority && typeof document !== 'undefined') {
      const existing = document.head.querySelector(`link[rel="preload"][href="${CSS.escape(url)}"]`);
      if (!existing) {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = url;
        document.head.appendChild(link);
      }
    }

    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.src = url;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {
        // Ignore decode errors for aborted or unsupported assets
      });
    }
  }
}

/**
 * Compresses large uploaded JPG/PNG/WebP photos client-side into lightweight WebP (or JPEG fallback)
 * before uploading to Supabase Storage so custom Admin images load ~8x faster on phones.
 */
export async function optimizeImageFileForWeb(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<{ file: File; mimeType: string }> {
  const mime = (file.type || '').toLowerCase();
  // Preserve GIF animations, AVIF, or already tiny images (< 140 KB)
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    mime === 'image/gif' ||
    mime === 'image/avif' ||
    file.size <= 140 * 1024
  ) {
    return { file, mimeType: mime || 'image/jpeg' };
  }

  const maxDim = options?.maxDimension ?? 1600;
  const quality = options?.quality ?? 0.82;

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        URL.revokeObjectURL(objectUrl);
        let targetW = img.naturalWidth || img.width;
        let targetH = img.naturalHeight || img.height;
        if (!targetW || !targetH) {
          resolve({ file, mimeType: mime || 'image/jpeg' });
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(targetW, targetH));
        targetW = Math.max(1, Math.round(targetW * scale));
        targetH = Math.max(1, Math.round(targetH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ file, mimeType: mime || 'image/jpeg' });
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const preferredMime = 'image/webp';
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size * 0.95) {
              // Keep original if compression didn't meaningfully shrink it
              resolve({ file, mimeType: mime || 'image/jpeg' });
              return;
            }
            const outMime = blob.type || preferredMime;
            const ext = outMime === 'image/webp' ? '.webp' : '.jpg';
            const baseName = file.name.replace(/\.[^/.]+$/, '') || 'image';
            const optimized = new File([blob], `${baseName}${ext}`, {
              type: outMime,
              lastModified: Date.now(),
            });
            resolve({ file: optimized, mimeType: outMime });
          },
          preferredMime,
          quality
        );
      } catch {
        resolve({ file, mimeType: mime || 'image/jpeg' });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ file, mimeType: mime || 'image/jpeg' });
    };
    img.src = objectUrl;
  });
}
