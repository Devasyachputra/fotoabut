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

export function renderY2kCyberChrome(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Metallic Cyber Chrome background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, theme.bg);
  bgGrad.addColorStop(0.5, '#FFFFFF');
  bgGrad.addColorStop(1, hexToRgba(theme.accent, 0.22));
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Y2K Orbital ellipses in background
  ctx.save();
  ctx.strokeStyle = hexToRgba(theme.accent, 0.22);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.48, 490, 220, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.48, 470, 190, 0.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer Chrome Bevel Frame
  const outerPad = 38;
  roundedRectPath(
    ctx,
    outerPad,
    outerPad,
    width - outerPad * 2,
    height - outerPad * 2,
    card.toggles.roundedCorners ? 36 : 10
  );
  const chromeStroke = ctx.createLinearGradient(0, 0, width, height);
  chromeStroke.addColorStop(0, theme.accent);
  chromeStroke.addColorStop(0.45, '#B8C4D9');
  chromeStroke.addColorStop(1, theme.text);
  ctx.lineWidth = 5;
  ctx.strokeStyle = chromeStroke;
  ctx.stroke();

  // Top Cyber OS Window Header Bar
  const barX = 68;
  const barY = 66;
  const barW = width - 136;
  roundedRectPath(ctx, barX, barY, barW, 56, 28);
  const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  barGrad.addColorStop(0, theme.text);
  barGrad.addColorStop(1, theme.accent);
  ctx.fillStyle = barGrad;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦ FOTOABUT_OS // CYBER.2000', barX + 26, barY + 28);

  // Window control dots
  [0, 1, 2].forEach((d) => {
    ctx.beginPath();
    ctx.arc(barX + barW - 30 - d * 22, barY + 28, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = d === 0 ? '#FFFFFF' : 'rgba(255,255,255,0.45)';
    ctx.fill();
  });

  // Photo Slots
  const photoArea = {
    x: 72,
    y: 150,
    w: width - 144,
    h: height - 425,
  };
  const slots = computeSlotRects(
    photoArea,
    slotCount,
    22,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );
  const slotRad = card.toggles.roundedCorners ? 24 : 6;

  slots.forEach((rect, idx) => {
    // Chrome outer glow border around each slot
    ctx.save();
    roundedRectPath(ctx, rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8, slotRad + 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = hexToRgba(theme.accent, 0.55);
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

  // Y2K 4-point Chrome Stars Ornaments
  if (card.toggles.showBarcode) {
    drawSparkleStar(ctx, 82, photoArea.y + 8, 30, 8, theme.accent);
    drawSparkleStar(
      ctx,
      width - 80,
      photoArea.y + photoArea.h - 10,
      34,
      9,
      theme.accent
    );
    drawSparkleStar(
      ctx,
      width - 122,
      photoArea.y + photoArea.h - 46,
      16,
      4,
      theme.text
    );
  }

  // Footer Chrome Plaque
  const footY = photoArea.y + photoArea.h + 36;
  drawFittedText(ctx, card.title || 'CYBER VIBE', 74, footY + 56, width - 340, {
    fontFamily: theme.displayFont,
    fontWeight: 800,
    maxFontSize: 54,
    minFontSize: 28,
    color: theme.text,
    align: 'left',
  });

  if (card.subtitle) {
    drawFittedText(ctx, card.subtitle, 74, footY + 102, width - 360, {
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontWeight: 600,
      maxFontSize: 25,
      color: theme.accent,
      align: 'left',
    });
  }

  if (card.toggles.showDate) {
    ctx.fillStyle = hexToRgba(theme.text, 0.58);
    ctx.font = '700 22px "VT323", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`SYS.DATE // ${card.dateText}`, 74, height - 68);
  }

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - 72, footY + 18, rarity, 'right');
  }

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      width - 266,
      height - 112,
      194,
      48,
      theme.text,
      'Y2K-CHROME-026'
    );
  }
}
