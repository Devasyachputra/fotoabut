import { getCardDimensions } from '../../config/cardTemplates';
import type {
  CardCustomization,
  CapturedShot,
  RarityTier,
} from '../../types/photobooth';
import {
  applyFilmGrainOverlay,
  ensureFontsLoaded,
  loadImageCached,
  resolveCardTheme,
  roundedRectPath,
} from './canvasUtils';
import { getTemplateRenderer } from './templates';

export interface RenderCardOptions {
  canvas: HTMLCanvasElement;
  shots: CapturedShot[];
  slotCount: number;
  card: CardCustomization;
  rarity: RarityTier;
}

/**
 * High-resolution procedural HTML5 Canvas card renderer with dynamic height
 * tailored per template & slotCount so every photo slot preserves a crisp ~4:3 landscape proportion.
 */
export async function renderCardToCanvas({
  canvas,
  shots,
  slotCount,
  card,
  rarity,
}: RenderCardOptions): Promise<void> {
  await ensureFontsLoaded();

  const { width: cardWidth, height: cardHeight } = getCardDimensions(
    card.templateId,
    slotCount,
    card.layoutMode
  );

  const visibleShots = shots.slice(0, slotCount);
  const loadedImages = await Promise.all(
    Array.from({ length: slotCount }).map(async (_, idx) => {
      const shot = visibleShots[idx];
      if (!shot?.dataUrl) return null;
      try {
        return await loadImageCached(shot.dataUrl);
      } catch {
        return null;
      }
    })
  );

  if (canvas.width !== cardWidth || canvas.height !== cardHeight) {
    canvas.width = cardWidth;
    canvas.height = cardHeight;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.clearRect(0, 0, cardWidth, cardHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Clip outer card silhouette when roundedCorners toggle is active
  const outerRadius = card.toggles.roundedCorners ? 52 : 0;
  if (outerRadius > 0) {
    roundedRectPath(ctx, 0, 0, cardWidth, cardHeight, outerRadius);
    ctx.clip();
  }

  const theme = resolveCardTheme(card);
  const renderer = getTemplateRenderer(card.templateId);

  renderer({
    ctx,
    width: cardWidth,
    height: cardHeight,
    card,
    rarity,
    shots: visibleShots,
    images: loadedImages,
    slotCount,
    theme,
  });

  // Apply analog Film / Paper Grain overlay (0% - 100%)
  if (card.grainIntensity > 0) {
    applyFilmGrainOverlay(ctx, cardWidth, cardHeight, card.grainIntensity);
  }

  ctx.restore();
}
