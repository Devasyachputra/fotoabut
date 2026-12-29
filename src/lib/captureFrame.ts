import { DEFAULT_SLOT_TRANSFORM } from '../state/useSessionStore';
import type { CapturedShot } from '../types/photobooth';
import { applyCanvasFilter } from './pixelFilters';

export interface CaptureSourceOptions {
  source: HTMLVideoElement | HTMLImageElement;
  filterId: string;
  intensity: number;
  isMirrored: boolean;
  /** Target aspect ratio (width / height) matching live viewport, default 4/3 landscape */
  targetAspect?: number;
  /** Max output long-edge resolution in pixels, default 1280 */
  maxDimension?: number;
  /** Animation timestamp so animated filters (wavy, glitch, sparkle) match the exact moment */
  timeSec?: number;
}

function getSourceDimensions(source: HTMLVideoElement | HTMLImageElement): {
  width: number;
  height: number;
} {
  if (source instanceof HTMLVideoElement) {
    return {
      width: source.videoWidth || 1280,
      height: source.videoHeight || 960,
    };
  }
  return {
    width: source.naturalWidth || source.width || 1280,
    height: source.naturalHeight || source.height || 960,
  };
}

/**
 * Draws a video or image element into a target rect using CSS `object-fit: cover` crop math.
 */
export function drawSourceCover(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement,
  destWidth: number,
  destHeight: number,
  isMirrored: boolean
): void {
  const { width: srcW, height: srcH } = getSourceDimensions(source);
  if (srcW <= 0 || srcH <= 0) return;

  const srcAspect = srcW / srcH;
  const destAspect = destWidth / destHeight;

  let cropW = srcW;
  let cropH = srcH;
  let cropX = 0;
  let cropY = 0;

  if (srcAspect > destAspect) {
    // Source is wider than target -> crop left & right evenly
    cropW = srcH * destAspect;
    cropX = (srcW - cropW) * 0.5;
  } else {
    // Source is taller than target -> crop top & bottom evenly
    cropH = srcW / destAspect;
    cropY = (srcH - cropH) * 0.5;
  }

  ctx.save();
  if (isMirrored) {
    ctx.translate(destWidth, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, destWidth, destHeight);
  ctx.restore();
}

function createShotId(): string {
  return `shot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Captures a high-resolution photo from active Camera video or Gallery Stage preview image,
 * applying mirror transform and the exact active pixel filter at full resolution.
 */
export function captureViewportFrame(options: CaptureSourceOptions): CapturedShot {
  const {
    source,
    filterId,
    intensity,
    isMirrored,
    targetAspect = 4 / 3,
    maxDimension = 1280,
    timeSec = performance.now() / 1000,
  } = options;

  const { width: rawW, height: rawH } = getSourceDimensions(source);
  const longestRaw = Math.max(rawW, rawH, 960);

  let targetWidth: number;
  let targetHeight: number;
  if (targetAspect >= 1) {
    targetWidth = Math.min(maxDimension, Math.max(960, longestRaw));
    targetHeight = Math.round(targetWidth / targetAspect);
  } else {
    targetHeight = Math.min(maxDimension, Math.max(960, longestRaw));
    targetWidth = Math.round(targetHeight * targetAspect);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context tidak tersedia.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  drawSourceCover(ctx, source, targetWidth, targetHeight, isMirrored);

  applyCanvasFilter(ctx, targetWidth, targetHeight, {
    filterId,
    intensity,
    timeSec,
  });

  const dataUrl = canvas.toDataURL('image/jpeg', 0.93);

  return {
    id: createShotId(),
    dataUrl,
    filterId,
    transform: { ...DEFAULT_SLOT_TRANSFORM },
  };
}

export function loadImageElementFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Gagal memuat gambar: ${file.name}`));
    };
    img.src = objectUrl;
  });
}

/**
 * Converts a Gallery image file directly into a high-resolution CapturedShot,
 * optionally applying the currently active filter & intensity while preserving image aspect ratio
 * (so users can still pan/zoom freely in Card Studio later).
 */
export async function processGalleryFileToShot(
  file: File,
  options: {
    filterId: string;
    intensity: number;
    applyActiveFilter?: boolean;
    maxDimension?: number;
  }
): Promise<CapturedShot> {
  const img = await loadImageElementFromFile(file);
  const maxDim = options.maxDimension ?? 1440;

  const srcW = img.naturalWidth || 1080;
  const srcH = img.naturalHeight || 1440;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));

  const targetW = Math.max(64, Math.round(srcW * scale));
  const targetH = Math.max(64, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context tidak tersedia.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const effectiveFilter =
    options.applyActiveFilter === false ? 'normal' : options.filterId;

  if (effectiveFilter !== 'normal') {
    applyCanvasFilter(ctx, targetW, targetH, {
      filterId: effectiveFilter,
      intensity: options.intensity,
      timeSec: 0.5,
    });
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.93);

  return {
    id: createShotId(),
    dataUrl,
    filterId: effectiveFilter,
    transform: { ...DEFAULT_SLOT_TRANSFORM },
  };
}
