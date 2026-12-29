import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { Lock, Sparkles } from 'lucide-react';
import { getCardDimensions } from '../../config/cardTemplates';
import { renderCardToCanvas } from '../../lib/cardRenderer/renderCard';
import { useSessionStore } from '../../state/useSessionStore';
import { DoodleLayer } from './DoodleLayer';
import { StickerLayer } from './StickerLayer';

export interface CardStageProps {
  compact?: boolean;
}

const MAX_TILT_DEG = 11.5;

export const CardStage: React.FC<CardStageProps> = ({ compact = false }) => {
  const shots = useSessionStore((s) => s.shots);
  const slotCount = useSessionStore((s) => s.slotCount);
  const card = useSessionStore((s) => s.card);
  const rarity = useSessionStore((s) => s.rarity);
  const activeEditorTab = useSessionStore((s) => s.activeEditorTab);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isManipulatingLayer, setIsManipulatingLayer] = useState(false);

  const { width: cardWidth, height: cardHeight } = getCardDimensions(
    card.templateId,
    slotCount,
    card.layoutMode
  );

  // Smart Lock: automatically pause 3D tilt during Sticker or Doodle editing
  const isTiltLocked =
    activeEditorTab === 'doodle' ||
    activeEditorTab === 'sticker' ||
    isManipulatingLayer;

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);

  const rotateX = useSpring(rawRotateX, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rawRotateY, { stiffness: 260, damping: 24 });

  // Reset tilt smoothly whenever Smart Lock engages
  useEffect(() => {
    if (isTiltLocked) {
      rawRotateX.set(0);
      rawRotateY.set(0);
      const el = stageRef.current;
      if (el) {
        el.style.setProperty('--holo-x', '50%');
        el.style.setProperty('--holo-y', '50%');
        el.style.setProperty('--holo-angle', '128deg');
      }
    }
  }, [isTiltLocked, rawRotateX, rawRotateY]);

  // Re-render high-res procedural card canvas whenever customization, shots, or rarity change
  useEffect(() => {
    let cancelled = false;
    const canvas = cardCanvasRef.current;
    if (!canvas) return;

    void (async () => {
      if (cancelled) return;
      await renderCardToCanvas({
        canvas,
        shots,
        slotCount,
        card,
        rarity,
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [card, rarity, shots, slotCount]);

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isTiltLocked) return;
    const el = stageRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    const tiltY = (normX - 0.5) * 2 * MAX_TILT_DEG;
    const tiltX = (0.5 - normY) * 2 * MAX_TILT_DEG;
    rawRotateX.set(tiltX);
    rawRotateY.set(tiltY);

    const holoAngle = 115 + (normX - 0.5) * 56;
    el.style.setProperty('--holo-x', `${(normX * 100).toFixed(1)}%`);
    el.style.setProperty('--holo-y', `${(normY * 100).toFixed(1)}%`);
    el.style.setProperty('--holo-angle', `${holoAngle.toFixed(1)}deg`);
  };

  const handleStagePointerLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
    const el = stageRef.current;
    if (el) {
      el.style.setProperty('--holo-x', '50%');
      el.style.setProperty('--holo-y', '50%');
      el.style.setProperty('--holo-angle', '128deg');
    }
  };

  const borderRadiusCss = card.toggles.roundedCorners ? '1.15rem' : '0.25rem';

  // Fit both tall vertical photostrips and compact 2x2 cards harmoniously inside the mobile stage
  const maxStageHeight = compact ? 236 : 408;
  const maxStageWidth = compact ? 216 : 296;
  const computedStageWidth = Math.round(
    Math.min(maxStageWidth, maxStageHeight * (cardWidth / cardHeight))
  );

  return (
    <div className="relative flex flex-col items-center justify-center py-1">
      {/* Subtle Smart Lock Indicator Pill */}
      {isTiltLocked && (
        <div className="mb-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECEAE3] text-[#5E5B54] text-[10px] font-semibold">
          <Lock className="w-2.5 h-2.5 text-[#4A6B63]" />
          <span>
            3D Tilt Terkunci · Mode{' '}
            {activeEditorTab === 'doodle' ? 'Doodle' : 'Stiker'} Presisi
          </span>
        </div>
      )}

      {/* 3D Perspective Stage Wrapper */}
      <div
        style={{
          perspective: '1150px',
          width: `${computedStageWidth}px`,
        }}
        className="flex items-center justify-center transition-[width] duration-200 max-w-full"
      >
        <motion.div
          ref={stageRef}
          onPointerMove={handleStagePointerMove}
          onPointerLeave={handleStagePointerLeave}
          style={{
            rotateX,
            rotateY,
            transformStyle: 'preserve-3d',
            borderRadius: borderRadiusCss,
            aspectRatio: `${cardWidth} / ${cardHeight}`,
          }}
          className="relative w-full shadow-[0_24px_50px_-14px_rgba(28,27,25,0.24),0_6px_16px_-4px_rgba(28,27,25,0.08)] bg-white overflow-hidden ring-1 ring-black/10 select-none"
        >
          {/* Layer 1: High-Resolution Procedural Card Canvas */}
          <canvas
            ref={cardCanvasRef}
            width={cardWidth}
            height={cardHeight}
            className="w-full h-full block object-contain pointer-events-none"
          />

          {/* Layer 2: Interactive Normalized Doodle Canvas */}
          <DoodleLayer
            isInteractive={activeEditorTab === 'doodle'}
            cardWidth={cardWidth}
            cardHeight={cardHeight}
            onDrawingChange={setIsManipulatingLayer}
          />

          {/* Layer 3: Interactive Normalized Vector Sticker Layer */}
          <StickerLayer
            isInteractive={activeEditorTab === 'sticker'}
            onManipulatingChange={setIsManipulatingLayer}
          />

          {/* Layer 4: Rarity Holographic Foil Shimmer */}
          {rarity === 'rare' && <div className="holo-layer holo-rare z-30" />}
          {rarity === 'epic' && <div className="holo-layer holo-epic z-30" />}
          {rarity === 'ssr' && (
            <>
              <div className="holo-layer holo-ssr z-30" />
              <div className="holo-layer holo-ssr-glint z-30" />
              <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
                <Sparkles
                  className="w-4 h-4 text-amber-200/90 absolute top-4 right-4"
                  style={{ animation: 'sparkle-pulse 2.4s ease-in-out infinite' }}
                />
                <Sparkles
                  className="w-3.5 h-3.5 text-pink-200/90 absolute bottom-10 left-4"
                  style={{
                    animation: 'sparkle-pulse 2.9s ease-in-out 0.7s infinite',
                  }}
                />
                <Sparkles
                  className="w-3 h-3 text-sky-100/90 absolute top-1/3 left-5"
                  style={{
                    animation: 'sparkle-pulse 3.2s ease-in-out 1.3s infinite',
                  }}
                />
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
};
