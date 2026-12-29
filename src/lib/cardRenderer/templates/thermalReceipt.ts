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

function drawDashedDivider(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

export function renderThermalReceipt(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Studio backdrop behind receipt paper
  ctx.fillStyle = hexToRgba(theme.text, 0.08);
  ctx.fillRect(0, 0, width, height);

  // Serrated Zig-Zag Receipt Paper Sheet
  const rx = 56;
  const rw = width - rx * 2;
  const topY = 44;
  const botY = height - 44;
  const toothW = 24;
  const toothH = 14;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.12)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;

  ctx.beginPath();
  ctx.moveTo(rx, topY + toothH);
  for (let x = rx; x < rx + rw; x += toothW) {
    const mid = Math.min(rx + rw, x + toothW * 0.5);
    const end = Math.min(rx + rw, x + toothW);
    ctx.lineTo(mid, topY);
    ctx.lineTo(end, topY + toothH);
  }
  ctx.lineTo(rx + rw, botY - toothH);
  for (let x = rx + rw; x > rx; x -= toothW) {
    const mid = Math.max(rx, x - toothW * 0.5);
    const end = Math.max(rx, x - toothW);
    ctx.lineTo(mid, botY);
    ctx.lineTo(end, botY - toothH);
  }
  ctx.closePath();
  ctx.fillStyle = theme.bg;
  ctx.fill();
  ctx.restore();

  const padX = 104;
  const innerW = width - padX * 2;

  // Store Receipt Header
  drawFittedText(ctx, 'FOTOABUT MART // #026', width * 0.5, 118, innerW, {
    fontFamily: '"VT323", monospace',
    fontWeight: 700,
    maxFontSize: 52,
    color: theme.text,
    align: 'center',
  });

  ctx.fillStyle = hexToRgba(theme.text, 0.65);
  ctx.font = '400 26px "VT323", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `CASHIER: ${card.subtitle || '@GUEST'}   ${
      card.toggles.showDate ? `DATE: ${card.dateText}` : ''
    }`,
    width * 0.5,
    154
  );

  drawDashedDivider(ctx, padX, width - padX, 178, hexToRgba(theme.text, 0.35));

  // Receipt Photo Frames
  const photoArea = {
    x: padX,
    y: 202,
    w: innerW,
    h: height - 600,
  };
  const slots = computeSlotRects(
    photoArea,
    slotCount,
    18,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );
  const slotRad = card.toggles.roundedCorners ? 10 : 0;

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
    ctx.strokeStyle = hexToRgba(theme.text, 0.25);
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  });

  // Itemized Vibe Receipt Table
  const listY = photoArea.y + photoArea.h + 26;
  drawDashedDivider(ctx, padX, width - padX, listY, hexToRgba(theme.text, 0.35));

  const items: Array<[string, string]> = [
    [`01x ${(card.title || 'GOOD VIBES').toUpperCase()}`, '100.00%'],
    [`0${slotCount}x INSTANT FRAMES`, 'INCLUDED'],
    ['SEROTONIN TAX', '0.00'],
  ];

  ctx.font = '400 30px "VT323", monospace';
  ctx.fillStyle = theme.text;
  items.forEach(([left, right], i) => {
    const rowY = listY + 42 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillText(left, padX, rowY, innerW - 150);
    ctx.textAlign = 'right';
    ctx.fillText(right, width - padX, rowY);
  });

  const totalY = listY + 152;
  drawDashedDivider(ctx, padX, width - padX, totalY, hexToRgba(theme.text, 0.35));

  ctx.font = '700 36px "VT323", monospace';
  ctx.fillStyle = theme.accent;
  ctx.textAlign = 'left';
  ctx.fillText('TOTAL VIBE SCORE', padX, totalY + 44);
  ctx.textAlign = 'right';
  ctx.fillText('PRICELESS', width - padX, totalY + 44);

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - padX, totalY + 66, rarity, 'right');
  }

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      padX,
      height - 152,
      card.toggles.showRarityBadge ? innerW * 0.56 : innerW,
      68,
      theme.text,
      '* THANK YOU FOR VISITING *'
    );
  }
}
