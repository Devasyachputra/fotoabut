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

function drawStickerHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  stroke: string,
  rotRad: number = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotRad);
  const s = size / 60;
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.bezierCurveTo(-34, 4, -40, -22, -20, -32);
  ctx.bezierCurveTo(-6, -38, 0, -24, 0, -16);
  ctx.bezierCurveTo(0, -24, 6, -38, 20, -32);
  ctx.bezierCurveTo(40, -22, 34, 4, 0, 26);
  ctx.closePath();

  // White die-cut sticker rim
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function drawPillSticker(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  label: string,
  bg: string,
  ink: string,
  rotRad: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotRad);
  ctx.font = '800 20px "Syne", "Plus Jakarta Sans", sans-serif';
  const w = ctx.measureText(label).width + 34;
  const h = 38;

  roundedRectPath(ctx, -w * 0.5 - 4, -h * 0.5 - 4, w + 8, h + 8, 23);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  roundedRectPath(ctx, -w * 0.5, -h * 0.5, w, h, 19);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = ink;
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

export function renderY2kStickerBomb(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Vibrant Y2K base + playful polka-dot pop backdrop
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.fillStyle = hexToRgba(theme.accent, 0.14);
  for (let y = 30; y < height; y += 48) {
    for (let x = (y % 96 === 30 ? 24 : 48); x < width; x += 48) {
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Thick Retro Outer Sticker Frame
  const pad = 44;
  const rad = card.toggles.roundedCorners ? 36 : 8;
  roundedRectPath(ctx, pad + 8, pad + 8, width - pad * 2, height - pad * 2, rad);
  ctx.fillStyle = theme.text;
  ctx.fill();

  roundedRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, rad);
  ctx.fillStyle = theme.bg;
  ctx.fill();
  ctx.lineWidth = 5.5;
  ctx.strokeStyle = theme.text;
  ctx.stroke();

  // Neon Checkered Top Strip inside frame
  ctx.save();
  roundedRectPath(ctx, pad + 18, pad + 20, width - (pad + 18) * 2, 58, 22);
  ctx.fillStyle = theme.accent;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = theme.text;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 24px "Syne", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ Y2K STICKER CLUB ★', pad + 44, pad + 49);
  ctx.restore();

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - pad - 24, pad + 29, rarity, 'right');
  }

  // 4:3 Landscape Photo Slots with Die-Cut Neon Outlines
  const photoArea = {
    x: 82,
    y: 146,
    w: width - 164,
    h: height - 386,
  };
  const slots = computeSlotRects(
    photoArea,
    slotCount,
    24,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );
  const slotRad = card.toggles.roundedCorners ? 22 : 4;
  const stickerColors = [theme.accent, '#C4F82A', '#38BDF8', '#FACC15'];

  slots.forEach((rect, idx) => {
    const popCol = stickerColors[idx % stickerColors.length];

    // Die-cut white + neon + bold ink outline
    roundedRectPath(
      ctx,
      rect.x - 8,
      rect.y - 8,
      rect.w + 16,
      rect.h + 16,
      slotRad + 6
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.text;
    ctx.stroke();

    roundedRectPath(
      ctx,
      rect.x + 6,
      rect.y + 6,
      rect.w,
      rect.h,
      slotRad
    );
    ctx.fillStyle = popCol;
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

  // Sticker-Bomb Marginalia Ornaments (Hearts, Stars, Mini Badges)
  if (card.toggles.showBarcode && slots.length > 0) {
    const first = slots[0];
    const last = slots[slots.length - 1];

    drawStickerHeart(
      ctx,
      first.x + 18,
      first.y + 12,
      46,
      theme.accent,
      theme.text,
      -0.25
    );
    drawPillSticker(
      ctx,
      first.x + first.w - 48,
      first.y + 14,
      'XOXO!',
      '#C4F82A',
      theme.text,
      0.16
    );
    drawStickerHeart(
      ctx,
      last.x + last.w - 18,
      last.y + last.h - 16,
      44,
      '#38BDF8',
      theme.text,
      0.22
    );
    drawPillSticker(
      ctx,
      last.x + 58,
      last.y + last.h - 12,
      'SO COOL ★',
      '#FACC15',
      theme.text,
      -0.14
    );

    drawSparkleStar(ctx, 74, photoArea.y + photoArea.h * 0.5, 26, 8, theme.accent, 0.2);
    drawSparkleStar(
      ctx,
      width - 72,
      photoArea.y + photoArea.h * 0.36,
      28,
      8,
      '#FACC15',
      -0.18
    );
  }

  // Bold Die-Cut Caption Plaque at Bottom
  const footY = height - 210;
  roundedRectPath(ctx, 82, footY, width - 164, 134, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = theme.text;
  ctx.stroke();

  drawFittedText(
    ctx,
    card.title || 'SUPER VIBE!',
    112,
    footY + 62,
    width - (card.toggles.showBarcode ? 410 : 224),
    {
      fontFamily: theme.displayFont,
      fontWeight: 800,
      maxFontSize: 50,
      minFontSize: 26,
      color: theme.text,
      align: 'left',
    }
  );

  const metaText = [
    card.subtitle || '@y2k.club',
    card.toggles.showDate ? card.dateText : null,
  ]
    .filter(Boolean)
    .join('  ★  ');

  drawFittedText(ctx, metaText, 112, footY + 106, width - 410, {
    fontFamily: '"Plus Jakarta Sans", sans-serif',
    fontWeight: 700,
    maxFontSize: 23,
    color: theme.accent,
    align: 'left',
  });

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      width - 282,
      footY + 28,
      172,
      78,
      theme.text,
      'STICKER-2000'
    );
  }
}
