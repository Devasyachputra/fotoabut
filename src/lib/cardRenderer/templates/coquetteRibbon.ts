import { resolveSlotLayoutMode } from '../../../config/cardTemplates';
import { DEFAULT_SLOT_TRANSFORM } from '../../../state/useSessionStore';
import {
  computeSlotRects,
  drawBarcode,
  drawFittedText,
  drawImageCoverWithTransform,
  drawRarityStamp,
  hexToRgba,
  roundedRectPath,
  type TemplateRenderContext,
} from '../canvasUtils';

function drawCoquetteBow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = hexToRgba(color, 0.24);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left satin loop
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-48, -36, -68, 22, -4, 10);
  ctx.fill();
  ctx.stroke();

  // Right satin loop
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(48, -36, 68, 22, 4, 10);
  ctx.fill();
  ctx.stroke();

  // Hanging ribbon tails
  ctx.beginPath();
  ctx.moveTo(-4, 8);
  ctx.quadraticCurveTo(-24, 34, -36, 54);
  ctx.moveTo(4, 8);
  ctx.quadraticCurveTo(24, 34, 36, 54);
  ctx.stroke();

  // Center knot
  ctx.beginPath();
  ctx.arc(0, 4, 8, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function renderCoquetteRibbon(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Soft pastel blush base
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Delicate scalloped lace outer border
  const pad = 46;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  ctx.save();
  roundedRectPath(ctx, pad, pad, innerW, innerH, card.toggles.roundedCorners ? 42 : 12);
  ctx.strokeStyle = hexToRgba(theme.accent, 0.45);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 8]);
  ctx.stroke();
  ctx.restore();

  roundedRectPath(
    ctx,
    pad + 12,
    pad + 12,
    innerW - 24,
    innerH - 24,
    card.toggles.roundedCorners ? 34 : 8
  );
  ctx.strokeStyle = hexToRgba(theme.accent, 0.28);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top Coquette Ribbon Ornament
  if (card.toggles.showBarcode) {
    drawCoquetteBow(ctx, width * 0.5, 92, 1.18, theme.accent);
  }

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - 82, 74, rarity, 'right');
  }

  if (card.toggles.showDate) {
    ctx.fillStyle = hexToRgba(theme.text, 0.55);
    ctx.font = 'italic 500 23px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(card.dateText, 86, 98);
  }

  // Photo Slots with soft pearl inner border
  const photoArea = {
    x: 92,
    y: 164,
    w: width - 184,
    h: height - 430,
  };

  const slots = computeSlotRects(
    photoArea,
    slotCount,
    24,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );
  const slotRad = card.toggles.roundedCorners ? 28 : 8;

  slots.forEach((rect, idx) => {
    // Soft pastel halo frame
    ctx.save();
    roundedRectPath(
      ctx,
      rect.x - 6,
      rect.y - 6,
      rect.w + 12,
      rect.h + 12,
      slotRad + 6
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = hexToRgba(theme.accent, 0.42);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    drawImageCoverWithTransform(
      ctx,
      images[idx] ?? null,
      rect,
      shots[idx]?.transform ?? DEFAULT_SLOT_TRANSFORM,
      idx,
      theme,
      slotRad
    );
  });

  // Mini corner bows on first & last slots
  if (card.toggles.showBarcode && slots.length > 0) {
    const first = slots[0];
    const last = slots[slots.length - 1];
    drawCoquetteBow(ctx, first.x + 16, first.y + 10, 0.62, theme.accent);
    drawCoquetteBow(
      ctx,
      last.x + last.w - 16,
      last.y + last.h - 14,
      0.62,
      theme.accent
    );
  }

  // Romantic Footer Caption
  const footY = photoArea.y + photoArea.h + 84;
  drawFittedText(ctx, card.title || 'sweetest archive', width * 0.5, footY, width - 200, {
    fontFamily: theme.primaryFont,
    fontWeight: 600,
    maxFontSize: 58,
    italic: card.fontId === 'playfair',
    color: theme.text,
    align: 'center',
  });

  if (card.subtitle) {
    drawFittedText(
      ctx,
      `♡  ${card.subtitle}  ♡`,
      width * 0.5,
      footY + 52,
      width - 240,
      {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontWeight: 500,
        maxFontSize: 24,
        color: theme.accent,
        align: 'center',
      }
    );
  }

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      width * 0.5 - 85,
      height - 104,
      170,
      32,
      hexToRgba(theme.accent, 0.55)
    );
  }
}
