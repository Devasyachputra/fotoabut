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

export function renderCyberIdCard(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Clean ID card PVC surface
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Top Member Pass Header Band
  ctx.fillStyle = theme.accent;
  ctx.fillRect(0, 0, width, 196);

  // Lanyard Slot Cutout Graphic at Top Center
  roundedRectPath(ctx, width * 0.5 - 82, 34, 164, 24, 12);
  ctx.fillStyle = hexToRgba('#000000', 0.28);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();

  // Header Typography
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 42px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('MEMBER PASS', 72, 128);

  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('FOTOABUT CREATIVE STUDIO // ACCESS CREDENTIAL', 72, 164);

  // Smart Chip Metallic Graphic in Header Right
  if (card.toggles.showBarcode) {
    const chipX = width - 166;
    const chipY = 92;
    roundedRectPath(ctx, chipX, chipY, 92, 70, 12);
    ctx.fillStyle = '#E8C97A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(chipX + 30, chipY);
    ctx.lineTo(chipX + 30, chipY + 70);
    ctx.moveTo(chipX + 62, chipY);
    ctx.lineTo(chipX + 62, chipY + 70);
    ctx.moveTo(chipX, chipY + 35);
    ctx.lineTo(chipX + 92, chipY + 35);
    ctx.stroke();
  }

  // Sub-header ID Number & Rarity Row
  const metaBarY = 224;
  ctx.fillStyle = hexToRgba(theme.text, 0.65);
  ctx.font = '700 24px "VT323", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('ID NO: FA-2026-8841-PASS', 72, metaBarY + 24);

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - 72, metaBarY - 6, rarity, 'right');
  }

  // Photo Credential Frames
  const photoArea = {
    x: 72,
    y: 278,
    w: width - 144,
    h: height - 630,
  };
  const slots = computeSlotRects(
    photoArea,
    slotCount,
    20,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );
  const slotRad = card.toggles.roundedCorners ? 18 : 4;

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
    roundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, slotRad);
    ctx.lineWidth = 3;
    ctx.strokeStyle = hexToRgba(theme.accent, 0.45);
    ctx.stroke();
  });

  // Structured Member Data Fields Grid
  const infoY = photoArea.y + photoArea.h + 34;
  roundedRectPath(ctx, 72, infoY, width - 144, 178, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = hexToRgba(theme.text, 0.12);
  ctx.stroke();

  ctx.fillStyle = hexToRgba(theme.text, 0.46);
  ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOLDER / VIBE STATUS', 100, infoY + 38);

  drawFittedText(ctx, card.title || 'CERTIFIED MEMBER', 100, infoY + 92, width - 420, {
    fontFamily: theme.primaryFont,
    fontWeight: 700,
    maxFontSize: 44,
    minFontSize: 26,
    color: theme.text,
    align: 'left',
  });

  ctx.fillStyle = hexToRgba(theme.text, 0.46);
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('HANDLE', 100, infoY + 126);
  ctx.fillStyle = theme.accent;
  ctx.font = '700 23px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(card.subtitle || '@fotoabut', 100, infoY + 156);

  if (card.toggles.showDate) {
    ctx.fillStyle = hexToRgba(theme.text, 0.46);
    ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ISSUED', 470, infoY + 126);
    ctx.fillStyle = theme.text;
    ctx.font = '700 23px "VT323", monospace';
    ctx.fillText(card.dateText, 470, infoY + 156);
  }

  // Angled "VERIFIED" Rubber Stamp + Barcode
  if (card.toggles.showBarcode) {
    ctx.save();
    ctx.translate(width - 210, infoY + 88);
    ctx.rotate(-0.14);
    roundedRectPath(ctx, -96, -32, 192, 64, 12);
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.accent;
    ctx.stroke();
    ctx.fillStyle = hexToRgba(theme.accent, 0.1);
    ctx.fill();

    ctx.fillStyle = theme.accent;
    ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓ VERIFIED', 0, 1);
    ctx.restore();

    drawBarcode(
      ctx,
      72,
      height - 102,
      width - 144,
      54,
      theme.text,
      'AUTHORIZED FOTOABUT CAMPUS / CYBER PASS'
    );
  }
}
