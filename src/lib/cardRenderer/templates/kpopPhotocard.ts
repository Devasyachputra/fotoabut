import { resolveSlotLayoutMode } from '../../../config/cardTemplates';
import { DEFAULT_SLOT_TRANSFORM } from '../../../state/useSessionStore';
import {
  computeSlotRects,
  drawBarcode,
  drawFittedText,
  drawImageCoverWithTransform,
  drawRarityStamp,
  drawSparkleStar,
  hexToRgba,
  roundedRectPath,
  type TemplateRenderContext,
} from '../canvasUtils';

export function renderKpopPhotocard(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Glossy pastel collector card gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, theme.bg);
  bgGrad.addColorStop(0.5, '#FFFFFF');
  bgGrad.addColorStop(1, hexToRgba(theme.accent, 0.2));
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer collector photocard glossy border
  const margin = 46;
  const cardRad = card.toggles.roundedCorners ? 56 : 14;
  roundedRectPath(
    ctx,
    margin,
    margin,
    width - margin * 2,
    height - margin * 2,
    cardRad
  );
  ctx.lineWidth = 4;
  ctx.strokeStyle = hexToRgba(theme.accent, 0.48);
  ctx.stroke();

  // Top Idol Collector Header
  ctx.fillStyle = theme.accent;
  ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('OFFICIAL COLLECTOR PHOTOCARD ✦', 82, 92);

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - 78, 72, rarity, 'right');
  }

  // Main Photocard Rounded Frame
  const photoArea = {
    x: 78,
    y: 132,
    w: width - 156,
    h: height - 380,
  };

  const slots = computeSlotRects(
    photoArea,
    slotCount,
    18,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );
  const slotRad = card.toggles.roundedCorners ? 38 : 10;

  slots.forEach((rect, idx) => {
    drawImageCoverWithTransform(
      ctx,
      images[idx] ?? null,
      rect,
      shots[idx]?.transform ?? DEFAULT_SLOT_TRANSFORM,
      idx,
      theme,
      slotRad
    );

    // Glossy inner rim highlight
    roundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, slotRad);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.stroke();
  });

  // Idol Sparkle Overlay Ornaments
  if (card.toggles.showBarcode) {
    drawSparkleStar(ctx, 114, 172, 26, 7, '#FFFFFF');
    drawSparkleStar(ctx, width - 112, 224, 22, 6, theme.accent);
    drawSparkleStar(
      ctx,
      118,
      photoArea.y + photoArea.h - 46,
      20,
      5,
      theme.accent
    );
    drawSparkleStar(
      ctx,
      width - 116,
      photoArea.y + photoArea.h - 54,
      30,
      8,
      '#FFFFFF'
    );
  }

  // Bottom Signature & Autograph Zone
  const sigTop = photoArea.y + photoArea.h + 44;

  // Decorative signature flourish arc
  ctx.save();
  ctx.strokeStyle = hexToRgba(theme.accent, 0.35);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(width * 0.25, sigTop + 86);
  ctx.bezierCurveTo(
    width * 0.42,
    sigTop + 62,
    width * 0.58,
    sigTop + 104,
    width * 0.75,
    sigTop + 74
  );
  ctx.stroke();
  ctx.restore();

  drawFittedText(
    ctx,
    card.title || 'special photocard ♡',
    width * 0.5,
    sigTop + 48,
    width - 190,
    {
      fontFamily:
        card.fontId === 'jakarta' ? '"Caveat", cursive' : theme.primaryFont,
      fontWeight: 700,
      maxFontSize: 66,
      minFontSize: 34,
      color: theme.text,
      align: 'center',
    }
  );

  const metaParts = [
    card.subtitle || '@idol.archive',
    card.toggles.showDate ? `VER. ${card.dateText}` : null,
    'NO. 0026',
  ].filter(Boolean);

  drawFittedText(
    ctx,
    metaParts.join('   ·   '),
    width * 0.5,
    sigTop + 124,
    width - 180,
    {
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontWeight: 600,
      maxFontSize: 22,
      color: hexToRgba(theme.text, 0.62),
      align: 'center',
    }
  );

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      width - 224,
      height - 96,
      142,
      28,
      hexToRgba(theme.accent, 0.65)
    );
  }
}
