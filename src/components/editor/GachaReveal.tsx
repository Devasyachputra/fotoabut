import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Aperture, ArrowRight, FastForward, Sparkles } from 'lucide-react';
import { getCardDimensions } from '../../config/cardTemplates';
import { RARITY_META } from '../../config/fonts';
import { useAudio } from '../../hooks/useAudio';
import { renderCardToCanvas } from '../../lib/cardRenderer/renderCard';
import { useSessionStore } from '../../state/useSessionStore';
import { Button } from '../ui';
import { RarityBadge } from './RarityBadge';

type GachaPhase = 'anticipation' | 'burst' | 'revealed';

interface ConfettiPiece {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  color: string;
  size: number;
}

const CONFETTI_PALETTE = [
  '#4A6B63',
  '#FBBF24',
  '#F472B6',
  '#818CF8',
  '#34D399',
  '#FB923C',
];

export const GachaReveal: React.FC = () => {
  const shots = useSessionStore((s) => s.shots);
  const slotCount = useSessionStore((s) => s.slotCount);
  const card = useSessionStore((s) => s.card);
  const rarity = useSessionStore((s) => s.rarity);
  const setScreen = useSessionStore((s) => s.setScreen);

  const audio = useAudio();
  const revealCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const [phase, setPhase] = useState<GachaPhase>('anticipation');
  const rarityMeta = RARITY_META[rarity];
  const { width: cardWidth, height: cardHeight } = getCardDimensions(
    card.templateId,
    slotCount,
    card.layoutMode
  );
  const stageWidthPx = Math.round(
    Math.min(280, 412 * (cardWidth / cardHeight))
  );

  const confettiPieces = useMemo<ConfettiPiece[]>(() => {
    return Array.from({ length: 22 }).map((_, i) => {
      const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.14;
      const dist = 115 + (i % 4) * 42;
      return {
        id: i,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 20,
        rot: (i % 2 === 0 ? 1 : -1) * (120 + i * 18),
        color: CONFETTI_PALETTE[i % CONFETTI_PALETTE.length],
        size: 7 + (i % 3) * 3,
      };
    });
  }, []);

  // Pre-render the user's card onto the hidden back face so flip reveal is instant
  useEffect(() => {
    const canvas = revealCanvasRef.current;
    if (!canvas) return;
    void renderCardToCanvas({
      canvas,
      shots,
      slotCount,
      card,
      rarity,
    });
  }, [card, rarity, shots, slotCount]);

  const clearScheduledTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  // Run 3-phase Gacha timeline: Anticipation (0-0.82s) -> Burst (0.82-1.22s) -> 3D Flip (1.22s+)
  useEffect(() => {
    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    // Rising anticipation pulse ticks
    [100, 280, 440, 580, 700].forEach((ms, idx) => {
      schedule(() => audio.playGachaTick(idx / 4), ms);
    });

    // Phase 2: Burst + Flash + Confetti
    schedule(() => {
      setPhase('burst');
      audio.playGachaBurst();
    }, 820);

    // Phase 3: 3D Flip + Rarity Fanfare Chime
    schedule(() => {
      setPhase('revealed');
      audio.playGachaReveal(rarity);
    }, 1220);

    return () => {
      clearScheduledTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSkip = () => {
    clearScheduledTimers();
    if (phase !== 'revealed') {
      setPhase('revealed');
      audio.playGachaReveal(rarity);
    } else {
      audio.playTap();
      setScreen('editor');
    }
  };

  const handleContinueToEditor = () => {
    clearScheduledTimers();
    audio.playPop();
    setScreen('editor');
  };

  return (
    <div className="relative flex-1 flex flex-col items-center justify-between py-3 min-h-[540px] select-none">
      {/* Top Row: Gacha Status & Skip Button */}
      <div className="w-full flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECEAE3] text-xs font-semibold text-[#5E5B54]">
          <Sparkles className="w-3.5 h-3.5 text-[#4A6B63]" />
          <span>
            {phase === 'revealed'
              ? 'Kartu Berhasil Dicetak!'
              : 'Mencetak Kartu Gacha...'}
          </span>
        </div>

        {phase !== 'revealed' && (
          <button
            type="button"
            onClick={handleSkip}
            className="tactile-pill inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#5E5B54] hover:text-[#1C1B19]"
          >
            <span>Skip</span>
            <FastForward className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Center Stage: Aura + Burst Confetti + 3D Flipping Card */}
      <div className="relative flex flex-col items-center justify-center my-auto py-4 w-full">
        {/* Ambient Rarity Glow Aura */}
        <motion.div
          animate={
            phase === 'anticipation'
              ? { scale: [0.92, 1.08, 0.96, 1.14], opacity: [0.35, 0.7, 0.5, 0.85] }
              : { scale: 1.12, opacity: 0.55 }
          }
          transition={{ duration: 0.82, ease: 'easeInOut' }}
          style={{ backgroundColor: rarityMeta.accentColor }}
          className="pointer-events-none absolute w-64 h-80 rounded-full blur-3xl opacity-45"
        />

        {/* Burst Phase Soft White Flash */}
        <AnimatePresence>
          {phase === 'burst' && (
            <motion.div
              key="gacha-burst-flash"
              initial={{ opacity: 0.92, scale: 0.85 }}
              animate={{ opacity: 0, scale: 1.45 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="pointer-events-none absolute w-72 h-96 rounded-3xl bg-white blur-xl z-30"
            />
          )}
        </AnimatePresence>

        {/* Lightweight Geometric Confetti Particles */}
        {(phase === 'burst' || phase === 'revealed') && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-25 overflow-visible">
            {confettiPieces.map((p) => (
              <motion.span
                key={p.id}
                initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
                animate={{
                  x: p.dx,
                  y: p.dy,
                  scale: [0, 1.15, 0.75],
                  opacity: [1, 1, 0],
                  rotate: p.rot,
                }}
                transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  width: p.size,
                  height: p.size * 0.65,
                  backgroundColor: p.color,
                }}
                className="absolute rounded-xs"
              />
            ))}
          </div>
        )}

        {/* 3D Perspective Card Container */}
        <div
          style={{
            perspective: '1200px',
            width: `${stageWidthPx}px`,
          }}
          className="max-w-full"
        >
          <motion.div
            animate={
              phase === 'anticipation'
                ? {
                    x: [0, -4, 5, -6, 7, -9, 9, -6, 0],
                    rotateZ: [0, -1.5, 1.8, -2.5, 2.8, -3.2, 3.2, -1.5, 0],
                    scale: [1, 1.02, 1.04],
                    rotateY: 0,
                  }
                : phase === 'burst'
                  ? {
                      x: 0,
                      rotateZ: 0,
                      scale: 1.06,
                      rotateY: 90,
                    }
                  : {
                      x: 0,
                      rotateZ: 0,
                      scale: 1,
                      rotateY: 180,
                    }
            }
            transition={
              phase === 'anticipation'
                ? { duration: 0.8, ease: 'easeIn' }
                : phase === 'burst'
                  ? { duration: 0.32, ease: 'easeIn' }
                  : { type: 'spring', stiffness: 210, damping: 22 }
            }
            style={{
              transformStyle: 'preserve-3d',
              aspectRatio: `${cardWidth} / ${cardHeight}`,
            }}
            className="relative w-full"
          >
            {/* FRONT FACE (0deg): Sealed Mystery Pack Back */}
            <div
              style={{ backfaceVisibility: 'hidden' }}
              className="absolute inset-0 rounded-3xl bg-[#1C1B19] text-[#F6F5F0] border-2 border-white/15 shadow-2xl p-5 flex flex-col items-center justify-between overflow-hidden"
            >
              <div
                style={{
                  background: `radial-gradient(circle at 50% 45%, ${rarityMeta.accentColor}55, transparent 70%)`,
                }}
                className="pointer-events-none absolute inset-0"
              />

              <span className="relative z-10 text-[10px] font-bold tracking-[0.25em] uppercase text-white/60">
                FOTOABUT FOIL PACK
              </span>

              <div className="relative z-10 flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-xs">
                  <Aperture className="w-8 h-8 text-white" />
                </div>
                <span className="text-xs font-semibold tracking-widest uppercase text-white/80">
                  DEVELOPING...
                </span>
              </div>

              <span className="relative z-10 text-[10px] font-mono text-white/45">
                SERIES 026 · INSTANT PULL
              </span>
            </div>

            {/* BACK FACE (180deg): Revealed High-Res Custom Card */}
            <div
              onClick={phase === 'revealed' ? handleContinueToEditor : undefined}
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                borderRadius: card.toggles.roundedCorners ? '1.35rem' : '0.25rem',
              }}
              className="absolute inset-0 bg-white shadow-[0_26px_54px_-14px_rgba(28,27,25,0.28)] overflow-hidden ring-1 ring-black/10 cursor-pointer"
            >
              <canvas
                ref={revealCanvasRef}
                width={cardWidth}
                height={cardHeight}
                className="w-full h-full block object-contain"
              />
              {rarity === 'rare' && <div className="holo-layer holo-rare" />}
              {rarity === 'epic' && <div className="holo-layer holo-epic" />}
              {rarity === 'ssr' && (
                <>
                  <div className="holo-layer holo-ssr" />
                  <div className="holo-layer holo-ssr-glint" />
                </>
              )}
            </div>
          </motion.div>
        </div>

        {/* Stamped Rarity Badge & Finish Description once Revealed */}
        <div className="h-16 mt-4 flex flex-col items-center justify-center">
          {phase === 'revealed' && (
            <>
              <RarityBadge rarity={rarity} animateStamp size="md" />
              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="text-xs text-[#5E5B54] mt-1.5 font-medium"
              >
                Bonus Efek: <strong className="text-[#1C1B19]">{rarityMeta.finishName}</strong>
              </motion.p>
            </>
          )}
        </div>
      </div>

      {/* Bottom CTA to proceed to Creative Studio */}
      <div className="w-full h-13 flex items-center">
        {phase === 'revealed' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full"
          >
            <Button
              variant="primary"
              size="lg"
              fullWidth
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={handleContinueToEditor}
            >
              Edit di Creative Studio
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
};
