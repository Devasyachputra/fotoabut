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

export function renderRetroGridPop(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Pop-art warm grid background
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  const gridSize = 54;
  ctx.save();
  ctx.strokeStyle = hexToRgba(theme.accent, 0.2);
  ctx.lineWidth = 2;
  for (let x = 0; x <= width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  // Outer Neo-brutalist Pop Card Box with Hard Shadow
  const boxX = 52;
  const boxY = 52;
  const boxW = width - 104;
  const boxH = height - 104;
  const rad = card.toggles.roundedCorners ? 26 : 0;

  // Hard offset shadow
  roundedRectPath(ctx, boxX + 10, boxY + 10, boxW, boxH, rad);
  ctx.fillStyle = theme.text;
  ctx.fill();

  roundedRectPath(ctx, boxX, boxY, boxW, boxH, rad);
  ctx.fillStyle = theme.bg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = theme.text;
  ctx.stroke();

  // Redraw crisp subtle grid inside main pop box
  ctx.save();
  roundedRectPath(ctx, boxX, boxY, boxW, boxH, rad);
  ctx.clip();
  ctx.strokeStyle = hexToRgba(theme.text, 0.08);
  ctx.lineWidth = 1.5;
  for (let x = boxX; x <= boxX + boxW; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, boxY);
    ctx.lineTo(x, boxY + boxH);
    ctx.stroke();
  }
  for (let y = boxY; y <= boxY + boxH; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(boxX, y);
    ctx.lineTo(boxX + boxW, y);
    ctx.stroke();
  }
  ctx.restore();

  // Pop Header Banner Pill
  const headX = 86;
  const headY = 86;
  roundedRectPath(ctx, headX + 6, headY + 6, 360, 56, 28);
  ctx.fillStyle = theme.text;
  ctx.fill();

  roundedRectPath(ctx, headX, headY, 360, 56, 28);
  ctx.fillStyle = theme.accent;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = theme.text;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 23px "Syne", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POP BOOTH ★ EDITION', headX + 180, headY + 28);

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - 86, 92, rarity, 'right');
  }

  // Photo Slots with Bold Hard Drop Shadows
  const photoArea = {
    x: 88,
    y: 174,
    w: width - 176,
    h: height - 470,
  };
  const slots = computeSlotRects(
    photoArea,
    slotCount,
    24,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );
  const slotRad = card.toggles.roundedCorners ? 18 : 0;

  slots.forEach((rect, idx) => {
    // Hard neo-pop offset shadow
    roundedRectPath(ctx, rect.x + 10, rect.y + 10, rect.w, rect.h, slotRad);
    ctx.fillStyle = idx % 2 === 0 ? theme.text : theme.accent;
    ctx.fill();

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
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = theme.text;
    ctx.stroke();
  });

  // Pop Sticker Footer Card
  const footX = 88;
  const footY = photoArea.y + photoArea.h + 38;
  const footW = width - 176;
  const footH = 172;

  roundedRectPath(ctx, footX + 8, footY + 8, footW, footH, 20);
  ctx.fillStyle = theme.text;
  ctx.fill();

  roundedRectPath(ctx, footX, footY, footW, footH, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = theme.text;
  ctx.stroke();

  drawFittedText(
    ctx,
    card.title || 'RETRO POP!',
    footX + 28,
    footY + 68,
    footW - (card.toggles.showBarcode ? 240 : 56),
    {
      fontFamily: theme.displayFont,
      fontWeight: 800,
      maxFontSize: 52,
      minFontSize: 28,
      color: theme.text,
      align: 'left',
    }
  );

  const subLine = [
    card.subtitle,
    card.toggles.showDate ? card.dateText : null,
  ]
    .filter(Boolean)
    .join('  •  ');

  if (subLine) {
    drawFittedText(ctx, subLine, footX + 28, footY + 122, footW - 240, {
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontWeight: 700,
      maxFontSize: 24,
      color: theme.accent,
      align: 'left',
    });
  }

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      footX + footW - 196,
      footY + 46,
      166,
      82,
      theme.text,
      'POP-GRID'
    );
  }
}
