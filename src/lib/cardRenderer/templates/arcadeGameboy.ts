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

function drawConsoleDPad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  armLen: number,
  armThick: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = color;

  roundedRectPath(ctx, -armThick * 0.5, -armLen, armThick, armLen * 2, 8);
  ctx.fill();
  roundedRectPath(ctx, -armLen, -armThick * 0.5, armLen * 2, armThick, 8);
  ctx.fill();

  // Center thumb pivot indentation
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.arc(0, 0, armThick * 0.26, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.restore();
}

export function renderArcadeGameboy(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Retro Handheld Console Shell Body
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Outer Molded Shell Groove
  const shellPad = 34;
  roundedRectPath(
    ctx,
    shellPad,
    shellPad,
    width - shellPad * 2,
    height - shellPad * 2,
    card.toggles.roundedCorners ? 44 : 14
  );
  ctx.strokeStyle = hexToRgba(theme.text, 0.16);
  ctx.lineWidth = 4;
  ctx.stroke();

  // Recessed Dark Slate Screen Bezel
  const bezelX = 62;
  const bezelY = 66;
  const bezelW = width - 124;
  const bezelH = height - 356;

  ctx.save();
  roundedRectPath(ctx, bezelX, bezelY, bezelW, bezelH, 32);
  ctx.fillStyle = '#252732';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#15161D';
  ctx.stroke();
  ctx.restore();

  // Top Bezel Status Bar: Power LED + SCORE / LVL + Rarity
  ctx.beginPath();
  ctx.arc(bezelX + 36, bezelY + 42, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#EF4444';
  ctx.fill();

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('BATTERY', bezelX + 52, bezelY + 42);

  // Retro Pixel Arcade HUD Readout
  ctx.fillStyle = '#86EFAC';
  ctx.font = '700 28px "VT323", monospace';
  ctx.textAlign = 'center';
  const hudDate = card.toggles.showDate ? `  STAGE:${card.dateText}` : '';
  ctx.fillText(
    `SCORE:099850   LVL:26   ♥♥♥${hudDate}`,
    width * 0.5 + 16,
    bezelY + 42
  );

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, bezelX + bezelW - 24, bezelY + 22, rarity, 'right');
  }

  // 4:3 Landscape Game Screen Photo Area inside Bezel
  const photoArea = {
    x: bezelX + 30,
    y: bezelY + 78,
    w: bezelW - 60,
    h: bezelH - 156,
  };
  const slots = computeSlotRects(
    photoArea,
    slotCount,
    18,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );
  const slotRad = card.toggles.roundedCorners ? 14 : 4;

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
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.45)';
    ctx.stroke();

    // Mini Player Tag P1, P2, P3, P4
    ctx.fillStyle = 'rgba(21, 22, 29, 0.72)';
    roundedRectPath(ctx, rect.x + 10, rect.y + 10, 48, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.font = '700 22px "VT323", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`P${idx + 1}`, rect.x + 34, rect.y + 24);
  });

  // Screen Bottom Marquee Title inside Bezel
  drawFittedText(
    ctx,
    `▶ ${(card.title || 'PLAYER 1 READY').toUpperCase()}`,
    bezelX + 34,
    bezelY + bezelH - 28,
    bezelW - 240,
    {
      fontFamily:
        card.fontId === 'jakarta' ? '"VT323", monospace' : theme.displayFont,
      fontWeight: 700,
      maxFontSize: 42,
      minFontSize: 24,
      color: '#F8FAFC',
      align: 'left',
    }
  );

  if (card.subtitle) {
    ctx.fillStyle = '#A78BFA';
    ctx.font = '700 24px "VT323", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      card.subtitle,
      bezelX + bezelW - 34,
      bezelY + bezelH - 30
    );
  }

  // Handheld Console Lower Control Deck: D-Pad + SELECT/START + A/B Buttons
  const deckCenterY = bezelY + bezelH + 144;

  // Left: Tactile D-Pad
  drawConsoleDPad(ctx, 184, deckCenterY, 74, 46, '#272935');

  // Center: Brand Label + SELECT / START Pills or Barcode
  ctx.fillStyle = theme.accent;
  ctx.font = '800 24px "Syne", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOTOABUT · ADVANCE', width * 0.5, bezelY + bezelH + 54);

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      width * 0.5 - 95,
      deckCenterY + 14,
      190,
      46,
      hexToRgba(theme.text, 0.72),
      'SELECT   ·   START'
    );
  } else {
    [-46, 46].forEach((offsetX) => {
      ctx.save();
      ctx.translate(width * 0.5 + offsetX, deckCenterY + 26);
      ctx.rotate(-0.38);
      roundedRectPath(ctx, -32, -9, 64, 18, 9);
      ctx.fillStyle = '#6B7280';
      ctx.fill();
      ctx.restore();
    });
  }

  // Right: Classic Angled B & A Console Buttons
  const btnPositions: Array<{ x: number; y: number; label: string }> = [
    { x: width - 236, y: deckCenterY + 24, label: 'B' },
    { x: width - 144, y: deckCenterY - 22, label: 'A' },
  ];

  btnPositions.forEach((btn) => {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.arc(btn.x, btn.y, 36, 0, Math.PI * 2);
    ctx.fillStyle = theme.accent;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(btn.label, btn.x, btn.y + 1);
  });
}
