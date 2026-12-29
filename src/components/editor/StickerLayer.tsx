import React, { useRef, useState } from 'react';
import { Copy, FlipHorizontal2, RotateCw, Trash2 } from 'lucide-react';
import {
  STICKER_BASE_WIDTH_RATIO,
  getStickerByKey,
} from '../../config/stickers';
import { useAudio } from '../../hooks/useAudio';
import { useSessionStore } from '../../state/useSessionStore';
import type { StickerItem } from '../../types/photobooth';

export interface StickerLayerProps {
  isInteractive: boolean;
  onManipulatingChange?: (isManipulating: boolean) => void;
}

const SNAP_THRESHOLD = 0.018;

export const StickerLayer: React.FC<StickerLayerProps> = ({
  isInteractive,
  onManipulatingChange,
}) => {
  const stickers = useSessionStore((s) => s.stickers);
  const selectedStickerId = useSessionStore((s) => s.selectedStickerId);
  const setSelectedStickerId = useSessionStore((s) => s.setSelectedStickerId);
  const updateSticker = useSessionStore((s) => s.updateSticker);
  const duplicateSticker = useSessionStore((s) => s.duplicateSticker);
  const removeSticker = useSessionStore((s) => s.removeSticker);
  const recordHistoryCheckpoint = useSessionStore(
    (s) => s.recordHistoryCheckpoint
  );
  const setActiveEditorTab = useSessionStore((s) => s.setActiveEditorTab);

  const audio = useAudio();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [snapX, setSnapX] = useState(false);
  const [snapY, setSnapY] = useState(false);

  const dragStateRef = useRef<{
    mode: 'move' | 'transform';
    stickerId: string;
    startClientX: number;
    startClientY: number;
    initialX: number;
    initialY: number;
    initialScale: number;
    initialRotation: number;
    centerClientX: number;
    centerClientY: number;
    startDist: number;
    startAngleDeg: number;
  } | null>(null);

  const beginMoveSticker = (
    e: React.PointerEvent<HTMLDivElement>,
    item: StickerItem
  ) => {
    e.stopPropagation();
    const container = containerRef.current;
    if (!container) return;

    if (!isInteractive) {
      setActiveEditorTab('sticker');
    }

    setSelectedStickerId(item.id);
    recordHistoryCheckpoint();
    onManipulatingChange?.(true);
    e.currentTarget.setPointerCapture(e.pointerId);

    dragStateRef.current = {
      mode: 'move',
      stickerId: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialX: item.x,
      initialY: item.y,
      initialScale: item.scale,
      initialRotation: item.rotation,
      centerClientX: 0,
      centerClientY: 0,
      startDist: 1,
      startAngleDeg: 0,
    };
  };

  const beginTransformSticker = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: StickerItem
  ) => {
    e.stopPropagation();
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const centerClientX = rect.left + item.x * rect.width;
    const centerClientY = rect.top + item.y * rect.height;

    const dx = e.clientX - centerClientX;
    const dy = e.clientY - centerClientY;
    const startDist = Math.max(12, Math.hypot(dx, dy));
    const startAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

    recordHistoryCheckpoint();
    onManipulatingChange?.(true);
    e.currentTarget.setPointerCapture(e.pointerId);

    dragStateRef.current = {
      mode: 'transform',
      stickerId: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialX: item.x,
      initialY: item.y,
      initialScale: item.scale,
      initialRotation: item.rotation,
      centerClientX,
      centerClientY,
      startDist,
      startAngleDeg,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const active = dragStateRef.current;
    const container = containerRef.current;
    if (!active || !container) return;

    e.stopPropagation();
    const rect = container.getBoundingClientRect();

    if (active.mode === 'move') {
      const deltaX = (e.clientX - active.startClientX) / rect.width;
      const deltaY = (e.clientY - active.startClientY) / rect.height;

      let nextX = Math.max(0.04, Math.min(0.96, active.initialX + deltaX));
      let nextY = Math.max(0.04, Math.min(0.96, active.initialY + deltaY));

      const isSnappedX = Math.abs(nextX - 0.5) < SNAP_THRESHOLD;
      const isSnappedY = Math.abs(nextY - 0.5) < SNAP_THRESHOLD;

      if (isSnappedX) nextX = 0.5;
      if (isSnappedY) nextY = 0.5;

      setSnapX(isSnappedX);
      setSnapY(isSnappedY);

      updateSticker(
        active.stickerId,
        { x: nextX, y: nextY },
        { recordHistory: false }
      );
    } else {
      const dx = e.clientX - active.centerClientX;
      const dy = e.clientY - active.centerClientY;
      const dist = Math.max(10, Math.hypot(dx, dy));
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

      const scaleFactor = dist / active.startDist;
      const nextScale = Math.max(
        0.4,
        Math.min(3.0, Number((active.initialScale * scaleFactor).toFixed(2)))
      );
      const nextRotation = Math.round(
        active.initialRotation + (angleDeg - active.startAngleDeg)
      );

      updateSticker(
        active.stickerId,
        { scale: nextScale, rotation: nextRotation },
        { recordHistory: false }
      );
    }
  };

  const endInteraction = () => {
    if (!dragStateRef.current) return;
    dragStateRef.current = null;
    setSnapX(false);
    setSnapY(false);
    onManipulatingChange?.(false);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={() => {
        if (isInteractive && selectedStickerId) {
          setSelectedStickerId(null);
        }
      }}
      className={[
        'absolute inset-0 z-25 overflow-hidden select-none',
        isInteractive ? 'pointer-events-auto' : 'pointer-events-none',
      ].join(' ')}
    >
      {/* Magnetic Snap-to-Center Guides */}
      {snapX && (
        <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 border-l border-dashed border-[#4A6B63]/85 z-10" />
      )}
      {snapY && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dashed border-[#4A6B63]/85 z-10" />
      )}

      {stickers.map((item) => {
        const def = getStickerByKey(item.stickerKey);
        if (!def) return null;

        const isSelected = isInteractive && selectedStickerId === item.id;
        const toolbarBelow = item.y < 0.22;

        return (
          <div
            key={item.id}
            style={{
              left: `${item.x * 100}%`,
              top: `${item.y * 100}%`,
              width: `${STICKER_BASE_WIDTH_RATIO * 100}%`,
              aspectRatio: '1 / 1',
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute pointer-events-auto touch-none"
          >
            {/* Rotated & Scaled Sticker Body */}
            <div
              onPointerDown={(e) => beginMoveSticker(e, item)}
              onPointerMove={handlePointerMove}
              onPointerUp={endInteraction}
              onPointerCancel={endInteraction}
              style={{
                transform: `rotate(${item.rotation}deg) scale(${item.scale})`,
              }}
              className={[
                'w-full h-full relative flex items-center justify-center cursor-grab active:cursor-grabbing rounded-2xl',
                isSelected
                  ? 'ring-1.5 ring-dashed ring-[#4A6B63] bg-white/10'
                  : '',
              ].join(' ')}
            >
              <svg
                viewBox={def.viewBox}
                style={{
                  transform: item.flipX ? 'scaleX(-1)' : undefined,
                }}
                className="w-full h-full drop-shadow-[0_2px_5px_rgba(0,0,0,0.12)] pointer-events-none"
                dangerouslySetInnerHTML={{ __html: def.svgBody }}
              />

              {/* Corner Resize & Rotate Handle */}
              {isSelected && (
                <button
                  type="button"
                  aria-label="Ubah ukuran & putar stiker"
                  onPointerDown={(e) => beginTransformSticker(e, item)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endInteraction}
                  onPointerCancel={endInteraction}
                  style={{
                    transform: `scale(${1 / Math.max(0.5, item.scale)})`,
                  }}
                  className="absolute -bottom-2.5 -right-2.5 w-6 h-6 rounded-full bg-[#1C1B19] text-white border-2 border-white shadow-md flex items-center justify-center touch-none"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Floating Quick Action Toolbar (Flip, Duplicate, Delete) */}
            {isSelected && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className={[
                  'absolute left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#1C1B19]/90 backdrop-blur-md text-white shadow-lg border border-white/15',
                  toolbarBelow ? 'top-full mt-3' : 'bottom-full mb-3',
                ].join(' ')}
              >
                <button
                  type="button"
                  title="Balik Horizontal"
                  onClick={() => {
                    audio.playTap();
                    updateSticker(item.id, { flipX: !item.flipX });
                  }}
                  className="p-1 rounded-lg hover:bg-white/20 transition-colors"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Duplikat Stiker"
                  onClick={() => {
                    audio.playPop();
                    duplicateSticker(item.id);
                  }}
                  className="p-1 rounded-lg hover:bg-white/20 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Hapus Stiker"
                  onClick={() => {
                    audio.playTap();
                    removeSticker(item.id);
                  }}
                  className="p-1 rounded-lg text-[#FCA5A5] hover:bg-white/20 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
