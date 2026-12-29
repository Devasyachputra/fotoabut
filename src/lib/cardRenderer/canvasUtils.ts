import { RARITY_META, getFontOption } from '../../config/fonts';
import { getTemplateMeta } from '../../config/cardTemplates';
import type {
  CardCustomization,
  CapturedShot,
  RarityTier,
  SlotTransform,
} from '../../types/photobooth';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1620;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ResolvedCardTheme {
  bg: string;
  accent: string;
  text: string;
  primaryFont: string;
  displayFont: string;
}

export interface TemplateRenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  card: CardCustomization;
  rarity: RarityTier;
  shots: CapturedShot[];
  images: Array<HTMLImageElement | null>;
  slotCount: number;
  theme: ResolvedCardTheme;
}

// Memory-bounded image cache so real-time Canvas edits don't re-decode base64 images
const imageCache = new Map<string, HTMLImageElement>();

export async function loadImageCached(dataUrl: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(dataUrl);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (imageCache.size > 36) {
        const oldestKey = imageCache.keys().next().value;
        if (oldestKey) imageCache.delete(oldestKey);
      }
      imageCache.set(dataUrl, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error('Gagal memuat data gambar slot'));
    img.src = dataUrl;
  });
}

let fontsReadyResolved = false;

export async function ensureFontsLoaded(): Promise<void> {
  if (fontsReadyResolved) return;
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
      fontsReadyResolved = true;
    } catch {
      // Ignore font loading fallback
    }
  }
}

export function resolveCardTheme(card: CardCustomization): ResolvedCardTheme {
  const tpl = getTemplateMeta(card.templateId);
  const fontOpt = getFontOption(card.fontId);
  return {
    bg: card.colors.background ?? tpl.defaultColors.background,
    accent: card.colors.accent ?? tpl.defaultColors.accent,
    text: card.colors.text ?? tpl.defaultColors.text,
    primaryFont: fontOpt.canvasFamily,
    displayFont: fontOpt.displayCanvasFamily ?? fontOpt.canvasFamily,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(28, 27, 25, ${alpha})`;
}

export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, w * 0.5, h * 0.5));
  ctx.beginPath();
  if (r <= 0.5) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Draws a photo inside `rect` with `object-fit: cover` behavior plus user zoom (1..2),
 * pan offsetX/offsetY (-100..100%), and horizontal flip, without ever exposing empty margins.
 */
export function drawImageCoverWithTransform(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  rect: Rect,
  transform: SlotTransform,
  slotIndex: number,
  theme: ResolvedCardTheme,
  radius: number = 0
): void {
  ctx.save();
  roundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.clip();

  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    // Stylish studio placeholder when slot has no photo yet
    const grad = ctx.createLinearGradient(
      rect.x,
      rect.y,
      rect.x + rect.w,
      rect.y + rect.h
    );
    grad.addColorStop(0, hexToRgba(theme.accent, 0.16));
    grad.addColorStop(1, hexToRgba(theme.text, 0.07));
    ctx.fillStyle = grad;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    ctx.fillStyle = hexToRgba(theme.text, 0.45);
    ctx.font = `700 ${Math.round(Math.min(rect.w, rect.h) * 0.14)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `SLOT 0${slotIndex + 1}`,
      rect.x + rect.w * 0.5,
      rect.y + rect.h * 0.5
    );
    ctx.restore();
    return;
  }

  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;
  const zoom = Math.max(1, Math.min(2.5, transform.zoom || 1));

  // Base scale to cover rect completely, multiplied by zoom
  const coverScale = Math.max(rect.w / srcW, rect.h / srcH) * zoom;
  const drawW = srcW * coverScale;
  const drawH = srcH * coverScale;

  // Maximum available overflow margin on each side so panning never shows blank background
  const maxPanX = Math.max(0, (drawW - rect.w) * 0.5);
  const maxPanY = Math.max(0, (drawH - rect.h) * 0.5);

  const normOffsetX = Math.max(-1, Math.min(1, (transform.offsetX || 0) / 100));
  const normOffsetY = Math.max(-1, Math.min(1, (transform.offsetY || 0) / 100));

  const panX = normOffsetX * maxPanX;
  const panY = normOffsetY * maxPanY;

  const centerX = rect.x + rect.w * 0.5;
  const centerY = rect.y + rect.h * 0.5;

  ctx.translate(centerX + panX, centerY + panY);
  if (transform.flipX) {
    ctx.scale(-1, 1);
  }

  ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
  ctx.restore();
}

/**
 * Computes balanced 4:3 landscape photo slot rectangles inside `area` for 1, 2, 3, or 4 shots.
 * Mathematically locks every slot's aspect ratio to ~4:3 - 3:2 landscape (1.30 - 1.40)
 * so landscape camera shots never get squished into flat ribbons or cropped into skinny portraits.
 */
export function computeSlotRects(
  area: Rect,
  slotCount: number,
  gap: number,
  mode: 'strip' | 'grid' | 'hero' = 'grid'
): Rect[] {
  const count = Math.max(1, Math.min(4, slotCount));
  const TARGET_ASPECT = 4 / 3;

  if (count === 1) {
    const w = Math.min(area.w, area.h * 1.38);
    const h = Math.min(area.h, w / TARGET_ASPECT);
    return [
      {
        x: Math.round(area.x + (area.w - w) * 0.5),
        y: Math.round(area.y + (area.h - h) * 0.5),
        w: Math.round(w),
        h: Math.round(h),
      },
    ];
  }

  // Vertical stack of landscape 4:3 frames (used for 2 shots, or 3/4 shots in 'strip' mode)
  if (mode === 'strip' || count === 2) {
    const totalGap = gap * (count - 1);
    const maxItemH = (area.h - totalGap) / count;
    const idealW = maxItemH * 1.36;

    if (idealW <= area.w) {
      const itemH = maxItemH;
      const itemW = Math.min(area.w, itemH * 1.38);
      const startX = area.x + (area.w - itemW) * 0.5;
      return Array.from({ length: count }).map((_, i) => ({
        x: Math.round(startX),
        y: Math.round(area.y + i * (itemH + gap)),
        w: Math.round(itemW),
        h: Math.round(itemH),
      }));
    }

    // Width is limiting -> lock height to 4:3 of area.w and center stack vertically
    const itemW = area.w;
    const itemH = itemW / TARGET_ASPECT;
    const stackH = itemH * count + totalGap;
    const startY = area.y + (area.h - stackH) * 0.5;
    return Array.from({ length: count }).map((_, i) => ({
      x: Math.round(area.x),
      y: Math.round(startY + i * (itemH + gap)),
      w: Math.round(itemW),
      h: Math.round(itemH),
    }));
  }

  // 3 Photos in Editorial 'hero' mode: 1 large 4:3 hero on top + 2 side-by-side 4:3 below
  if (count === 3 && mode === 'hero') {
    const baseW = area.w;
    const baseTopH = baseW / 1.37;
    const baseBotW = (baseW - gap) * 0.5;
    const baseBotH = baseBotW / TARGET_ASPECT;
    const totalIdealH = baseTopH + gap + baseBotH;

    if (totalIdealH <= area.h) {
      const startY = area.y + (area.h - totalIdealH) * 0.5;
      return [
        {
          x: Math.round(area.x),
          y: Math.round(startY),
          w: Math.round(baseW),
          h: Math.round(baseTopH),
        },
        {
          x: Math.round(area.x),
          y: Math.round(startY + baseTopH + gap),
          w: Math.round(baseBotW),
          h: Math.round(baseBotH),
        },
        {
          x: Math.round(area.x + baseBotW + gap),
          y: Math.round(startY + baseTopH + gap),
          w: Math.round(baseBotW),
          h: Math.round(baseBotH),
        },
      ];
    }

    // Uniform scale so both top hero and bottom 2 cells retain exact 4:3 landscape proportion
    const availPhotoH = Math.max(120, area.h - gap);
    const scale = availPhotoH / (baseTopH + baseBotH);
    const usedW = baseW * scale;
    const topH = baseTopH * scale;
    const botH = availPhotoH - topH;
    const botW = (usedW - gap) * 0.5;
    const startX = area.x + (area.w - usedW) * 0.5;

    return [
      {
        x: Math.round(startX),
        y: Math.round(area.y),
        w: Math.round(usedW),
        h: Math.round(topH),
      },
      {
        x: Math.round(startX),
        y: Math.round(area.y + topH + gap),
        w: Math.round(botW),
        h: Math.round(botH),
      },
      {
        x: Math.round(startX + botW + gap),
        y: Math.round(area.y + topH + gap),
        w: Math.round(botW),
        h: Math.round(botH),
      },
    ];
  }

  // Fallback count === 3 in 'grid' mode -> vertical 3-frame 4:3 strip
  if (count === 3) {
    return computeSlotRects(area, 3, gap, 'strip');
  }

  // count === 4 in 'grid' or 'hero' -> crisp 2x2 quad of 4:3 landscape cells
  const maxCellW = (area.w - gap) * 0.5;
  const maxCellH = (area.h - gap) * 0.5;
  const idealCellH = maxCellW / TARGET_ASPECT;

  let cellW: number;
  let cellH: number;
  if (idealCellH <= maxCellH) {
    cellW = maxCellW;
    cellH = Math.min(maxCellH, maxCellW / 1.3);
  } else {
    cellH = maxCellH;
    cellW = Math.min(maxCellW, cellH * 1.38);
  }

  const gridW = cellW * 2 + gap;
  const gridH = cellH * 2 + gap;
  const startX = area.x + (area.w - gridW) * 0.5;
  const startY = area.y + (area.h - gridH) * 0.5;

  return [
    {
      x: Math.round(startX),
      y: Math.round(startY),
      w: Math.round(cellW),
      h: Math.round(cellH),
    },
    {
      x: Math.round(startX + cellW + gap),
      y: Math.round(startY),
      w: Math.round(cellW),
      h: Math.round(cellH),
    },
    {
      x: Math.round(startX),
      y: Math.round(startY + cellH + gap),
      w: Math.round(cellW),
      h: Math.round(cellH),
    },
    {
      x: Math.round(startX + cellW + gap),
      y: Math.round(startY + cellH + gap),
      w: Math.round(cellW),
      h: Math.round(cellH),
    },
  ];
}

/** Draws a deterministic crisp barcode graphic */
export function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  label?: string
): void {
  const pattern = [
    3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 2, 2, 1, 3, 1, 2, 1, 2, 3,
  ];
  const totalUnits = pattern.reduce((sum, v) => sum + v, 0);
  const unitW = width / totalUnits;
  const barH = label ? height * 0.76 : height;

  ctx.save();
  ctx.fillStyle = color;
  let cursorX = x;
  for (let i = 0; i < pattern.length; i += 1) {
    const w = pattern[i] * unitW;
    if (i % 2 === 0) {
      ctx.fillRect(cursorX, y, Math.max(1.2, w * 0.85), barH);
    }
    cursorX += w;
  }

  if (label) {
    ctx.font = `600 ${Math.max(13, Math.round(height * 0.2))}px "VT323", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, x + width * 0.5, y + height);
  }
  ctx.restore();
}

/** Draws a clean Rarity Badge pill directly on the high-res card canvas */
export function drawRarityStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rarity: RarityTier,
  align: 'left' | 'right' | 'center' = 'right'
): void {
  const meta = RARITY_META[rarity];
  const text = meta.badgeText;

  ctx.save();
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  const metrics = ctx.measureText(text);
  const padX = 22;
  const pillW = metrics.width + padX * 2;
  const pillH = 40;

  let startX = x;
  if (align === 'right') startX = x - pillW;
  if (align === 'center') startX = x - pillW * 0.5;

  roundedRectPath(ctx, startX, y, pillW, pillH, 20);
  ctx.fillStyle = meta.softBgColor;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = meta.accentColor;
  ctx.stroke();

  ctx.fillStyle = meta.accentColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, startX + pillW * 0.5, y + pillH * 0.5 + 1);
  ctx.restore();
}

/**Draws a 4-point sparkle/Y2K star on Canvas */
export function drawSparkleStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string,
  rotationRad: number = 0
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotationRad);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Wraps or truncates text cleanly within maxWidth, returning final Y bottom */
export function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  options: {
    fontFamily: string;
    fontWeight?: string | number;
    maxFontSize: number;
    minFontSize?: number;
    color: string;
    align?: CanvasTextAlign;
    baseline?: CanvasTextBaseline;
    italic?: boolean;
  }
): number {
  const {
    fontFamily,
    fontWeight = 700,
    maxFontSize,
    minFontSize = Math.round(maxFontSize * 0.55),
    color,
    align = 'left',
    baseline = 'alphabetic',
    italic = false,
  } = options;

  ctx.save();
  let size = maxFontSize;
  const stylePrefix = italic ? 'italic ' : '';

  while (size > minFontSize) {
    ctx.font = `${stylePrefix}${fontWeight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }

  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(text, x, y, maxWidth);
  ctx.restore();
  return size;
}

// Cached seamless 192x192 grain tile for instant analog film/paper texture overlay
let cachedGrainPatternCanvas: HTMLCanvasElement | null = null;

function getGrainPatternCanvas(): HTMLCanvasElement {
  if (cachedGrainPatternCanvas) return cachedGrainPatternCanvas;
  const size = 192;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gCtx = c.getContext('2d');
  if (gCtx) {
    const imgData = gCtx.createImageData(size, size);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const val = (Math.random() * 255) | 0;
      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
      d[i + 3] = 255;
    }
    gCtx.putImageData(imgData, 0, 0);
  }
  cachedGrainPatternCanvas = c;
  return c;
}

export function applyFilmGrainOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  grainIntensity: number
): void {
  if (grainIntensity <= 0) return;
  const tile = getGrainPatternCanvas();
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;

  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = Math.min(0.32, (grainIntensity / 100) * 0.28);
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
