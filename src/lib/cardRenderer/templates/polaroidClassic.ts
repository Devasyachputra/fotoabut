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

export function renderPolaroidClassic(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Warm paper base + subtle radial paper sheen
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  const paperSheen = ctx.createRadialGradient(
    width * 0.3,
    height * 0.15,
    40,
    width * 0.5,
    height * 0.5,
    height * 0.85
  );
  paperSheen.addColorStop(0, 'rgba(255,255,255,0.45)');
  paperSheen.addColorStop(1, hexToRgba(theme.text, 0.03));
  ctx.fillStyle = paperSheen;
  ctx.fillRect(0, 0, width, height);

  // Subtle top masking tape ornament when showBarcode/Ornaments is active
  if (card.toggles.showBarcode) {
    ctx.save();
    ctx.translate(width * 0.5, 42);
    ctx.rotate(-0.022);
    roundedRectPath(ctx, -115, -18, 230, 36, 4);
    ctx.fillStyle = hexToRgba(theme.accent, 0.22);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(theme.accent, 0.32);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Top small metadata bar
  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - 72, 62, rarity, 'right');
  }
  if (card.toggles.showDate) {
    ctx.save();
    ctx.fillStyle = hexToRgba(theme.text, 0.55);
    ctx.font = '600 23px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.dateText, 76, 82);
    ctx.restore();
  }

  // Photo slots area with generous bottom Polaroid caption margin
  const topY = card.toggles.showRarityBadge || card.toggles.showDate ? 124 : 84;
  const photoArea = {
    x: 76,
    y: topY,
    w: width - 152,
    h: height - topY - 305,
  };

  const slotRadius = card.toggles.roundedCorners ? 14 : 3;
  const slots = computeSlotRects(
    photoArea,
    slotCount,
    24,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );

  slots.forEach((rect, idx) => {
    const shot = shots[idx];
    const img = images[idx] ?? null;

    // Photo print frame backing
    drawImageCoverWithTransform(
      ctx,
      img,
      rect,
      shot?.transform ?? DEFAULT_SLOT_TRANSFORM,
      idx,
      theme,
      slotRadius
    );

    // Realistic Polaroid recessed inner shadow
    ctx.save();
    roundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, slotRadius);
    ctx.clip();
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(15, 14, 12, 0.18)';
    ctx.strokeRect(rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4);
    ctx.lineWidth = 2;
    ctx.strokeStyle = hexToRgba(theme.text, 0.12);
    ctx.stroke();
    ctx.restore();
  });

  // Wide Polaroid bottom margin with caption & optional mini barcode stamp
  const footerTop = photoArea.y + photoArea.h + 74;

  drawFittedText(ctx, card.title || 'fotoabut', width * 0.5, footerTop + 26, width - 180, {
    fontFamily: theme.primaryFont,
    fontWeight: 700,
    maxFontSize: 64,
    minFontSize: 34,
    color: theme.text,
    align: 'center',
  });

  if (card.subtitle) {
    drawFittedText(
      ctx,
      card.subtitle,
      width * 0.5,
      footerTop + 82,
      width - 220,
      {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontWeight: 500,
        maxFontSize: 27,
        color: hexToRgba(theme.text, 0.65),
        align: 'center',
      }
    );
  }

  // Accent underline flourish
  ctx.save();
  ctx.strokeStyle = hexToRgba(theme.accent, 0.6);
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(width * 0.5 - 52, footerTop + 114);
  ctx.lineTo(width * 0.5 + 52, footerTop + 114);
  ctx.stroke();
  ctx.restore();

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      width - 230,
      height - 78,
      154,
      36,
      hexToRgba(theme.text, 0.42)
    );
    ctx.save();
    ctx.fillStyle = hexToRgba(theme.text, 0.4);
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('INSTANT STUDIO · FOTOABUT', 76, height - 52);
    ctx.restore();
  }
}
