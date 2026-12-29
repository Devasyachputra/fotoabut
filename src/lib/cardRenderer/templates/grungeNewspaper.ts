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

export function renderGrungeNewspaper(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Vintage newsprint base + subtle aged vignette edges
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  const ageGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    width * 0.25,
    width * 0.5,
    height * 0.5,
    height * 0.72
  );
  ageGrad.addColorStop(0, 'rgba(255,255,255,0)');
  ageGrad.addColorStop(1, hexToRgba(theme.text, 0.08));
  ctx.fillStyle = ageGrad;
  ctx.fillRect(0, 0, width, height);

  const margin = 64;
  const contentW = width - margin * 2;

  // Broadsheet Top Double Rule & Masthead
  ctx.strokeStyle = theme.text;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(margin, 58);
  ctx.lineTo(width - margin, 58);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(margin, 67);
  ctx.lineTo(width - margin, 67);
  ctx.stroke();

  drawFittedText(
    ctx,
    'THE FOTOABUT CHRONICLE',
    width * 0.5,
    132,
    contentW,
    {
      fontFamily: '"Playfair Display", Georgia, serif',
      fontWeight: 700,
      maxFontSize: 62,
      color: theme.text,
      align: 'center',
    }
  );

  // Issue Metadata Strip
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(margin, 154);
  ctx.lineTo(width - margin, 154);
  ctx.moveTo(margin, 194);
  ctx.lineTo(width - margin, 194);
  ctx.stroke();

  ctx.fillStyle = hexToRgba(theme.text, 0.78);
  ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('VOL. XXVI · SPECIAL EDITION', margin + 4, 174);

  ctx.textAlign = 'right';
  ctx.fillText(
    card.toggles.showDate ? card.dateText : 'ARCHIVAL PRINT',
    width - margin - 4,
    174
  );

  // Editorial Bold Headline (User Title)
  drawFittedText(
    ctx,
    (card.title || 'BREAKING VIBE').toUpperCase(),
    margin,
    264,
    contentW,
    {
      fontFamily: theme.displayFont,
      fontWeight: 700,
      maxFontSize: 58,
      minFontSize: 30,
      color: theme.text,
      align: 'left',
    }
  );

  // Photo Editorial Layout (Hero + columns)
  const photoArea = {
    x: margin,
    y: 294,
    w: contentW,
    h: height - 530,
  };

  const slots = computeSlotRects(
    photoArea,
    slotCount,
    18,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );
  const slotRad = card.toggles.roundedCorners ? 8 : 0;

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
    ctx.strokeStyle = theme.text;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  });

  // Bottom Newspaper Columns & Barcode
  const botY = photoArea.y + photoArea.h + 26;
  ctx.strokeStyle = theme.text;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(margin, botY);
  ctx.lineTo(width - margin, botY);
  ctx.stroke();

  // Left Editorial Column Text
  ctx.fillStyle = theme.accent;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`BYLINE: ${card.subtitle || '@fotoabut'}`, margin, botY + 42);

  // Simulated clean editorial column lines for authentic broadsheet look
  ctx.fillStyle = hexToRgba(theme.text, 0.58);
  ctx.font = '400 20px "Playfair Display", Georgia, serif';
  const copyLines = [
    'Captured live on location in 100% authentic client-side resolution.',
    'Witnesses report unmistakable main-character energy throughout',
    'every single frame printed in today’s collector edition.',
  ];
  copyLines.forEach((line, idx) => {
    ctx.fillText(line, margin, botY + 78 + idx * 28, contentW - 250);
  });

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - margin, botY + 20, rarity, 'right');
  }

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      width - margin - 200,
      height - 102,
      200,
      52,
      theme.text,
      'ISSN 2026-VIBE'
    );
  }
}
