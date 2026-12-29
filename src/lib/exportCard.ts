import { renderDoodleStrokesOnCanvas } from '../components/editor/DoodleLayer';
import { getCardDimensions } from '../config/cardTemplates';
import { RARITY_META } from '../config/fonts';
import {
  STICKER_BASE_WIDTH_RATIO,
  buildStandaloneStickerSvg,
  getStickerByKey,
} from '../config/stickers';
import type {
  CardCustomization,
  CapturedShot,
  DoodleStroke,
  ExportRatio,
  RarityTier,
  StickerItem,
} from '../types/photobooth';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  applyFilmGrainOverlay,
  hexToRgba,
  resolveCardTheme,
  roundedRectPath,
} from './cardRenderer/canvasUtils';
import { renderCardToCanvas } from './cardRenderer/renderCard';

export interface ExportCardParams {
  shots: CapturedShot[];
  slotCount: number;
  card: CardCustomization;
  rarity: RarityTier;
  stickers: StickerItem[];
  doodles: DoodleStroke[];
  ratio: ExportRatio;
}

export const EXPORT_RATIO_SPECS: Record<
  ExportRatio,
  { label: string; subLabel: string; width: number; height: number }
> = {
  original: {
    label: 'Original Card',
    subLabel: '1080 × 1620 (2:3)',
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  },
  story_9_16: {
    label: 'IG Story',
    subLabel: '1080 × 1920 (9:16)',
    width: 1080,
    height: 1920,
  },
  feed_4_5: {
    label: 'IG Feed',
    subLabel: '1080 × 1350 (4:5)',
    width: 1080,
    height: 1350,
  },
};

function loadSvgAsImage(svgMarkup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const encoded = encodeURIComponent(svgMarkup);
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal merasterisasi stiker SVG'));
    img.src = `data:image/svg+xml;charset=utf-8,${encoded}`;
  });
}

function drawSubtleExportFoil(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rarity: RarityTier
): void {
  if (rarity === 'common') return;

  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';

  if (rarity === 'rare') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0.15, 'rgba(255,255,255,0)');
    grad.addColorStop(0.48, 'rgba(186, 230, 253, 0.28)');
    grad.addColorStop(0.54, 'rgba(255, 255, 255, 0.36)');
    grad.addColorStop(0.82, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (rarity === 'epic') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0.1, 'rgba(167, 139, 250, 0.16)');
    grad.addColorStop(0.45, 'rgba(125, 211, 252, 0.24)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.34)');
    grad.addColorStop(0.88, 'rgba(244, 180, 228, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (rarity === 'ssr') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, 'rgba(255, 179, 198, 0.26)');
    grad.addColorStop(0.25, 'rgba(255, 230, 158, 0.26)');
    grad.addColorStop(0.5, 'rgba(176, 242, 194, 0.28)');
    grad.addColorStop(0.75, 'rgba(166, 225, 250, 0.28)');
    grad.addColorStop(1, 'rgba(210, 180, 255, 0.26)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}

/**
 * Renders the complete dynamic-height card composite (Procedural Template + Doodles + Vector Stickers + Foil).
 */
async function buildCardCompositeCanvas(
  params: Omit<ExportCardParams, 'ratio'>
): Promise<HTMLCanvasElement> {
  const { shots, slotCount, card, rarity, stickers, doodles } = params;
  const { width: cardWidth, height: cardHeight } = getCardDimensions(
    card.templateId,
    slotCount,
    card.layoutMode
  );

  // 1. Base procedural card canvas
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = cardWidth;
  baseCanvas.height = cardHeight;

  await renderCardToCanvas({
    canvas: baseCanvas,
    shots,
    slotCount,
    card,
    rarity,
  });

  // 2. Final clipped composite card canvas
  const compositeCanvas = document.createElement('canvas');
  compositeCanvas.width = cardWidth;
  compositeCanvas.height = cardHeight;
  const ctx = compositeCanvas.getContext('2d');
  if (!ctx) return baseCanvas;

  ctx.save();
  if (card.toggles.roundedCorners) {
    roundedRectPath(ctx, 0, 0, cardWidth, cardHeight, 52);
    ctx.clip();
  }

  ctx.drawImage(baseCanvas, 0, 0);

  // 3. Doodle strokes on dedicated layer (so eraser doesn't erase card pixels)
  if (doodles.length > 0) {
    const doodleCanvas = document.createElement('canvas');
    doodleCanvas.width = cardWidth;
    doodleCanvas.height = cardHeight;
    const dCtx = doodleCanvas.getContext('2d');
    if (dCtx) {
      renderDoodleStrokesOnCanvas(dCtx, doodles, cardWidth, cardHeight);
      ctx.drawImage(doodleCanvas, 0, 0);
    }
  }

  // 4. High-res Vector Stickers using exact normalized coordinates
  if (stickers.length > 0) {
    const baseBoxSize = cardWidth * STICKER_BASE_WIDTH_RATIO;
    for (const item of stickers) {
      const def = getStickerByKey(item.stickerKey);
      if (!def) continue;
      try {
        const svgMarkup = buildStandaloneStickerSvg(def);
        const img = await loadSvgAsImage(svgMarkup);

        ctx.save();
        ctx.translate(item.x * cardWidth, item.y * cardHeight);
        ctx.rotate((item.rotation * Math.PI) / 180);
        ctx.scale(
          item.flipX ? -item.scale : item.scale,
          item.scale
        );
        ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        ctx.drawImage(
          img,
          -baseBoxSize * 0.5,
          -baseBoxSize * 0.5,
          baseBoxSize,
          baseBoxSize
        );
        ctx.restore();
      } catch {
        // Continue exporting remaining stickers gracefully
      }
    }
  }

  // 5. Gentle rarity sheen pass
  drawSubtleExportFoil(ctx, cardWidth, cardHeight, rarity);

  ctx.restore();
  return compositeCanvas;
}

/**
 * Wraps the composite card into the requested export ratio (Original, IG Story 9:16, or IG Feed 4:5)
 * and resolves to a full-resolution PNG Blob.
 */
export async function generateExportPngBlob(
  params: ExportCardParams
): Promise<Blob> {
  const cardCanvas = await buildCardCompositeCanvas(params);

  let finalCanvas = cardCanvas;

  if (params.ratio !== 'original') {
    const spec = EXPORT_RATIO_SPECS[params.ratio];
    const outCanvas = document.createElement('canvas');
    outCanvas.width = spec.width;
    outCanvas.height = spec.height;

    const ctx = outCanvas.getContext('2d');
    if (ctx) {
      const theme = resolveCardTheme(params.card);
      const rarityMeta = RARITY_META[params.rarity];

      // Harmonious calm studio gradient backdrop derived from active card colors
      const bgGrad = ctx.createLinearGradient(0, 0, spec.width, spec.height);
      bgGrad.addColorStop(0, '#F6F5F0');
      bgGrad.addColorStop(0.5, hexToRgba(theme.bg, 0.94));
      bgGrad.addColorStop(1, '#ECEAE3');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, spec.width, spec.height);

      // Soft ambient accent aura behind card
      const aura = ctx.createRadialGradient(
        spec.width * 0.5,
        spec.height * 0.48,
        80,
        spec.width * 0.5,
        spec.height * 0.48,
        spec.width * 0.68
      );
      aura.addColorStop(0, hexToRgba(theme.accent, 0.22));
      aura.addColorStop(0.6, hexToRgba(rarityMeta.accentColor, 0.1));
      aura.addColorStop(1, 'rgba(246, 245, 240, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, spec.width, spec.height);

      // Subtle studio dot pattern
      ctx.save();
      ctx.fillStyle = 'rgba(28, 27, 25, 0.045)';
      const dotGap = 36;
      for (let y = 18; y < spec.height; y += dotGap) {
        for (let x = 18; x < spec.width; x += dotGap) {
          ctx.beginPath();
          ctx.arc(x, y, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Calculate centered card dimensions fitting both width & height comfortably
      const maxCardW = spec.width * 0.84;
      const maxCardH =
        params.ratio === 'story_9_16'
          ? spec.height * 0.78
          : spec.height * 0.84;
      const scale = Math.min(
        maxCardW / cardCanvas.width,
        maxCardH / cardCanvas.height
      );
      const drawW = Math.round(cardCanvas.width * scale);
      const drawH = Math.round(cardCanvas.height * scale);
      const drawX = Math.round((spec.width - drawW) * 0.5);
      const drawY = Math.round((spec.height - drawH) * 0.5) - 12;

      // Elevated studio drop shadow under card
      ctx.save();
      ctx.shadowColor = 'rgba(28, 27, 25, 0.22)';
      ctx.shadowBlur = 58;
      ctx.shadowOffsetY = 24;
      roundedRectPath(
        ctx,
        drawX,
        drawY,
        drawW,
        drawH,
        params.card.toggles.roundedCorners ? Math.round(52 * scale) : 4
      );
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(cardCanvas, drawX, drawY, drawW, drawH);

      // Minimalist studio footer signature
      ctx.save();
      ctx.fillStyle = 'rgba(28, 27, 25, 0.42)';
      ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `FOTOABUT STUDIO   ·   ${rarityMeta.badgeText}`,
        spec.width * 0.5,
        drawY + drawH + (spec.height - (drawY + drawH)) * 0.5
      );
      ctx.restore();

      applyFilmGrainOverlay(ctx, spec.width, spec.height, 10);
      finalCanvas = outCanvas;
    }
  }

  return new Promise<Blob>((resolve, reject) => {
    finalCanvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Gagal membuat file PNG.'));
      },
      'image/png',
      1.0
    );
  });
}

export function buildExportFilename(ratio: ExportRatio): string {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '-',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');
  const suffix =
    ratio === 'story_9_16' ? 'story' : ratio === 'feed_4_5' ? 'feed' : 'card';
  return `fotoabut-${suffix}-${stamp}.png`;
}

export function triggerPngDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export type ShareOutcome = 'shared' | 'cancelled' | 'fallback_downloaded';

export async function shareOrFallbackDownload(
  blob: Blob,
  filename: string
): Promise<ShareOutcome> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([blob], filename, { type: 'image/png' });
    const canShareFiles =
      typeof navigator.canShare !== 'function' ||
      navigator.canShare({ files: [file] });

    if (canShareFiles) {
      try {
        await navigator.share({
          files: [file],
          title: 'fotoabut Photobooth Card',
          text: 'Kartu fotoku dari fotoabut Studio ✦',
        });
        return 'shared';
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') {
          return 'cancelled';
        }
      }
    }
  }

  // Fallback automatic PNG download if browser doesn't support Web Share with files
  triggerPngDownload(blob, filename);
  return 'fallback_downloaded';
}
