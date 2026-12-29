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

function drawWashiTapeStrip(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  length: number,
  thickness: number,
  angleRad: number,
  color: string,
  striped: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  const hw = length * 0.5;
  const hh = thickness * 0.5;
  const jag = 5;

  // Serrated torn tape ends
  ctx.beginPath();
  ctx.moveTo(-hw, -hh);
  ctx.lineTo(hw, -hh);
  for (let y = -hh; y < hh; y += jag * 2) {
    ctx.lineTo(hw - jag, Math.min(hh, y + jag));
    ctx.lineTo(hw, Math.min(hh, y + jag * 2));
  }
  ctx.lineTo(-hw, hh);
  for (let y = hh; y > -hh; y -= jag * 2) {
    ctx.lineTo(-hw + jag, Math.max(-hh, y - jag));
    ctx.lineTo(-hw, Math.max(-hh, y - jag * 2));
  }
  ctx.closePath();

  ctx.fillStyle = hexToRgba(color, 0.72);
  ctx.fill();

  if (striped) {
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 3;
    for (let x = -hw - 20; x < hw + 20; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, -hh - 6);
      ctx.lineTo(x + 12, hh + 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function renderScrapbookTape(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Kraft / Cream Bullet-Journal Paper Base
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle Dotted Grid Texture
  ctx.save();
  ctx.fillStyle = hexToRgba(theme.text, 0.14);
  const gridStep = 34;
  for (let y = 34; y < height - 20; y += gridStep) {
    for (let x = 34; x < width - 20; x += gridStep) {
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Top Journal Memo Label Strip
  ctx.save();
  ctx.translate(220, 88);
  ctx.rotate(-0.018);
  roundedRectPath(ctx, -142, -28, 284, 56, 8);
  ctx.fillStyle = '#FFFDF9';
  ctx.shadowColor = 'rgba(0,0,0,0.08)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = theme.accent;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SCRAPBOOK MEMO ✦', 220, 88);

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - 78, 68, rarity, 'right');
  }

  // 4:3 Landscape Taped Photo Prints
  const photoArea = {
    x: 84,
    y: 158,
    w: width - 168,
    h: height - 418,
  };
  const mode = resolveSlotLayoutMode(card.layoutMode, slotCount);
  const slots = computeSlotRects(
    photoArea,
    slotCount,
    mode === 'strip' ? 36 : 30,
    mode
  );
  const slotRad = card.toggles.roundedCorners ? 10 : 2;
  const secondaryTapeColor = '#6B8F71';

  slots.forEach((rect, idx) => {
    // White instant-print paper border under each photo
    ctx.save();
    ctx.shadowColor = 'rgba(28, 24, 18, 0.14)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    roundedRectPath(
      ctx,
      rect.x - 10,
      rect.y - 10,
      rect.w + 20,
      rect.h + 20,
      slotRad + 4
    );
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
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

    // Diagonal Washi Tape Strips on Photo Corners
    const tapeColA = idx % 2 === 0 ? theme.accent : secondaryTapeColor;
    const tapeColB = idx % 2 === 0 ? secondaryTapeColor : theme.accent;

    drawWashiTapeStrip(
      ctx,
      rect.x + 22,
      rect.y + 4,
      104,
      28,
      -0.48,
      tapeColA,
      true
    );

    if (card.toggles.showBarcode) {
      drawWashiTapeStrip(
        ctx,
        rect.x + rect.w - 22,
        rect.y + rect.h - 4,
        96,
        26,
        -0.44,
        tapeColB,
        false
      );
    }
  });

  // Torn-Note Journal Footer Card
  const noteX = 84;
  const noteY = height - 222;
  const noteW = width - 168;
  const noteH = 152;

  ctx.save();
  ctx.shadowColor = 'rgba(28, 24, 18, 0.1)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundedRectPath(ctx, noteX, noteY, noteW, noteH, 14);
  ctx.fillStyle = '#FFFDF8';
  ctx.fill();
  ctx.restore();

  drawWashiTapeStrip(
    ctx,
    noteX + noteW * 0.5,
    noteY - 2,
    130,
    26,
    0.03,
    theme.accent,
    true
  );

  drawFittedText(
    ctx,
    card.title || 'kept in my journal',
    noteX + 34,
    noteY + 68,
    noteW - (card.toggles.showBarcode ? 236 : 68),
    {
      fontFamily: theme.primaryFont,
      fontWeight: 700,
      maxFontSize: 58,
      minFontSize: 30,
      color: theme.text,
      align: 'left',
    }
  );

  const subInfo = [
    card.subtitle || '@scrapbook.notes',
    card.toggles.showDate ? card.dateText : null,
  ]
    .filter(Boolean)
    .join('   ·   ');

  drawFittedText(ctx, subInfo, noteX + 36, noteY + 118, noteW - 240, {
    fontFamily: '"Plus Jakarta Sans", sans-serif',
    fontWeight: 600,
    maxFontSize: 22,
    color: theme.accent,
    align: 'left',
  });

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      noteX + noteW - 188,
      noteY + 42,
      156,
      74,
      hexToRgba(theme.text, 0.72),
      'MEMO-026'
    );
  }
}
