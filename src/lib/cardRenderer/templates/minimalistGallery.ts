import { resolveSlotLayoutMode } from '../../../config/cardTemplates';
import { DEFAULT_SLOT_TRANSFORM } from '../../../state/useSessionStore';
import {
  computeSlotRects,
  drawBarcode,
  drawFittedText,
  drawImageCoverWithTransform,
  drawRarityStamp,
  hexToRgba,
  type TemplateRenderContext,
} from '../canvasUtils';

export function renderMinimalistGallery(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Clean archival gallery mat paper
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Delicate architectural hairline outer border
  const margin = 56;
  ctx.strokeStyle = hexToRgba(theme.text, 0.24);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);

  // Exhibition Catalog Header
  const innerX = 96;
  const innerW = width - innerX * 2;

  ctx.fillStyle = hexToRgba(theme.text, 0.55);
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('FOTOABUT ARCHIVE  //  CURATED EXHIBITION NO. 026', innerX, 102);

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - innerX, 82, rarity, 'right');
  } else if (card.toggles.showDate) {
    ctx.textAlign = 'right';
    ctx.fillText(card.dateText, width - innerX, 102);
  }

  // Hairline rule under header
  ctx.strokeStyle = hexToRgba(theme.text, 0.18);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, 134);
  ctx.lineTo(width - innerX, 134);
  ctx.stroke();

  // 4:3 Landscape Museum Framed Plates
  const photoArea = {
    x: innerX,
    y: 168,
    w: innerW,
    h: height - 438,
  };
  const mode = resolveSlotLayoutMode(card.layoutMode, slotCount);
  const slots = computeSlotRects(
    photoArea,
    slotCount,
    mode === 'strip' ? 36 : 26,
    mode
  );
  const slotRad = card.toggles.roundedCorners ? 6 : 0;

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

    // Crisp 1px museum plate border
    ctx.strokeStyle = hexToRgba(theme.text, 0.25);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    // Minimalist Catalog Figure Index Caption under each frame
    if (card.toggles.showBarcode) {
      ctx.fillStyle = hexToRgba(theme.text, 0.48);
      ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`FIG. 0${idx + 1} — 4:3 PLATE`, rect.x, rect.y + rect.h + 7);
    }
  });

  // Museum Placard Typography Footer
  const footTop = height - 232;
  ctx.strokeStyle = hexToRgba(theme.text, 0.18);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, footTop);
  ctx.lineTo(width - innerX, footTop);
  ctx.stroke();

  drawFittedText(
    ctx,
    card.title || 'Untitled Moment',
    innerX,
    footTop + 72,
    innerW - (card.toggles.showBarcode ? 210 : 20),
    {
      fontFamily: theme.primaryFont,
      fontWeight: 600,
      italic: card.fontId === 'playfair',
      maxFontSize: 54,
      minFontSize: 30,
      color: theme.text,
      align: 'left',
    }
  );

  const subParts = [
    card.subtitle || '@gallery.edition',
    card.toggles.showDate ? `ARCHIVED ${card.dateText}` : null,
    'PIGMENT ON RAG',
  ].filter(Boolean);

  drawFittedText(
    ctx,
    subParts.join('   ·   '),
    innerX,
    footTop + 122,
    innerW - (card.toggles.showBarcode ? 210 : 20),
    {
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontWeight: 500,
      maxFontSize: 20,
      color: theme.accent,
      align: 'left',
    }
  );

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      width - innerX - 168,
      footTop + 46,
      168,
      64,
      hexToRgba(theme.text, 0.65),
      'CAT. 026-FA'
    );
  }
}
