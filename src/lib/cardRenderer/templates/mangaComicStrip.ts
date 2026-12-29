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

function drawHalftoneCorner(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  w: number,
  h: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  const step = 18;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const fade = 1 - (x / w + y / h) * 0.5;
      if (fade <= 0.1) continue;
      ctx.beginPath();
      ctx.arc(startX + x, startY + y, fade * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderMangaComicStrip(rc: TemplateRenderContext): void {
  const { ctx, width, height, card, rarity, shots, images, slotCount, theme } = rc;

  // Manga off-white paper
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Screentone Halftone Corners
  drawHalftoneCorner(ctx, 26, 26, 280, 240, hexToRgba(theme.text, 0.14));
  drawHalftoneCorner(
    ctx,
    width - 280,
    height - 260,
    260,
    240,
    hexToRgba(theme.accent, 0.2)
  );

  // Subtle Diagonal Action Speed Lines in Background
  ctx.save();
  ctx.strokeStyle = hexToRgba(theme.text, 0.08);
  ctx.lineWidth = 2;
  for (let i = -height; i < width + height; i += 46) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - 220, height);
    ctx.stroke();
  }
  ctx.restore();

  // Outer Manga Page Ink Frame
  const pad = 56;
  ctx.strokeStyle = theme.text;
  ctx.lineWidth = 6;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  // Chapter Header Strip
  ctx.fillStyle = theme.text;
  ctx.fillRect(pad, pad, width - pad * 2, 64);

  ctx.fillStyle = theme.bg;
  ctx.font = '800 24px "Syne", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHAPTER 026 // FOTOABUT COMICS', pad + 24, pad + 32);

  if (card.toggles.showDate) {
    ctx.textAlign = 'right';
    ctx.font = '700 22px "VT323", monospace';
    ctx.fillText(`VOL. ${card.dateText}`, width - pad - 24, pad + 32);
  }

  // Bold Black-Ink Manga Photo Panels
  const photoArea = {
    x: pad + 28,
    y: pad + 92,
    w: width - (pad + 28) * 2,
    h: height - 470,
  };

  const slots = computeSlotRects(
    photoArea,
    slotCount,
    20,
    resolveSlotLayoutMode(card.layoutMode, slotCount)
  );

  slots.forEach((rect, idx) => {
    // Hard comic panel drop ink border
    ctx.fillStyle = theme.text;
    ctx.fillRect(rect.x + 7, rect.y + 7, rect.w, rect.h);

    drawImageCoverWithTransform(
      ctx,
      images[idx] ?? null,
      rect,
      shots[idx]?.transform ?? DEFAULT_SLOT_TRANSFORM,
      idx,
      theme,
      0
    );

    ctx.lineWidth = 5;
    ctx.strokeStyle = theme.text;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    // Panel Episode Number Tag in corner
    ctx.fillStyle = theme.text;
    ctx.fillRect(rect.x, rect.y, 48, 36);
    ctx.fillStyle = theme.bg;
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${idx + 1}`, rect.x + 24, rect.y + 19);
  });

  // Comic Speech Bubble for Caption at Bottom
  const bubX = pad + 34;
  const bubY = photoArea.y + photoArea.h + 40;
  const bubW = width - (pad + 34) * 2;
  const bubH = 166;

  ctx.save();
  // Speech bubble shadow
  roundedRectPath(ctx, bubX + 8, bubY + 8, bubW, bubH, 42);
  ctx.fillStyle = theme.accent;
  ctx.fill();

  // Speech bubble body + upward pointer tail
  roundedRectPath(ctx, bubX, bubY, bubW, bubH, 42);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = theme.text;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(bubX + 90, bubY);
  ctx.lineTo(bubX + 114, bubY - 26);
  ctx.lineTo(bubX + 138, bubY);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawFittedText(
    ctx,
    `“${(card.title || 'MAIN CHARACTER!').toUpperCase()}”`,
    bubX + bubW * 0.5,
    bubY + 76,
    bubW - 80,
    {
      fontFamily: theme.displayFont,
      fontWeight: 800,
      maxFontSize: 48,
      minFontSize: 26,
      color: theme.text,
      align: 'center',
    }
  );

  if (card.subtitle) {
    drawFittedText(
      ctx,
      `STORY BY ${card.subtitle.toUpperCase()}`,
      bubX + bubW * 0.5,
      bubY + 126,
      bubW - 120,
      {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontWeight: 700,
        maxFontSize: 22,
        color: theme.accent,
        align: 'center',
      }
    );
  }

  if (card.toggles.showRarityBadge) {
    drawRarityStamp(ctx, width - pad - 28, height - pad - 56, rarity, 'right');
  }

  if (card.toggles.showBarcode) {
    drawBarcode(
      ctx,
      pad + 34,
      height - pad - 56,
      190,
      38,
      theme.text
    );
  }
}
