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

export function renderVintageFilm35mm(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Classic dark 35mm celluloid film negative stock base
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Left & Right 35mm Sprocket Perforation Rails
  const holeW = 40;
  const holeH = 28;
  const leftRailX = 36;
  const rightRailX = width - 36 - holeW;

  ctx.save();
  for (let y = 52; y < height - 52; y += 64) {
    roundedRectPath(ctx, leftRailX, y, holeW, holeH, 7);
    ctx.fillStyle = '#F4F1EA';
    ctx.fill();

    roundedRectPath(ctx, rightRailX, y, holeW, holeH, 7);
    ctx.fillStyle = '#F4F1EA';
    ctx.fill();
  }
  ctx.restore();

  // Amber Analog Edge Film Markings along outer rails
  ctx.save();
  ctx.fillStyle = theme.accent;
  ctx.font = '700 22px "VT323", monospace';
  ctx.textAlign = 'center';

  // Rotated film stock code on left rail
  ctx.save();
  ctx.translate(102, height * 0.5);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(
    'FOTOABUT 400  ·  KODACHROME SAFETY FILM  ·  5063',
    0,
    0
  );
  ctx.restore();

  // Top Film Roll Header
  const innerX = 136;
  const innerW = width - innerX * 2;

  ctx.textAlign = 'left';
  ctx.fillStyle = theme.accent;
  ctx.font = '700 28px "VT323", monospace';
  ctx.fillText('▶ ROLL #026 // 35MM ISO 400', innerX, 78);
  ctx.restore();

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - innerX, 46, rarity, 'right');
  }

  // Vertical Film Frames Strip
  const photoArea = {
    x: innerX,
    y: 112,
    w: innerW,
    h: height - 340,
  };

  const slots = computeSlotRects(
    photoArea,
    slotCount,
    24,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );
  const slotRad = card.toggles.roundedCorners ? 8 : 2;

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

    // Thin celluloid frame border
    ctx.strokeStyle = hexToRgba(theme.text, 0.22);
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    // Frame numbers: 01A, 02A, 03A, 04A (handles both 1-col strip and 2-col grid cleanly)
    const isLeftColumnInGrid = rect.x + rect.w < width * 0.56;
    if (isLeftColumnInGrid) {
      ctx.save();
      ctx.fillStyle = 'rgba(23, 22, 21, 0.72)';
      roundedRectPath(ctx, rect.x + 10, rect.y + 10, 62, 28, 6);
      ctx.fill();
      ctx.fillStyle = theme.accent;
      ctx.font = '700 22px "VT323", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${idx + 1}A ▲`, rect.x + 41, rect.y + 24);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(width - 100, rect.y + rect.h * 0.5);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = theme.accent;
      ctx.font = '700 26px "VT323", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`0${idx + 1}A  ▲`, 0, 0);
      ctx.restore();
    }

    // Classic 90s Quartz Orange Timestamp in Bottom-Right of Photo Frame
    if (card.toggles.showDate) {
      ctx.save();
      const stampText = `'${card.dateText.replace(/\./g, ' ')}`;
      ctx.font = '700 28px "VT323", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.shadowColor = 'rgba(245, 158, 11, 0.75)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#FFA424';
      ctx.fillText(stampText, rect.x + rect.w - 18, rect.y + rect.h - 14);
      ctx.restore();
    }
  });

  // Film Contact Sheet Footer Caption
  const footY = photoArea.y + photoArea.h + 58;
  drawFittedText(
    ctx,
    card.title || 'unfiltered 35mm roll',
    innerX,
    footY,
    innerW - (card.toggles.showBarcode ? 210 : 10),
    {
      fontFamily: theme.primaryFont,
      fontWeight: 700,
      maxFontSize: 50,
      minFontSize: 28,
      color: theme.text,
      align: 'left',
    }
  );

  if (card.subtitle) {
    drawFittedText(
      ctx,
      `${card.subtitle}   ·   DX 35MM NEGATIVE`,
      innerX,
      footY + 48,
      innerW - 210,
      {
        fontFamily: '"VT323", monospace',
        fontWeight: 400,
        maxFontSize: 28,
        color: theme.accent,
        align: 'left',
      }
    );
  }

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      width - innerX - 184,
      footY - 22,
      184,
      74,
      theme.accent,
      'DX-400-35MM'
    );
  }
}
