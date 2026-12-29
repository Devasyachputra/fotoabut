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

function drawFluffyCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  strokeColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.arc(-28, 8, 20, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(-8, -10, 24, Math.PI, Math.PI * 1.85);
  ctx.arc(20, -4, 22, Math.PI * 1.2, Math.PI * 1.95);
  ctx.arc(34, 10, 18, Math.PI * 1.5, Math.PI * 0.5);
  ctx.closePath();

  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = hexToRgba(strokeColor, 0.18);
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 3;
  ctx.strokeStyle = hexToRgba(strokeColor, 0.45);
  ctx.stroke();
  ctx.restore();
}

export function renderPastelDiary(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Soft Pastel Diary Page Background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, theme.bg);
  bgGrad.addColorStop(1, '#FFFFFF');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Cute Dashed Stitch Diary Border
  const pad = 44;
  ctx.save();
  roundedRectPath(
    ctx,
    pad,
    pad + 18,
    width - pad * 2,
    height - pad * 2 - 18,
    card.toggles.roundedCorners ? 40 : 12
  );
  ctx.strokeStyle = hexToRgba(theme.accent, 0.55);
  ctx.lineWidth = 3.5;
  ctx.setLineDash([12, 9]);
  ctx.stroke();
  ctx.restore();

  // Top Notebook Binder Rings
  for (let x = 140; x <= width - 140; x += 114) {
    ctx.save();
    roundedRectPath(ctx, x - 9, 28, 18, 42, 9);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = hexToRgba(theme.accent, 0.65);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, 72, 7, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(theme.accent, 0.35);
    ctx.fill();
    ctx.restore();
  }

  // Cute Fluffy Clouds & Header Pill
  if (card.toggles.showBarcode) {
    drawFluffyCloud(ctx, 152, 126, 0.95, theme.accent);
    drawFluffyCloud(ctx, width - 148, 132, 0.82, theme.accent);
  }

  ctx.fillStyle = theme.accent;
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☁  MY LITTLE PHOTO DIARY  ☁', width * 0.5, 118);

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width * 0.5, 144, rarity, 'center');
  }

  // 4:3 Landscape Photo Frames inside Pastel Matted Cards
  const topOffset = card.toggles.showRarityBadge ? 204 : 164;
  const photoArea = {
    x: 88,
    y: topOffset,
    w: width - 176,
    h: height - topOffset - 294,
  };

  const mode = resolveSlotLayoutMode(card.layoutMode, slotCount);
  const slots = computeSlotRects(photoArea, slotCount, 26, mode);
  const slotRad = card.toggles.roundedCorners ? 24 : 6;

  slots.forEach((rect, idx) => {
    ctx.save();
    roundedRectPath(
      ctx,
      rect.x - 8,
      rect.y - 8,
      rect.w + 16,
      rect.h + 16,
      slotRad + 6
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = hexToRgba(theme.accent, 0.16);
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = hexToRgba(theme.accent, 0.38);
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

  // Lined Cute Diary Entry Box at Bottom
  const boxX = 84;
  const boxY = height - 252;
  const boxW = width - 168;
  const boxH = 176;

  roundedRectPath(ctx, boxX, boxY, boxW, boxH, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = hexToRgba(theme.accent, 0.45);
  ctx.stroke();

  // Diary ruled notebook lines
  ctx.save();
  ctx.strokeStyle = hexToRgba(theme.accent, 0.2);
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  [78, 132].forEach((offsetY) => {
    ctx.beginPath();
    ctx.moveTo(boxX + 28, boxY + offsetY);
    ctx.lineTo(boxX + boxW - 28, boxY + offsetY);
    ctx.stroke();
  });
  ctx.restore();

  // Top of Diary Box: Mood Weather Icons & Date
  ctx.fillStyle = theme.accent;
  ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MOOD: ☀ ☁ ♡', boxX + 30, boxY + 32);

  if (card.toggles.showDate) {
    ctx.textAlign = 'right';
    ctx.fillText(`DATE: ${card.dateText}`, boxX + boxW - 30, boxY + 32);
  }

  // Handwritten Diary Title & Handle
  drawFittedText(
    ctx,
    card.title || 'dear diary, best day ever ♡',
    boxX + 30,
    boxY + 72,
    boxW - (card.toggles.showBarcode ? 216 : 60),
    {
      fontFamily:
        card.fontId === 'jakarta' ? '"Caveat", cursive' : theme.primaryFont,
      fontWeight: 700,
      maxFontSize: 52,
      minFontSize: 28,
      color: theme.text,
      align: 'left',
    }
  );

  if (card.subtitle) {
    drawFittedText(
      ctx,
      `written by ${card.subtitle}`,
      boxX + 30,
      boxY + 124,
      boxW - 220,
      {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontWeight: 600,
        maxFontSize: 22,
        color: hexToRgba(theme.text, 0.62),
        align: 'left',
      }
    );
  }

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      boxX + boxW - 178,
      boxY + 62,
      148,
      66,
      hexToRgba(theme.accent, 0.75),
      'DIARY-NOTE'
    );
  }
}
