import React, { useCallback, useEffect, useRef } from 'react';
import { useSessionStore } from '../../state/useSessionStore';
import type { DoodleStroke } from '../../types/photobooth';

const REFERENCE_CARD_WIDTH = 360;

/**
 * Shared vector stroke renderer used identically by live DoodleLayer and high-res exportCard.ts.
 * Coordinates in `stroke.points` are normalized 0..1 relative to canvas width and height.
 */
export function renderDoodleStrokesOnCanvas(
  ctx: CanvasRenderingContext2D,
  strokes: DoodleStroke[],
  canvasWidth: number,
  canvasHeight: number
): void {
  const scaleFactor = canvasWidth / REFERENCE_CARD_WIDTH;

  strokes.forEach((stroke) => {
    if (!stroke.points || stroke.points.length === 0) return;

    ctx.save();
    const scaledSize = Math.max(1.5, stroke.size * scaleFactor);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = scaledSize;

    if (stroke.isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.fillStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      if (stroke.isGlow) {
        ctx.shadowColor = stroke.color;
        ctx.shadowBlur = scaledSize * 1.9;
      }
    }

    const pts = stroke.points;
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(
        pts[0].x * canvasWidth,
        pts[0].y * canvasHeight,
        scaledSize * 0.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0].x * canvasWidth, pts[0].y * canvasHeight);

    for (let i = 1; i < pts.length - 1; i += 1) {
      const currX = pts[i].x * canvasWidth;
      const currY = pts[i].y * canvasHeight;
      const nextX = pts[i + 1].x * canvasWidth;
      const nextY = pts[i + 1].y * canvasHeight;
      const midX = (currX + nextX) * 0.5;
      const midY = (currY + nextY) * 0.5;
      ctx.quadraticCurveTo(currX, currY, midX, midY);
    }

    const last = pts[pts.length - 1];
    ctx.lineTo(last.x * canvasWidth, last.y * canvasHeight);
    ctx.stroke();
    ctx.restore();
  });
}

export interface DoodleLayerProps {
  isInteractive: boolean;
  cardWidth?: number;
  cardHeight?: number;
  onDrawingChange?: (isDrawing: boolean) => void;
}

export const DoodleLayer: React.FC<DoodleLayerProps> = ({
  isInteractive,
  cardWidth = 1080,
  cardHeight = 1620,
  onDrawingChange,
}) => {
  const doodles = useSessionStore((s) => s.doodles);
  const doodleTool = useSessionStore((s) => s.doodleTool);
  const addDoodleStroke = useSessionStore((s) => s.addDoodleStroke);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<DoodleStroke | null>(null);

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const list = activeStrokeRef.current
      ? [...doodles, activeStrokeRef.current]
      : doodles;

    renderDoodleStrokesOnCanvas(ctx, list, canvas.width, canvas.height);
  }, [doodles]);

  const previewWidth = 720;
  const previewHeight = Math.max(
    480,
    Math.round(previewWidth * (cardHeight / Math.max(1, cardWidth)))
  );

  useEffect(() => {
    redrawAll();
  }, [redrawAll, previewWidth, previewHeight]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0.5, y: 0.5 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isInteractive) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    onDrawingChange?.(true);

    const pt = getNormalizedPoint(e);
    activeStrokeRef.current = {
      id: `ddl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: doodleTool.color,
      size: doodleTool.size,
      isEraser: doodleTool.isEraser,
      isGlow: doodleTool.isGlow,
      points: [pt],
    };
    redrawAll();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isInteractive || !activeStrokeRef.current) return;
    e.stopPropagation();

    const pt = getNormalizedPoint(e);
    const pts = activeStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);

    // Filter tiny sub-pixel jitter for cleaner stroke arrays
    if (dist < 0.0025) return;

    pts.push(pt);
    redrawAll();
  };

  const commitActiveStroke = () => {
    if (!activeStrokeRef.current) return;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    onDrawingChange?.(false);
    addDoodleStroke(finished);
  };

  return (
    <canvas
      ref={canvasRef}
      width={previewWidth}
      height={previewHeight}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={commitActiveStroke}
      onPointerCancel={commitActiveStroke}
      className={[
        'absolute inset-0 w-full h-full z-20',
        isInteractive
          ? 'pointer-events-auto cursor-crosshair touch-none'
          : 'pointer-events-none',
      ].join(' ')}
    />
  );
};
