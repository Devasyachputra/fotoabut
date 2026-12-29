import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Image as ImageIcon, Loader2 } from 'lucide-react';
import { getFilterById } from '../../config/filters';
import type { CameraStatus } from '../../hooks/useCamera';
import type { BurstProgress } from '../../hooks/useCaptureSequence';
import { drawSourceCover } from '../../lib/captureFrame';
import { applyCanvasFilter } from '../../lib/pixelFilters';
import { useSessionStore } from '../../state/useSessionStore';
import { CameraErrorPanel } from './CameraErrorPanel';

export interface CameraViewportProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  errorMessage: string | null;
  stageImage: HTMLImageElement | null;
  stageImageName: string | null;
  countdown: number | null;
  isFlashing: boolean;
  burstProgress: BurstProgress | null;
  onRetryCamera: () => void;
  onUploadSlots: (files: FileList) => void;
  onLoadLivePreviewPhoto: (file: File) => void;
  onExitStageImageMode: () => void;
}

export const CameraViewport: React.FC<CameraViewportProps> = ({
  videoRef,
  status,
  errorMessage,
  stageImage,
  stageImageName,
  countdown,
  isFlashing,
  burstProgress,
  onRetryCamera,
  onUploadSlots,
  onLoadLivePreviewPhoto,
  onExitStageImageMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const swapStageFileRef = useRef<HTMLInputElement | null>(null);

  const activeFilterId = useSessionStore((s) => s.activeFilterId);
  const filterIntensity = useSessionStore((s) => s.filterIntensity);
  const isMirrored = useSessionStore((s) => s.isMirrored);
  const showGrid = useSessionStore((s) => s.showGrid);
  const retakeSlotIndex = useSessionStore((s) => s.retakeSlotIndex);

  const activeFilter = getFilterById(activeFilterId);

  // Real-time 30-60fps Canvas preview loop with smart distortion buffer sizing
  useEffect(() => {
    let rafId = 0;
    let active = true;

    const renderLoop = (nowMs: number) => {
      if (!active) return;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d', { willReadFrequently: true });

      if (canvas && ctx) {
        const filterMeta = getFilterById(activeFilterId);
        // Landscape 4:3 preview buffer (slightly smaller for heavy polar/wave distortions to sustain 60fps)
        const targetW = filterMeta.isDistortion ? 512 : 672;
        const targetH = filterMeta.isDistortion ? 384 : 504;

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        let sourceEl: HTMLVideoElement | HTMLImageElement | null = null;
        if (status === 'gallery_stage' && stageImage) {
          sourceEl = stageImage;
        } else if (
          status === 'ready' &&
          videoRef.current &&
          videoRef.current.readyState >= 2
        ) {
          sourceEl = videoRef.current;
        }

        if (sourceEl) {
          drawSourceCover(ctx, sourceEl, targetW, targetH, isMirrored);
          applyCanvasFilter(ctx, targetW, targetH, {
            filterId: activeFilterId,
            intensity: filterIntensity,
            timeSec: nowMs / 1000,
          });
        }
      }

      rafId = window.requestAnimationFrame(renderLoop);
    };

    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
    };
  }, [activeFilterId, filterIntensity, isMirrored, stageImage, status, videoRef]);

  const showErrorFallback =
    status === 'denied' || status === 'unavailable' || status === 'error';

  return (
    <div className="relative w-full aspect-4/3 rounded-3xl overflow-hidden bg-[#1C1B19] border border-[#1C1B19]/12 shadow-[0_18px_40px_-14px_rgba(28,27,25,0.22)] select-none">
      {/* Hidden hardware video source */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="pointer-events-none absolute opacity-0 w-px h-px"
      />

      {/* Live Filtered Preview Canvas */}
      <canvas
        ref={canvasRef}
        className="w-full h-full object-cover block"
      />

      {/* Initializing Spinner */}
      {status === 'initializing' && (
        <div className="absolute inset-0 z-15 flex flex-col items-center justify-center gap-2.5 bg-[#1C1B19]/85 text-[#F6F5F0]">
          <Loader2 className="w-6 h-6 animate-spin text-[#E6F0ED]" />
          <span className="text-xs font-medium text-[#ECEAE3]/80">
            Menyiapkan kamera...
          </span>
        </div>
      )}

      {/* Friendly Fallback when Camera Denied / Not Found */}
      {showErrorFallback && (
        <CameraErrorPanel
          message={errorMessage}
          onRetryCamera={onRetryCamera}
          onUploadSlots={onUploadSlots}
          onLoadLivePreviewPhoto={onLoadLivePreviewPhoto}
        />
      )}

      {/* Optional 3x3 Rule-of-Thirds Grid Guide */}
      {showGrid && !showErrorFallback && (
        <div className="pointer-events-none absolute inset-0 z-10 grid grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className="border-[0.5px] border-white/25"
            />
          ))}
        </div>
      )}

      {/* Top HUD Badges */}
      {!showErrorFallback && (
        <div className="absolute top-3 inset-x-3 z-15 flex items-center justify-between gap-2 pointer-events-none">
          {/* Active Filter Indicator */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1C1B19]/60 backdrop-blur-md text-white text-[11px] font-medium border border-white/12">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                activeFilterId === 'normal' ? 'bg-white/70' : 'bg-[#86EFAC]'
              }`}
            />
            <span>{activeFilter.name}</span>
            {activeFilterId !== 'normal' && (
              <span className="text-white/70 tabular-nums">
                {filterIntensity}%
              </span>
            )}
          </div>

          {/* Retake Target Badge, Burst Progress, or Live Photo Stage Trigger */}
          {burstProgress ? (
            <div className="px-2.5 py-1 rounded-full bg-[#C87A53]/90 backdrop-blur-md text-white text-[11px] font-semibold">
              Foto {burstProgress.current}/{burstProgress.total}
            </div>
          ) : retakeSlotIndex !== null ? (
            <div className="px-2.5 py-1 rounded-full bg-[#4A6B63]/90 backdrop-blur-md text-white text-[11px] font-semibold">
              Retake Slot #{retakeSlotIndex + 1}
            </div>
          ) : status === 'ready' ? (
            <button
              type="button"
              onClick={() => swapStageFileRef.current?.click()}
              className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1C1B19]/55 hover:bg-[#1C1B19]/75 backdrop-blur-md text-white/90 text-[11px] font-medium border border-white/12 transition-colors"
              title="Muat foto dari galeri ke layar preview untuk mencoba filter secara live"
            >
              <ImageIcon className="w-3 h-3" />
              <span>Filter Foto</span>
            </button>
          ) : null}
        </div>
      )}

      {/* Shared Hidden File Picker for Loading Photo onto Live Filter Stage */}
      <input
        ref={swapStageFileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            onLoadLivePreviewPhoto(f);
            e.target.value = '';
          }
        }}
      />

      {/* Gallery Live Stage Bar (when testing live filters on a gallery image) */}
      {status === 'gallery_stage' && (
        <div className="absolute bottom-3 inset-x-3 z-15 flex items-center justify-between gap-2 px-3 py-1.5 rounded-2xl bg-[#1C1B19]/72 backdrop-blur-md text-white border border-white/12">
          <div className="flex items-center gap-1.5 min-w-0">
            <ImageIcon className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />
            <span className="text-[11px] truncate opacity-90">
              {stageImageName ?? 'Mode Foto Galeri'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => swapStageFileRef.current?.click()}
              className="px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-medium transition-colors"
            >
              Ganti
            </button>
            <button
              type="button"
              onClick={onExitStageImageMode}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white text-[#1C1B19] text-[11px] font-semibold"
            >
              <Camera className="w-3 h-3" />
              Kamera
            </button>
          </div>
        </div>
      )}

      {/* Countdown Visual Overlay */}
      <AnimatePresence mode="popLayout">
        {countdown !== null && (
          <motion.div
            key={`cd-${countdown}`}
            initial={{ opacity: 0, scale: 0.65 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.25 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            className="pointer-events-none absolute inset-0 z-25 flex items-center justify-center"
          >
            <div className="w-24 h-24 rounded-full bg-[#1C1B19]/65 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-2xl">
              <span className="text-4xl font-extrabold text-white tabular-nums">
                {countdown}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Camera Shutter White Flash Overlay */}
      <AnimatePresence>
        {isFlashing && (
          <motion.div
            key="shutter-flash"
            initial={{ opacity: 0.95 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 z-30 bg-white"
          />
        )}
      </AnimatePresence>
    </div>
  );
};
